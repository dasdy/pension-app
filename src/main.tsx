import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/caveat/latin-400.css'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/inter/latin-700.css'
import '@fontsource/jetbrains-mono/latin-400.css'
import '@fontsource/jetbrains-mono/latin-500.css'
import '@fontsource/jetbrains-mono/latin-600.css'
import './styles/global.css'
import './styles/mobile.css'
import { activateLanguage } from './i18n'
import { useAppStore } from './store/useAppStore'
import App from './App.tsx'

// The store hydrates synchronously from localStorage; load a persisted non-default
// language before the first render so there is no flash of English.
void activateLanguage(useAppStore.getState().uiLanguage)
  .catch((err: unknown) => console.error('Failed to load UI language', err))
  .finally(() => {
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
  })
