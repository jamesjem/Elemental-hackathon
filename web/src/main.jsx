import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/ibm-plex-sans-thai/400.css'
import '@fontsource/ibm-plex-sans-thai/600.css'
import '@fontsource/ibm-plex-sans-thai/700.css'
import './styles.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {})
}

// Press feedback for every button: ripple from the touch point + a tiny vibration on Android.
document.addEventListener('pointerdown', (e) => {
  const el = e.target.closest?.('.btn, .tile, .chip, .tool, .listen')
  if (!el || el.disabled) return
  const r = el.getBoundingClientRect()
  el.style.setProperty('--rx', `${e.clientX - r.left}px`)
  el.style.setProperty('--ry', `${e.clientY - r.top}px`)
  el.classList.remove('rippling')
  void el.offsetWidth // restart the animation
  el.classList.add('rippling')
  navigator.vibrate?.(8)
})
