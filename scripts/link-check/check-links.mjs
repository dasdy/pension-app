#!/usr/bin/env node
// Fetches every URL referenced from FAQ, glossary, info, and country files,
// then flags ones that 404, error out, or look like "page missing" content
// despite returning 200. Writes a JSON + Markdown report.

import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(__dirname, '..', '..')
const OUT_DIR = __dirname

const SOURCE_FILES = [
  'src/views/FaqView.tsx',
  'src/lib/glossary.ts',
  'src/lib/info.ts',
  'src/lib/countries/dataSources.ts',
  'src/lib/countries/types.ts',
  'src/lib/countries/cz.tsx',
  'src/lib/countries/uk.tsx',
  'src/lib/countries/ua.tsx',
  'src/lib/countries/us.tsx',
  'src/lib/countries/de.tsx',
  'src/lib/countries/nl.tsx',
  'src/lib/countries/pl.tsx',
  'src/lib/countries/pt.tsx',
  'src/lib/countries/es.tsx',
  'src/lib/countries/ca.tsx',
  'src/lib/countries/hr.tsx',
]

// URLs live inside TS/TSX strings and JSX hrefs, so we stop at the obvious
// string/JSX delimiters only. Parentheses ARE allowed (Wikipedia uses them).
// Trailing punctuation is trimmed below.
const URL_RE = /https?:\/\/[^\s"'<>{}]+/g

async function collectLinks() {
  const occurrences = [] // { url, file, line }
  for (const rel of SOURCE_FILES) {
    const full = resolve(REPO_ROOT, rel)
    let text
    try {
      text = await readFile(full, 'utf8')
    } catch {
      continue
    }
    const lines = text.split('\n')
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      const matches = line.match(URL_RE)
      if (!matches) continue
      for (let raw of matches) {
        // Strip trailing markdown/backtick fragments.
        raw = raw.replace(/[`'"]+$/, '')
        // Trim trailing punctuation that isn't part of the URL, but keep a
        // closing paren if the URL contains an opening one (Wikipedia: foo_(bar)).
        raw = raw.replace(/[.,;:!\?\]\}]+$/, '')
        while (raw.endsWith(')')) {
          const opens = (raw.match(/\(/g) || []).length
          const closes = (raw.match(/\)/g) || []).length
          if (closes > opens) raw = raw.slice(0, -1)
          else break
        }
        occurrences.push({ url: raw, file: rel, line: i + 1 })
      }
    }
  }
  return occurrences
}

// Patterns we look for in the page TITLE — strong signal the page is missing.
const TITLE_MISSING_PATTERNS = [
  /^\s*404\b/i,
  /page not found/i,
  /not found\s*$/i,
  /seite (?:wurde )?nicht gefunden/i,
  /strona nie (?:istnieje|zosta)/i,
  /pagina (?:niet gevonden|non trovata)/i,
  /p[áa]gina n[áa]o encontrada/i,
  /p[áa]gina no encontrada/i,
  /str[áa]nka nebyla nalezena/i,
  /сторінка не знайдена/i,
  /stranica (?:nije pronađena|nije pronadjena)/i,
  /error\s*404/i,
  /wikipedia does not have an article/i,
]

// Patterns we look for in the BODY — only matched if there's no real title or
// the title is generic. Kept narrow to avoid false positives from nav/JS bundles.
const BODY_MISSING_PATTERNS = [
  /this page (?:does not exist|isn[\'’]?t available|has been removed)/i,
  /the page you (?:were|are) looking for (?:does not|doesn[\'’]?t) exist/i,
  /sorry,?\s+(?:the )?page (?:you|cannot|could not)/i,
  /wikipedia does not (?:yet )?have an article/i,
  /there is currently no text in this page/i,
]

const UA = 'Mozilla/5.0 (link-checker) gecko/20250101 Firefox/124.0'

async function fetchWithTimeout(url, headerMs = 15000, bodyMs = 15000) {
  const ctrl = new AbortController()
  const headerTimer = setTimeout(() => ctrl.abort(new Error('header timeout')), headerMs)
  let res
  try {
    res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: ctrl.signal,
      headers: {
        'User-Agent': UA,
        Accept: 'text/html,application/xhtml+xml,application/pdf,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en,en-US;q=0.9',
      },
    })
  } finally {
    clearTimeout(headerTimer)
  }
  const contentType = res.headers.get('content-type') || ''
  let body = ''
  const shouldReadBody =
    contentType.startsWith('text/') ||
    contentType.includes('json') ||
    contentType.includes('xml') ||
    contentType === ''
  if (shouldReadBody) {
    const bodyCtrl = new AbortController()
    const bodyTimer = setTimeout(() => bodyCtrl.abort(new Error('body timeout')), bodyMs)
    try {
      const reader = res.body?.getReader()
      if (reader) {
        const chunks = []
        let received = 0
        const limit = 512 * 1024
        // Race each read() against the body-timeout signal so a stalled stream
        // can't hang forever even after headers arrive.
        const abortPromise = new Promise((_, rej) =>
          bodyCtrl.signal.addEventListener('abort', () => rej(new Error('body timeout'))),
        )
        while (received < limit) {
          const { done, value } = await Promise.race([reader.read(), abortPromise])
          if (done) break
          chunks.push(value)
          received += value.byteLength
        }
        try {
          await reader.cancel()
        } catch {
          /* ignore */
        }
        body = new TextDecoder('utf-8', { fatal: false }).decode(
          Buffer.concat(chunks.map((c) => Buffer.from(c))),
        )
      } else {
        body = await res.text()
      }
    } catch (e) {
      body = ''
      // surface body-read failure into reasons via a sentinel
      if (String(e?.message || '').includes('timeout')) {
        body = '__BODY_TIMEOUT__'
      }
    } finally {
      clearTimeout(bodyTimer)
    }
  }
  return {
    ok: res.ok,
    status: res.status,
    finalUrl: res.url,
    contentType,
    body,
  }
}

function extractTitle(body) {
  const m = body.match(/<title[^>]*>([\s\S]{0,400}?)<\/title>/i)
  if (!m) return ''
  return m[1].replace(/\s+/g, ' ').trim()
}

function normHost(h) {
  return h.replace(/^www\./, '').toLowerCase()
}

function classify(res, url) {
  const reasons = []
  const status = res.status

  // Hard errors
  if (status >= 500) {
    reasons.push(`HTTP ${status}`)
  } else if (status === 404 || status === 410) {
    reasons.push(`HTTP ${status}`)
  } else if (status === 403 || status === 401) {
    // Most 403s on these gov/stat domains are bot-blocking, not broken pages.
    // Mark as "suspicious" so the next agent eyeballs them.
    reasons.push(`HTTP ${status} (likely bot block — verify manually)`)
  } else if (!res.ok && status !== 0) {
    reasons.push(`HTTP ${status}`)
  } else if (status === 0) {
    // fetch error case is annotated by caller already, no extra reason
  }

  // Cross-host redirect (excluding bare www. variation) — only flag if
  // the original site no longer hosts the content.
  try {
    const origHost = normHost(new URL(url).host)
    const finalHost = normHost(new URL(res.finalUrl).host)
    if (origHost && finalHost && origHost !== finalHost) {
      reasons.push(`redirected to different host: ${finalHost}`)
    }
  } catch {
    /* ignore */
  }

  if (res.body) {
    const title = extractTitle(res.body)
    let matched = null
    for (const pat of TITLE_MISSING_PATTERNS) {
      if (pat.test(title)) {
        matched = `title /${pat.source}/`
        break
      }
    }
    if (!matched) {
      // Sniff only main content-ish area: drop scripts and styles first.
      const sniff = res.body
        .slice(0, 120_000)
        .replace(/<script[\s\S]*?<\/script>/gi, '')
        .replace(/<style[\s\S]*?<\/style>/gi, '')
      for (const pat of BODY_MISSING_PATTERNS) {
        if (pat.test(sniff)) {
          matched = `body /${pat.source}/`
          break
        }
      }
    }
    if (matched) reasons.push(`content match: ${matched}`)
  }

  return reasons
}

async function main() {
  const occurrences = await collectLinks()
  // de-dupe URLs but keep all occurrences for reporting
  const byUrl = new Map()
  for (const occ of occurrences) {
    if (!byUrl.has(occ.url)) byUrl.set(occ.url, [])
    byUrl.get(occ.url).push({ file: occ.file, line: occ.line })
  }
  const urls = [...byUrl.keys()].sort()
  const concurrency = Number(process.env.LINK_CHECK_CONCURRENCY || 8)
  console.error(
    `Checking ${urls.length} unique URLs from ${SOURCE_FILES.length} files (concurrency=${concurrency})...`,
  )

  const results = []
  let idx = 0
  let inflight = 0
  let completed = 0
  // Heartbeat so we can see what's still in flight if the run stalls.
  const inflightUrls = new Map() // workerId -> { url, startedAt }
  const hb = setInterval(() => {
    const now = Date.now()
    const open = [...inflightUrls.entries()]
      .map(([w, v]) => `w${w}@${((now - v.startedAt) / 1000).toFixed(1)}s ${v.url}`)
      .join('\n    ')
    console.error(
      `\n[heartbeat] done=${completed}/${urls.length} inflight=${inflight}\n    ${open || '(idle)'}\n`,
    )
  }, 10_000)
  hb.unref?.()

  async function worker(workerId) {
    while (idx < urls.length) {
      const i = idx++
      const url = urls[i]
      const refs = byUrl.get(url)
      const t0 = Date.now()
      inflight++
      inflightUrls.set(workerId, { url, startedAt: t0 })
      console.error(`  -> [w${workerId}] [${i + 1}/${urls.length}] start ${url}`)
      let entry = { url, refs, ok: false, status: 0, reasons: [], finalUrl: '' }
      try {
        const res = await fetchWithTimeout(url)
        const reasons = classify(res, url)
        if (res.body === '__BODY_TIMEOUT__') {
          reasons.push('body read timed out')
        }
        entry = {
          url,
          refs,
          ok: reasons.length === 0,
          status: res.status,
          finalUrl: res.finalUrl,
          contentType: res.contentType,
          title: extractTitle(res.body),
          reasons,
        }
      } catch (e) {
        entry = {
          url,
          refs,
          ok: false,
          status: 0,
          finalUrl: '',
          contentType: '',
          title: '',
          reasons: [`fetch error: ${e?.message || String(e)}`],
        }
      } finally {
        inflight--
        completed++
        inflightUrls.delete(workerId)
      }
      const dt = Date.now() - t0
      console.error(
        `  <- [w${workerId}] [${i + 1}/${urls.length}] ${entry.ok ? 'OK ' : 'BAD'} ${entry.status} ${dt}ms ${url}`,
      )
      results.push(entry)
    }
  }

  await Promise.all(Array.from({ length: concurrency }, (_, i) => worker(i + 1)))
  clearInterval(hb)
  results.sort((a, b) => a.url.localeCompare(b.url))

  await mkdir(OUT_DIR, { recursive: true })
  await writeFile(resolve(OUT_DIR, 'links.json'), JSON.stringify(results, null, 2))

  const bad = results.filter((r) => !r.ok)

  // Severity buckets:
  //   broken  — server says the page is gone (HTTP 4xx≠403/5xx, or "page not
  //             found" content). Next agent should find a replacement URL.
  //   suspect — bot-blocked (403, Cloudflare/Akamai challenge) or cross-host
  //             redirect or network errors. Likely still working in a
  //             browser; needs a manual eyeball.
  function bucket(r) {
    if (r.status === 403 || r.status === 401) return 'suspect'
    if (r.status === 0) return 'suspect'
    if (r.reasons.length === 1 && /^redirected to different host/.test(r.reasons[0])) {
      return 'suspect'
    }
    return 'broken'
  }

  const broken = bad.filter((r) => bucket(r) === 'broken')
  const suspect = bad.filter((r) => bucket(r) === 'suspect')

  const md = []
  md.push('# Link audit results')
  md.push('')
  md.push(
    `Checked **${results.length}** unique URLs from FAQ, glossary, tooltips, and country files (\`src/views/FaqView.tsx\`, \`src/lib/glossary.ts\`, \`src/lib/info.ts\`, \`src/lib/countries/*\`).`,
  )
  md.push('')
  md.push(`- **Broken** (need replacement): ${broken.length}`)
  md.push(
    `- **Suspect** (bot-blocked / network error / off-host redirect — verify manually): ${suspect.length}`,
  )
  md.push(`- **OK**: ${results.length - bad.length}`)
  md.push('')
  md.push(
    '_Generated by `scripts/link-check/check-links.mjs`. Re-run with `node scripts/link-check/check-links.mjs`._',
  )
  md.push('')

  function renderEntry(r) {
    const lines = []
    lines.push(`### ${r.url}`)
    lines.push('')
    lines.push(`- status: \`${r.status}\``)
    if (r.finalUrl && r.finalUrl !== r.url) lines.push(`- final URL: ${r.finalUrl}`)
    if (r.contentType) lines.push(`- content-type: \`${r.contentType}\``)
    if (r.title) lines.push(`- page title: ${r.title}`)
    lines.push(`- reasons: ${r.reasons.map((s) => `\`${s}\``).join(', ')}`)
    lines.push('- referenced from:')
    for (const ref of r.refs) lines.push(`  - \`${ref.file}:${ref.line}\``)
    lines.push('')
    return lines.join('\n')
  }

  md.push('## Broken links — please find replacements')
  md.push('')
  if (broken.length === 0) md.push('_None._')
  else for (const r of broken) md.push(renderEntry(r))

  md.push('## Suspect links — verify in a browser before changing')
  md.push('')
  md.push(
    'These returned 403 (commonly Cloudflare/Akamai bot challenges that resolve in a real browser), failed to connect from this checker, or redirected to a different host (the page still loaded but the URL on file is no longer canonical).',
  )
  md.push('')
  if (suspect.length === 0) md.push('_None._')
  else for (const r of suspect) md.push(renderEntry(r))

  md.push('## All checked URLs')
  md.push('')
  for (const r of results) {
    const mark = r.ok ? 'OK ' : bucket(r) === 'broken' ? 'BAD' : '?? '
    md.push(`- [${mark}] (${String(r.status).padStart(3)}) ${r.url}`)
  }
  await writeFile(resolve(OUT_DIR, 'links.md'), md.join('\n') + '\n')
  console.error(
    `\nDone. Broken: ${broken.length}  Suspect: ${suspect.length}  OK: ${results.length - bad.length}  (of ${results.length})`,
  )
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
