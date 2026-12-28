import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/cal-sans/400.css'
import '@fontsource/cal-sans/500.css'
import '@fontsource/cal-sans/600.css'
import '@fontsource/cal-sans/700.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode><App /></StrictMode>,
)
