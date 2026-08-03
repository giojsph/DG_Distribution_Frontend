import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import './index.css'
import App from './App.jsx'
import { queryClient } from './lib/queryClient'
import { bootstrapTheme } from './hooks/useTheme'

// Defense in depth — the inline script in index.html already applies the
// theme class on first paint. This re-runs it once before React mounts
// so an out-of-sync index.html (e.g. cached) can't strand us in the
// wrong theme.
bootstrapTheme()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
)
