import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { calc, defaultState } from '../lib/calc'
import { COUNTRIES, DEFAULT_COUNTRY_ID, getCountry } from '../lib/countries'
import {
  activateLanguage,
  DEFAULT_UI_LANGUAGE,
  isUiLanguage,
  loadLanguage,
  renderedLanguage,
  type UiLanguage,
} from '../i18n'
import { lifeExpForMode } from '../lib/longevity'
import { constrainAges, isAgeKey, type Ages } from '../lib/ageBounds'
import type {
  AppState,
  LongevityMode,
  McCrisis,
  ProductConfig,
  ProductKey,
  TornadoMode,
} from '../lib/types'

/** Colour theme preference; "system" follows the OS (`prefers-color-scheme`). */
export type ThemePref = 'system' | 'light' | 'dark'
export const THEME_PREFS: readonly ThemePref[] = ['system', 'light', 'dark']
const isThemePref = (v: unknown): v is ThemePref => THEME_PREFS.includes(v as ThemePref)

/** Top-level keys that make up the per-country slice (everything the user can edit per country). */
const COUNTRY_SLICE_KEYS = [
  'countryId',
  'currentAge',
  'retireAge',
  'lifeExp',
  'longevityMode',
  'salary',
  'salaryMode',
  'necessaryExpenses',
  'inflation',
  'retirementReturn',
  'realMode',
  'statePension',
  'scaleContributionsWithInflation',
  'scaleSalaryWithInflation',
  'modelInflationVolatility',
  'contractorMode',
  'mcCrisis',
  'tornadoMode',
  'fiTargetMode',
  'goalSeekTargetOverride',
  'withdrawalStrategy',
  'withdrawalMode',
  'withdrawalRate',
  'products',
  'employerMatches',
] as const satisfies readonly (keyof AppState)[]

/**
 * Serializable slice of the store — safe to structuredClone for what-if sims.
 * Driven by the single `COUNTRY_SLICE_KEYS` source so it can't drift from `partialize`.
 * `structuredClone` is a no-op on the scalar fields and deep-clones the nested
 * `mcCrisis` / `products` / `employerMatches` so callers get no shared mutable refs.
 */
export function pickAppState(s: AppStore): AppState {
  const slice: Record<string, unknown> = {}
  for (const k of COUNTRY_SLICE_KEYS) slice[k] = structuredClone(s[k])
  return slice as unknown as AppState
}

/**
 * Reference-picking selector for the per-country slice — the same `COUNTRY_SLICE_KEYS`
 * source as `pickAppState`, but **without** cloning. Use with `useShallow` so a component
 * subscribes only to these fields and gets a **stable reference** until one of them changes
 * (the store updates immutably: `setField`/`setProduct`/`setMcCrisis` replace only the touched
 * key). Unlike `pickAppState`, the returned object shares the live nested refs — read-only
 * consumers only. Deep-clone via `pickAppState`/`structuredClone` before any what-if mutation.
 */
export function selectCountrySlice(s: AppStore): AppState {
  const slice: Record<string, unknown> = {}
  for (const k of COUNTRY_SLICE_KEYS) slice[k] = s[k]
  return slice as unknown as AppState
}

interface AppStore extends AppState {
  activeTab: 'dashboard' | 'inputs' | 'visuals' | 'assumptions' | 'faq'
  /**
   * UI language. Global — deliberately NOT in `COUNTRY_SLICE_KEYS`, so switching
   * country never switches language. Persisted alongside `activeCountry`.
   */
  uiLanguage: UiLanguage
  /** Loads the language's catalogs (lazy for uk), switches i18next, then commits. */
  setUiLanguage: (lang: UiLanguage) => Promise<void>
  /** Colour theme. Global and persisted, like `uiLanguage`; `<html data-theme>` follows it. */
  theme: ThemePref
  setTheme: (theme: ThemePref) => void
  /** Per-country saved slices so switching country restores prior edits. */
  statesByCountry: Record<string, AppState>
  setActiveTab: (tab: 'dashboard' | 'inputs' | 'visuals' | 'assumptions' | 'faq') => void
  setCountry: (id: string) => void
  setField: <K extends keyof AppState>(key: K, value: AppState[K]) => void
  /** Pick a longevity mode and derive `lifeExp` from it (no-op on `lifeExp` for `custom`). */
  setLongevityMode: (mode: LongevityMode) => void
  setProduct: <K extends keyof ProductConfig>(
    key: ProductKey,
    field: K,
    value: ProductConfig[K],
  ) => void
  setInvestmentRate: (fractionOfNet: number) => void
  setRealMode: (real: boolean) => void
  setMcCrisis: (patch: Partial<McCrisis>) => void
  setTornadoMode: (mode: TornadoMode) => void
  reset: () => void
  /**
   * The slice `reset()` replaced, while its Undo toast is up. UI state: not persisted, and
   * cleared by `undoReset`, `dismissResetUndo` or a country switch.
   */
  resetUndo: AppState | null
  /** Restores the slice from before the last reset (same country only). */
  undoReset: () => void
  dismissResetUndo: () => void
}

