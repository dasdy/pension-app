import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Store persistence + country-switching tests.
 *
 * The Vitest env is `node` (see vite.config.ts), so there is neither `window` nor `localStorage`.
 * zustand's default persist storage is `createJSONStorage(() => window.localStorage)`, so we stub
 * a tiny synchronous in-memory `window.localStorage` before importing the store. That lets the
 * `persist` middleware exercise its real `partialize` (write) and `merge` (read) pipeline.
 * Hydration from synchronous storage is applied at module-eval time, so a fresh `import()` after
 * `vi.resetModules()` already reflects whatever was seeded into storage.
 */

const KEY = 'pension-app-state-v2'

class MemStorage {
  private store = new Map<string, string>()
  getItem(k: string): string | null {
    return this.store.has(k) ? this.store.get(k)! : null
  }
  setItem(k: string, v: string): void {
    this.store.set(k, String(v))
  }
  removeItem(k: string): void {
    this.store.delete(k)
  }
  clear(): void {
    this.store.clear()
  }
  key(i: number): string | null {
    return Array.from(this.store.keys())[i] ?? null
  }
  get length(): number {
    return this.store.size
  }
}

/** Reset modules, stub `window.localStorage` with `ls`, and import the store fresh (hydrated). */
async function loadStore(ls: MemStorage) {
  vi.resetModules()
  vi.stubGlobal('window', { localStorage: ls })
  vi.stubGlobal('localStorage', ls)
  const mod = await import('./useAppStore')
  return mod
}

