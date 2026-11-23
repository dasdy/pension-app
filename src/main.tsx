import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Per-weight files declare every subset (latin, latin-ext, cyrillic, …) with a `unicode-range`,
// so the browser downloads only the subsets a page uses: Cyrillic for УКР, latin-ext for
// Czech/Polish/Croatian diacritics and ₴. The `latin-*` files have no range and can't be combined.
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/700.css'
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/500.css'
import '@fontsource/jetbrains-mono/600.css'
import './styles/global.css'
import './styles/mobile.css'
import { useAppStore } from './store/useAppStore'
import { applyTheme, resolveTheme } from './hooks/useTheme'
import App from './App.tsx'

// Theme before the first paint, so a dark-mode reload doesn't flash the light page.
applyTheme(resolveTheme(useAppStore.getState().theme))

// The store hydrates synchronously from localStorage; load a persisted non-default
// language before the first render so there is no flash of English.
// `setUiLanguage` never rejects; on failure it resets the store to English.
void useAppStore
  .getState()
  .setUiLanguage(useAppStore.getState().uiLanguage)
  .then(() => {
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
  })