function agesOf(s: Ages): Ages {
  return { currentAge: s.currentAge, retireAge: s.retireAge, lifeExp: s.lifeExp }
}

/**
 * Apply the age rules (`constrainAges`) to `state` with `patch` overlaid, and return the
 * patch to commit: the constrained ages, plus `longevityMode: 'custom'` when the rules had to
 * move a percentile-derived `lifeExp` (it no longer matches the percentile).
 * Invalid ages fall back to `fallback`.
 */
function guardAges(state: AppState, patch: Partial<AppState>, fallback: Ages): Partial<AppState> {
  const next = agesOf({ ...state, ...patch })
  const fixed = constrainAges(next, fallback)
  const mode = patch.longevityMode ?? state.longevityMode
  return mode !== 'custom' && fixed.lifeExp !== next.lifeExp
    ? { ...patch, ...fixed, longevityMode: 'custom' }
    : { ...patch, ...fixed }
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v)
}

/**
 * Replace every field that is numeric in `base` but not a finite number in `value` with the
 * default. Persisted JSON turns NaN/Infinity into null, and older or hand-edited storage can
 * hold strings, so a loaded slice can't be trusted to match the types.
 */
function withFiniteNumbers<T extends object>(base: T, value: T): T {
  const out = { ...value } as Record<string, unknown>
  for (const [k, b] of Object.entries(base)) {
    if (typeof b === 'number' && !isFiniteNumber(out[k])) out[k] = b
  }
  return out as T
}

/**
 * Merge persisted product rows over the country's current defaults so new products show up after
 * upgrades, and sanitise the result: numbers must be finite, and ages must satisfy the same rules
 * the `setField` guard enforces.
 */
function mergeCountrySlice(persisted: Partial<AppState> | undefined, countryId: string): AppState {
  const base = defaultState(countryId)
  if (!persisted) return base
  const persistedMatches = persisted.employerMatches ?? {}
  const scalars = withFiniteNumbers(base, { ...base, ...persisted })
  const merged: AppState = {
    ...scalars,
    countryId, // never trust persisted value here — we know which slot we loaded it from
    goalSeekTargetOverride:
      isFiniteNumber(scalars.goalSeekTargetOverride) && scalars.goalSeekTargetOverride >= 0
        ? scalars.goalSeekTargetOverride
        : null,
    mcCrisis: withFiniteNumbers(base.mcCrisis, { ...base.mcCrisis, ...(persisted.mcCrisis ?? {}) }),
    products: Object.fromEntries(
      Object.entries(base.products).map(([key, baseRow]) => [
        key,
        withFiniteNumbers(baseRow, { ...baseRow, ...(persisted.products?.[key] ?? {}) }),
      ]),
    ),
    employerMatches: Object.fromEntries(
      Object.entries({ ...base.employerMatches, ...persistedMatches }).map(([key, row]) => {
        const baseRow = base.employerMatches[key]
        return [key, baseRow ? withFiniteNumbers(baseRow, { ...baseRow, ...row }) : row]
      }),
    ),
  }
  Object.assign(merged, guardAges(merged, {}, agesOf(base)))
  // Reset unknown contractorMode keys (e.g. legacy 'pausal-1' / 'pausal-2' /
  // 'pausal-3' from an earlier app version) so the UI never references a
  // non-existent contractor sub-mode.
  if (merged.contractorMode !== null) {
    const country = getCountry(countryId)
    const known = country.contractor?.modes.some((m) => m.key === merged.contractorMode) ?? false
    if (!known) merged.contractorMode = null
  }
  return merged
}

