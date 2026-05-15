# Czech Pension Calculator

A personal retirement projection UI for Czech savings products (**DIP**, **DPS**, brokerage equities, building savings **stavební spoření**, life insurance wrappers, deposits). Numbers are projections from your inputs—including inflation, assumed returns, and state pension—with **deterministic paths** on the Dashboard and richer stress / sensitivity tooling on Visuals.

**This app is educational, not financial or tax advice.** Read the Assumptions tab before relying on outputs.

## Features

- **Dashboard** — live inputs sidebar, KPI summary (portfolio / state pension split), breakdown by product, product comparison with “best efficiency” highlight.
- **Visuals** — charts (stacked trajectory, gauges, waterfalls, roadmap, Monte Carlo with crisis presets, tornado sensitivities), money-flow Sankey, and more detail on drawdown maths.
- **Assumptions** — what is and is not modelled for a single household in Czech Kč context.
- **Real vs nominal** — toggle headline figures between “today’s Kč” and “future Kč at retirement”; settings persist locally (`localStorage`).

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

- [React](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vitejs.dev/)
- [Zustand](https://docs.pmnd.rs/zustand) (persisted store)
- [Apache ECharts](https://echarts.apache.org/) via `echarts-for-react`
- Fonts: Inter, JetBrains Mono, Caveat ([Fontsource](https://fontsource.org/))

## Development

```bash
npm install
npm run dev
```

```bash
npm run build       # production build
npm run preview     # preview build
npm run test        # vitest unit tests (calc helpers)
npm run lint
```

## License

GNU GPL v3 — see [`LICENSE`](./LICENSE).
