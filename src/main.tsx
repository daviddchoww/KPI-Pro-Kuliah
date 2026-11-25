import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource-variable/plus-jakarta-sans'
import './index.css'
import App from './App.tsx'

// Khusus `npm run dev`: buka store ke window supaya QA visual (screenshot
// halaman internal dengan data seed) bisa menyimulasikan sesi tanpa Supabase.
// Blok ini dihapus oleh Vite saat build production.
if (import.meta.env.DEV) {
  void Promise.all([import('@/data/authStore'), import('@/data/store')]).then(([auth, store]) => {
    Object.assign(window, { __kpiQa: { useAuthStore: auth.useAuthStore, useKpiStore: store.useKpiStore } })
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Opt-in dini ke perilaku React Router v7; sekalian menghilangkan dua
        future-flag warning yang selama ini memenuhi console. */}
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
