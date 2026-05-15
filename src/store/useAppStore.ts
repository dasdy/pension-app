import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { calc, defaultState } from '../lib/calc'
import type { AppState, CrisisType, McCrisis, ProductKey, TornadoMode } from '../lib/types'

/** Serializable slice of the store — safe to structuredClone for what-if sims. */
export function pickAppState(s: AppStore): AppState {
  return {
    currentAge: s.currentAge,
    retireAge: s.retireAge,
    lifeExp: s.lifeExp,
    salary: s.salary,
    necessaryExpenses: s.necessaryExpenses,
    inflation: s.inflation,
    retirementReturn: s.retirementReturn,
    realMode: s.realMode,
    statePension: s.statePension,
    scaleContributionsWithInflation: s.scaleContributionsWithInflation,
    scaleSalaryWithInflation: s.scaleSalaryWithInflation,
    mcCrisis: { ...s.mcCrisis },
    tornadoMode: s.tornadoMode,
    products: structuredClone(s.products),
  }
}

interface AppStore extends AppState {
  activeTab: 'dashboard' | 'visuals' | 'assumptions'
  setActiveTab: (tab: 'dashboard' | 'visuals' | 'assumptions') => void
  setField: <K extends keyof AppState>(key: K, value: AppState[K]) => void
  setProduct: (key: ProductKey, field: 'monthly' | 'returnRate' | 'taxRate', value: number) => void
  setInvestmentRate: (fractionOfNet: number) => void
  setRealMode: (real: boolean) => void
  setMcCrisis: (patch: Partial<McCrisis>) => void
  setTornadoMode: (mode: TornadoMode) => void
  reset: () => void
}

const persistedKeys: (keyof AppState)[] = [
  'currentAge',
  'retireAge',
  'lifeExp',
  'salary',
  'necessaryExpenses',
  'inflation',
  'retirementReturn',
  'realMode',
  'statePension',
  'scaleContributionsWithInflation',
  'scaleSalaryWithInflation',
  'mcCrisis',
  'tornadoMode',
  'products',
]

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
      ...defaultState(),
      activeTab: 'dashboard',

      setActiveTab: (tab) => set({ activeTab: tab }),

      setField: (key, value) => set({ [key]: value } as Partial<AppStore>),

      setProduct: (key, field, value) =>
        set((s) => ({
          products: {
            ...s.products,
            [key]: { ...s.products[key], [field]: value },
          },
        })),

      setInvestmentRate: (fractionOfNet) => {
        // Clone only AppState — get() includes action fns; structuredClone cannot clone those.
        const state = pickAppState(get())
        calc.setInvestmentRate(state, fractionOfNet)
        set({ products: state.products })
      },

      setRealMode: (real) => set({ realMode: real }),

      setMcCrisis: (patch) =>
        set((s) => ({ mcCrisis: { ...s.mcCrisis, ...patch } })),

      setTornadoMode: (mode) => set({ tornadoMode: mode }),

      reset: () => set({ ...defaultState(), activeTab: get().activeTab }),
    }),
    {
      name: 'pension-app-state',
      partialize: (s) => {
        const out: Record<string, unknown> = {}
        for (const k of persistedKeys) out[k] = s[k]
        return out
      },
      merge: (persisted, current) => ({
        ...current,
        ...(persisted as Partial<AppState>),
        mcCrisis: {
          ...defaultState().mcCrisis,
          ...((persisted as Partial<AppState>)?.mcCrisis ?? {}),
        },
        products: {
          ...defaultState().products,
          ...((persisted as Partial<AppState>)?.products ?? {}),
        },
      }),
    },
  ),
)

export type { CrisisType }
