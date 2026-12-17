import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// After a new deploy, an open tab still points at the old code files, which no longer exist.
// Reload once to pick up the new version; the time check stops a reload loop if the server is really down.
window.addEventListener('vite:preloadError', (event) => {
  const last = Number(sessionStorage.getItem('cms.chunkReload') ?? 0)
  if (Date.now() - last < 10_000) return
  event.preventDefault()
  sessionStorage.setItem('cms.chunkReload', String(Date.now()))
  window.location.reload()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