/** Monotonic token so a slow uk catalog load can't override a newer language click. */
let languageRequest = 0

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
      ...defaultState(DEFAULT_COUNTRY_ID),
      statesByCountry: {},
      activeTab: 'dashboard',
      uiLanguage: DEFAULT_UI_LANGUAGE,
      theme: 'system',
      resetUndo: null,

      setActiveTab: (tab) => set({ activeTab: tab }),
      setTheme: (theme) => set({ theme }),

      setUiLanguage: async (lang) => {
        const request = ++languageRequest
        try {
          await loadLanguage(lang)
          if (request !== languageRequest) return
          await activateLanguage(lang) // catalogs are loaded, so this switches immediately
          set({ uiLanguage: lang })
        } catch (err) {
          console.error(`Failed to load UI language "${lang}"`, err)
          // Keep the switch truthful: show what is actually rendered (e.g. a
          // persisted 'uk' whose chunk failed at boot falls back to en).
          if (request === languageRequest) set({ uiLanguage: renderedLanguage() })
        }
      },

      setCountry: (id) => {
        const state = get()
        if (state.countryId === id) return
        const snapshot = pickAppState(state)
        const nextStored = state.statesByCountry[id]
        const nextSlice = mergeCountrySlice(nextStored, id)
        set({
          ...nextSlice,
          statesByCountry: {
            ...state.statesByCountry,
            [state.countryId]: snapshot,
          },
          resetUndo: null,
        })
      },

      setField: (key, value) =>
        set((s) => {
          // Reject NaN/Infinity outright: a non-number must never reach the projection.
          if (typeof value === 'number' && !Number.isFinite(value)) return {}
          const patch = { [key]: value } as Partial<AppState>
          if (key === 'lifeExp') {
            // A manual horizon edit unlocks any active percentile mode.
            patch.longevityMode = 'custom'
          } else if (key === 'currentAge' && s.longevityMode !== 'custom') {
            // The percentile age is conditioned on current age — keep lifeExp in sync.
            const age = constrainAges({ ...agesOf(s), currentAge: value as number }, s).currentAge
            const median = getCountry(s.countryId).demographics.lifeExpectancy
            const derived = lifeExpForMode(s.longevityMode, age, median)
            if (derived !== null) patch.lifeExp = derived
          }
          // Keep currentAge ≤ retireAge < lifeExp: an edit moves later ages up, or is held at
          // the earliest allowed value (see `constrainAges`).
          return isAgeKey(key) ? guardAges(s, patch, s) : patch
        }),

      setLongevityMode: (mode) =>
        set((s) => {
          const median = getCountry(s.countryId).demographics.lifeExpectancy
          const derived = lifeExpForMode(mode, s.currentAge, median)
          return derived === null
            ? { longevityMode: mode }
            : guardAges(s, { longevityMode: mode, lifeExp: derived }, s)
        }),

      setProduct: (key, field, value) =>
        set((s) =>
          typeof value === 'number' && !Number.isFinite(value)
            ? {}
            : {
                products: {
                  ...s.products,
                  [key]: { ...s.products[key], [field]: value },
                },
              },
        ),

      setInvestmentRate: (fractionOfNet) => {
        // Clone only AppState — get() includes action fns; structuredClone cannot clone those.
        const state = pickAppState(get())
        calc.setInvestmentRate(state, fractionOfNet)
        set({ products: state.products })
      },

      setRealMode: (real) => set({ realMode: real }),

      setMcCrisis: (patch) => set((s) => ({ mcCrisis: { ...s.mcCrisis, ...patch } })),

      setTornadoMode: (mode) => set({ tornadoMode: mode }),

      reset: () => {
        const { countryId, activeTab, statesByCountry } = get()
        const before = pickAppState(get())
        const fresh = defaultState(countryId)
        const remaining: Record<string, AppState> = {}
        for (const [k, v] of Object.entries(statesByCountry)) {
          if (k !== countryId) remaining[k] = v
        }
        set({ ...fresh, activeTab, statesByCountry: remaining, resetUndo: before })
      },

      undoReset: () => {
        const { resetUndo, countryId } = get()
        if (!resetUndo) return
        set(
          resetUndo.countryId === countryId
            ? { ...resetUndo, resetUndo: null }
            : { resetUndo: null },
        )
      },

      dismissResetUndo: () => set({ resetUndo: null }),
    }),
    {
      name: 'pension-app-state-v2',
      partialize: (s) => ({
        activeCountry: s.countryId,
        uiLanguage: s.uiLanguage,
        theme: s.theme,
        statesByCountry: { ...s.statesByCountry, [s.countryId]: pickAppState(s) },
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as {
          activeCountry?: string
          uiLanguage?: unknown
          theme?: unknown
          statesByCountry?: Record<string, Partial<AppState>>
        }
        const activeId =
          p.activeCountry && getCountry(p.activeCountry).id === p.activeCountry
            ? p.activeCountry
            : DEFAULT_COUNTRY_ID
        const stored = p.statesByCountry ?? {}
        // Rebuild map: only keep slots for currently-known countries.
        const rebuilt: Record<string, AppState> = {}
        for (const country of COUNTRIES) {
          if (stored[country.id]) {
            rebuilt[country.id] = mergeCountrySlice(stored[country.id], country.id)
          }
        }
        const activeSlice = mergeCountrySlice(stored[activeId], activeId)
        return {
          ...current,
          ...activeSlice,
          uiLanguage: isUiLanguage(p.uiLanguage) ? p.uiLanguage : DEFAULT_UI_LANGUAGE,
          theme: isThemePref(p.theme) ? p.theme : 'system',
          statesByCountry: rebuilt,
        }
      },
    },
  ),
)
