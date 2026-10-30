import { describe, expect, it } from 'vitest'
import i18n, { activateLanguage } from './index'
import { expandGlossary, glossaryButton } from './glossaryHtml'
import { tMsg } from './msg'
import { msg } from '../lib/msg'

describe('i18n runtime', () => {
  it('resolves typed keys in English by default', () => {
    expect(i18n.t('tabs.faq')).toBe('FAQ')
  })

  it('lazy-loads Ukrainian and switches language', async () => {
    await activateLanguage('uk')
    expect(i18n.language).toBe('uk')
    expect(i18n.t('app.title')).toBe('Пенсійний калькулятор')
    await activateLanguage('en')
    expect(i18n.t('app.title')).toBe('Pension Calculator')
  })

  it('throws on a key missing from the English fallback (dev/test guard)', () => {
    expect(() => tMsg(i18n.t, msg('common:no.such.key'))).toThrow(/Missing i18n key/)
  })

  it('leaves {{gl:…}} placeholders intact through t() interpolation', () => {
    i18n.addResourceBundle('en', 'test', {
      glTest: 'A {{gl:pit}} and {{gl:swr|4%, the rule}} for {{n}}',
    })
    expect(tMsg(i18n.t, msg('test:glTest', { n: 3 }))).toBe(
      'A {{gl:pit}} and {{gl:swr|4%, the rule}} for 3',
    )
    i18n.removeResourceBundle('en', 'test')
  })
})

describe('expandGlossary', () => {
  it('expands default-label and custom-text placeholders', () => {
    const html = expandGlossary('Pay {{gl:pit}} at the {{gl:swr|4% rate}}.')
    expect(html).toBe(
      `Pay ${glossaryButton('pit', 'PIT')} at the ${glossaryButton('swr', '4% rate')}.`,
    )
  })

  it('throws on an unknown term in dev/test', () => {
    expect(() => expandGlossary('{{gl:notATerm}}')).toThrow(/Unknown glossary term/)
  })

  it('leaves plain strings untouched', () => {
    expect(expandGlossary('No terms <b>here</b>')).toBe('No terms <b>here</b>')
  })
})
