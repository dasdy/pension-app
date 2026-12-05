# Small Pension Calculator

A personal retirement projection UI covering multiple country regimes (Canada, Croatia, Czech Republic, Germany, Netherlands, Poland, Portugal, Spain, Ukraine, United Kingdom, United States). Pick a country and the calculator wires up its local products (e.g. **DIP** / **DPS** / **stavební spoření** for CZ, **ISA** / **SIPP** / **GIA** for UK, **IKE** / **IKZE** for PL, **НПФ** for UA, taxable or tax-wrapped equity in every country), payroll model, and individual-contractor regime where one exists (**OSVČ**, **ФОП**, UK sole trader, …). Numbers are projections from your inputs — including inflation, assumed returns, and state pension — with **deterministic paths** on the Dashboard and richer stress / sensitivity tooling on Visuals.

**This app is educational, not financial or tax advice.** Read the Assumptions tab before relying on outputs.

## Features

- **Dashboard** — country selector, live inputs sidebar, KPI summary (portfolio / state pension split), breakdown by product, product comparison with “best efficiency” highlight.
- **Visuals** — charts (stacked trajectory, gauges, waterfalls, roadmap, Monte Carlo with crisis presets, tornado sensitivities), money-flow Sankey, and more detail on drawdown maths.
- **Assumptions** — what is and is not modelled for a single household in the selected country.
- **FAQ** — privacy notes and per-country data-source references for the bundled defaults.
- **Real vs nominal** — toggle headline figures between “today’s money” and “future money at retirement”; settings (country, inputs, toggles) persist locally (`localStorage`).

## Screenshots

Captured with **Google Chrome** (Playwright headless `channel: 'chrome'`) at viewport 1440×900.

### Dashboard — summary and breakdown

Shows default inputs alongside projected monthly income split and allocation by product.

![Dashboard](./docs/screenshots/chrome-dashboard.png)

### Visuals — trajectory, stress tests, sensitivities

Chart-focused view including Monte Carlo and tornado plots over the baseline scenario.

![Visuals](./docs/screenshots/chrome-visuals.png)

### Regenerate Chrome screenshots

1. Start dev server (default URL `http://127.0.0.1:5173/`):

   ```bash
   npm run dev -- --host 127.0.0.1 --port 5173
   ```

2. In another terminal:

   ```bash
   npm run screenshots:chrome
   ```

Uses your installed Chrome. If Chrome cannot be launched, run `npx playwright install chrome` once, or install/update [Google Chrome](https://www.google.com/chrome/).

Override URL if needed:

```bash
BASE_URL=http://localhost:5173/ npm run screenshots:chrome
```

(Written to `docs/screenshots/chrome-*.png`.)

## Tech stack

- [React](https://react.dev/) 19 + [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vitejs.dev/)
- [Zustand](https://docs.pmnd.rs/zustand) (persisted store)
- [Apache ECharts](https://echarts.apache.org/) via `echarts-for-react`
- [Playwright](https://playwright.dev/) for end-to-end tests + screenshots
- Fonts: Inter, JetBrains Mono, Caveat ([Fontsource](https://fontsource.org/))

## Development

```bash
npm install
npm run dev
```

```bash
npm run build       # tsc -b && vite build
npm run preview     # preview production build
npm run test        # vitest unit tests (calc helpers)
npm run test:e2e    # Playwright end-to-end suite (auto-starts Vite)
npm run coverage    # combined unit + e2e coverage → coverage/combined/index.html
npm run lint          # oxlint (type-aware)
npm run format:check  # oxfmt
```

Coverage uses Istanbul end-to-end: Vitest's `@vitest/coverage-istanbul` provider for unit tests, and `vite-plugin-istanbul` (enabled when `COVERAGE=1`) to instrument the dev bundle so the Playwright suite contributes too. `e2e/coverage-fixture.ts` dumps `window.__coverage__` to `coverage/.nyc_output/` after each test; `nyc report` merges both into `coverage/combined/`.

## License

GNU GPL v3 — see [`LICENSE`](./LICENSE).
