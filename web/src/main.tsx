import { StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { Languages } from './language/Languages'
import { Loading, Trouble } from './ui/Trouble'
import './app.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={<Loading wordless />}>
      <Languages>
        <Trouble>
          <Suspense fallback={<Loading />}>
            <App />
          </Suspense>
        </Trouble>
      </Languages>
    </Suspense>
  </StrictMode>,
)
