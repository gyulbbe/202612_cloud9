import { StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { Loading, Trouble } from './ui/Trouble'
import './app.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Trouble>
      <Suspense fallback={<Loading />}>
        <App />
      </Suspense>
    </Trouble>
  </StrictMode>,
)