beforeEach(() => {
  vi.resetModules()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('useAppStore — persistence round-trip', () => {
  it('pickAppState returns a structured-clonable slice with no action functions', async () => {
    const { useAppStore, pickAppState } = await loadStore(new MemStorage())
    const slice = pickAppState(useAppStore.getState())
    expect(Object.values(slice).some((v) => typeof v === 'function')).toBe(false)
    expect(() => structuredClone(slice)).not.toThrow()
  })

  it('persists edited fields (incl. withdrawal settings) and restores them on reload', async () => {
    const ls = new MemStorage()
    const first = await loadStore(ls)
    first.useAppStore.getState().setField('retirementReturn', 0.037)
    first.useAppStore.getState().setField('withdrawalMode', 'fixedRate')
    first.useAppStore.getState().setField('withdrawalRate', 0.055)
    first.useAppStore.getState().setField('withdrawalStrategy', 'taxEfficient')
    first.useAppStore.getState().setField('retireAge', 67)

    // The active-country slice is now in storage.
    const blob = JSON.parse(ls.getItem(KEY)!) as {
      state: {
        activeCountry: string
        statesByCountry: Record<
          string,
          { withdrawalMode: string; withdrawalStrategy: string; retireAge: number }
        >
      }
    }
    expect(blob.state.activeCountry).toBe('cz')
    expect(blob.state.statesByCountry['cz'].withdrawalMode).toBe('fixedRate')
    expect(blob.state.statesByCountry['cz'].withdrawalStrategy).toBe('taxEfficient')
    expect(blob.state.statesByCountry['cz'].retireAge).toBe(67)

    // Reload from the same storage → edits restored.
    const reloaded = await loadStore(ls)
    const st = reloaded.useAppStore.getState()
    expect(st.retirementReturn).toBeCloseTo(0.037, 6)
    expect(st.withdrawalMode).toBe('fixedRate')
    expect(st.withdrawalRate).toBeCloseTo(0.055, 6)
    expect(st.withdrawalStrategy).toBe('taxEfficient')
    expect(st.retireAge).toBe(67)
  })
})

describe('useAppStore — country slice isolation', () => {
  it('keeps per-country edits separate when switching country', async () => {
    const { useAppStore } = await loadStore(new MemStorage())
    const get = () => useAppStore.getState()

    // Edit CZ.
    get().setField('retireAge', 61)
    get().setProduct('stocks', 'monthly', 9999)

    // Switch to UK and edit it differently. UK has its own product keys, so the CZ 'stocks'
    // edit must not bleed across.
    get().setCountry('uk')
    expect(get().countryId).toBe('uk')
    get().setField('retireAge', 70)

    // Back to CZ → CZ edits restored exactly.
    get().setCountry('cz')
    expect(get().countryId).toBe('cz')
    expect(get().retireAge).toBe(61)
    expect(get().products['stocks'].monthly).toBe(9999)

    // UK kept its own slice.
    get().setCountry('uk')
    expect(get().retireAge).toBe(70)
  })
})

describe('useAppStore — merge on load (legacy / upgraded slices)', () => {
  it('back-fills products missing from storage and resets unknown contractor modes', async () => {
    // Seed storage as an older app version would have: a CZ slice missing the 'deposits' product,
    // carrying a partial 'stocks' row, and an unknown contractor mode.
    const seeded = {
      state: {
        activeCountry: 'cz',
        statesByCountry: {
          cz: {
            countryId: 'cz',
            retireAge: 64,
            contractorMode: 'legacy-pausal-1', // no longer a valid CZ contractor key
            products: {
              stocks: { monthly: 1234 }, // partial row; other fields come from defaults
              // 'deposits' deliberately absent
            },
          },
        },
      },
      version: 0,
    }
    const ls = new MemStorage()
    ls.setItem(KEY, JSON.stringify(seeded))
    const { useAppStore } = await loadStore(ls)
    const st = useAppStore.getState()

    expect(st.retireAge).toBe(64) // persisted scalar survived
    expect(st.products['stocks'].monthly).toBe(1234) // partial row kept its value …
    expect(typeof st.products['stocks'].taxRate).toBe('number') // … and gained default fields
    expect(st.products['deposits']).toBeDefined() // absent product back-filled from defaults
    expect(st.contractorMode).toBeNull() // unknown contractor mode reset to employee payroll
  })

  it('drops persisted slices for countries that no longer exist', async () => {
    const seeded = {
      state: {
        activeCountry: 'cz',
        statesByCountry: {
          cz: { countryId: 'cz', retireAge: 63 },
          atlantis: { countryId: 'atlantis', retireAge: 99 }, // not a real country
        },
      },
      version: 0,
    }
    const ls = new MemStorage()
    ls.setItem(KEY, JSON.stringify(seeded))
    const { useAppStore } = await loadStore(ls)
    const st = useAppStore.getState()

    expect(st.statesByCountry['atlantis']).toBeUndefined()
    expect(st.countryId).toBe('cz')
    expect(st.retireAge).toBe(63)
  })
})

describe('useAppStore — input guards', () => {
  it('holds retirement at the current age instead of accepting an earlier one', async () => {
    const { useAppStore } = await loadStore(new MemStorage())
    const get = () => useAppStore.getState()
    get().setField('currentAge', 60)
    get().setField('retireAge', 55)
    expect(get().retireAge).toBe(60)
    expect(get().lifeExp).toBeGreaterThan(60)
  })

  it('moves retirement and horizon up when the current age passes them', async () => {
    const { useAppStore } = await loadStore(new MemStorage())
    const get = () => useAppStore.getState()
    get().setField('lifeExp', 75) // custom horizon
    get().setField('currentAge', 78)
    expect(get().retireAge).toBe(78)
    expect(get().lifeExp).toBe(79)
  })

  it('keeps the horizon past retirement and clamps out-of-range ages', async () => {
    const { useAppStore } = await loadStore(new MemStorage())
    const get = () => useAppStore.getState()
    get().setField('retireAge', 70)
    get().setField('lifeExp', 65)
    expect(get().lifeExp).toBe(71)
    get().setField('lifeExp', 500)
    expect(get().lifeExp).toBe(110)
    get().setField('currentAge', 3)
    expect(get().currentAge).toBe(18)
  })

  it('ignores non-finite numbers in setField and setProduct', async () => {
    const { useAppStore } = await loadStore(new MemStorage())
    const get = () => useAppStore.getState()
    const salary = get().salary
    get().setField('salary', NaN)
    expect(get().salary).toBe(salary)
    const monthly = get().products['stocks'].monthly
    get().setProduct('stocks', 'monthly', Infinity)
    expect(get().products['stocks'].monthly).toBe(monthly)
  })

  it('flips a percentile horizon to custom when the age rules have to move it', async () => {
    const { useAppStore } = await loadStore(new MemStorage())
    const get = () => useAppStore.getState()
    get().setLongevityMode('median')
    // CZ's median is 80; at current age 80 the Gompertz fit degenerates to the median itself,
    // which no longer clears retirement (80), so the rules move it and unlock the percentile.
    get().setField('currentAge', 80)
    expect(get().retireAge).toBe(80)
    expect(get().lifeExp).toBe(81)
    expect(get().longevityMode).toBe('custom')
  })
})

describe('useAppStore — merge sanitises corrupt slices', () => {
  it('replaces non-numeric values with defaults and repairs contradictory ages', async () => {
    const seeded = {
      state: {
        activeCountry: 'cz',
        statesByCountry: {
          cz: {
            countryId: 'cz',
            currentAge: 40,
            retireAge: 15, // before current age
            lifeExp: 12, // before retirement
            salary: null, // NaN serialised by JSON
            inflation: 'abc',
            goalSeekTargetOverride: 'x',
            mcCrisis: { age: null },
            products: { stocks: { monthly: null, initialBalance: 500 } },
          },
        },
      },
      version: 0,
    }
    const ls = new MemStorage()
    ls.setItem(KEY, JSON.stringify(seeded))
    const { useAppStore } = await loadStore(ls)
    const { defaultState } = await import('../lib/calc')
    const st = useAppStore.getState()
    const d = defaultState('cz')

    expect(st.currentAge).toBe(40)
    expect(st.retireAge).toBe(50) // clamped up to the retirement-age minimum (≥ current age)
    expect(st.lifeExp).toBe(60) // clamped up to the horizon minimum (> retirement)
    expect(st.salary).toBe(d.salary)
    expect(st.inflation).toBe(d.inflation)
    expect(st.goalSeekTargetOverride).toBeNull()
    expect(st.mcCrisis.age).toBe(d.mcCrisis.age)
    expect(st.products['stocks'].monthly).toBe(d.products['stocks'].monthly)
    expect(st.products['stocks'].initialBalance).toBe(500)
  })
})

describe('useAppStore — longevity percentile', () => {
  it('deriving lifeExp from a percentile mode, re-deriving on age, and unlocking on manual edit', async () => {
    const { useAppStore } = await loadStore(new MemStorage())
    const get = () => useAppStore.getState()
    const baseLifeExp = get().lifeExp // country default (median anchor)

    // Picking a high percentile pushes the horizon out and records the mode.
    get().setLongevityMode('p90')
    expect(get().longevityMode).toBe('p90')
    const p90Age = get().lifeExp
    expect(p90Age).toBeGreaterThan(baseLifeExp)

    // 'median' returns roughly the anchor; always <= a higher percentile's age.
    get().setLongevityMode('median')
    expect(get().lifeExp).toBeLessThan(p90Age)

    // While a percentile is active, changing current age re-derives lifeExp.
    get().setLongevityMode('p90')
    const before = get().lifeExp
    get().setField('currentAge', 70) // much closer to the median ⇒ tail age pulls in
    expect(get().longevityMode).toBe('p90') // still locked to the percentile
    expect(get().lifeExp).toBeLessThan(before) // …and lifeExp moved with the age

    // A manual lifeExp edit unlocks the percentile mode.
    get().setField('lifeExp', 99)
    expect(get().lifeExp).toBe(99)
    expect(get().longevityMode).toBe('custom')
  })

  it('persists longevityMode and restores it on reload', async () => {
    const ls = new MemStorage()
    const first = await loadStore(ls)
    first.useAppStore.getState().setLongevityMode('p95')
    const persistedAge = first.useAppStore.getState().lifeExp

    const blob = JSON.parse(ls.getItem(KEY)!) as {
      state: { statesByCountry: Record<string, { longevityMode: string; lifeExp: number }> }
    }
    expect(blob.state.statesByCountry['cz'].longevityMode).toBe('p95')

    const reloaded = await loadStore(ls)
    expect(reloaded.useAppStore.getState().longevityMode).toBe('p95')
    expect(reloaded.useAppStore.getState().lifeExp).toBe(persistedAge)
  })
})

describe('useAppStore — reset', () => {
  it('restores current-country defaults but preserves other countries’ slices', async () => {
    const { useAppStore } = await loadStore(new MemStorage())
    const get = () => useAppStore.getState()

    // Give UK a saved slice.
    get().setCountry('uk')
    get().setField('retireAge', 71)
    get().setCountry('cz')

    const czDefaultRetire = get().retireAge
    get().setField('retireAge', czDefaultRetire + 5)
    get().reset()

    expect(get().retireAge).toBe(czDefaultRetire) // current country back to defaults
    expect(get().statesByCountry['uk']?.retireAge).toBe(71) // other country preserved
  })

  it('undoReset restores the slice the reset replaced, once', async () => {
    const ls = new MemStorage()
    const { useAppStore } = await loadStore(ls)
    const get = () => useAppStore.getState()
    const edited = get().retireAge + 4
    get().setField('retireAge', edited)
    get().reset()
    expect(get().retireAge).not.toBe(edited)
    expect(get().resetUndo?.retireAge).toBe(edited)
    expect(ls.getItem('pension-app-state-v2')).not.toContain('resetUndo') // never persisted

    get().undoReset()
    expect(get().retireAge).toBe(edited)
    expect(get().resetUndo).toBeNull()
  })

  it('a country switch or a dismiss drops the undo', async () => {
    const { useAppStore } = await loadStore(new MemStorage())
    const get = () => useAppStore.getState()
    get().reset()
    get().dismissResetUndo()
    expect(get().resetUndo).toBeNull()

    get().reset()
    get().setCountry('uk')
    expect(get().resetUndo).toBeNull()
  })
})

describe('useAppStore — UI language', () => {
  it('defaults to en, persists uk globally, and survives country switches + reset', async () => {
    const ls = new MemStorage()
    const first = await loadStore(ls)
    const get = () => first.useAppStore.getState()
    expect(get().uiLanguage).toBe('en')

    await get().setUiLanguage('uk')
    get().setCountry('uk')
    get().reset()
    expect(get().uiLanguage).toBe('uk') // global: not part of the country slice or reset

    const blob = JSON.parse(ls.getItem(KEY)!) as {
      state: { uiLanguage: string; statesByCountry: Record<string, Record<string, unknown>> }
    }
    expect(blob.state.uiLanguage).toBe('uk')
    expect(blob.state.statesByCountry['uk']).not.toHaveProperty('uiLanguage')

    const reloaded = await loadStore(ls)
    expect(reloaded.useAppStore.getState().uiLanguage).toBe('uk')
  })

  it('falls back to en for a missing or unknown persisted language', async () => {
    const ls = new MemStorage()
    ls.setItem(
      KEY,
      JSON.stringify({ state: { activeCountry: 'cz', uiLanguage: 'xx' }, version: 0 }),
    )
    const { useAppStore } = await loadStore(ls)
    expect(useAppStore.getState().uiLanguage).toBe('en')
  })

  it('a later language click wins over a slower earlier one', async () => {
    const { useAppStore } = await loadStore(new MemStorage())
    const get = () => useAppStore.getState()
    const slowUk = get().setUiLanguage('uk') // awaits the lazy uk import
    const fastEn = get().setUiLanguage('en')
    await Promise.all([slowUk, fastEn])
    expect(get().uiLanguage).toBe('en')
    const { default: i18n } = await import('../i18n')
    expect(i18n.language).toBe('en')
  })

  it('falls back to the rendered language when the uk chunk fails to load', async () => {
    const ls = new MemStorage()
    ls.setItem(
      KEY,
      JSON.stringify({ state: { activeCountry: 'cz', uiLanguage: 'uk' }, version: 0 }),
    )
    vi.doMock('../i18n/locales/uk', () => {
      throw new Error('chunk load failed')
    })
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    try {
      const { useAppStore } = await loadStore(ls)
      expect(useAppStore.getState().uiLanguage).toBe('uk') // hydrated
      await useAppStore.getState().setUiLanguage('uk') // what main.tsx does at boot
      expect(useAppStore.getState().uiLanguage).toBe('en')
      expect(error).toHaveBeenCalled()
    } finally {
      error.mockRestore()
      vi.doUnmock('../i18n/locales/uk')
    }
  })
})
