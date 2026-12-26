import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { Fehlergrenze } from './components/Fehlergrenze'
import { setzeDarstellung } from './logic/darstellung'
import { laden } from './logic/speicher'
import './stil.css'

setzeDarstellung(laden()?.einstellungen.darstellung)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Fehlergrenze>
      <App />
    </Fehlergrenze>
  </StrictMode>,
)
