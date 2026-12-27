import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { DexPage } from './features/dex/DexPage.tsx'
import { MissingPage } from './ui/MissingPage.tsx'

// The list puts the scroll back itself, once its height is known
window.history.scrollRestoration = 'manual'

// Without this every address typed by hand would share one name, and one remembered place
if (!window.history.state?.key) {
  const name = Math.random().toString(36).slice(2, 10)
  window.history.replaceState({ ...window.history.state, key: name }, '')
}

// A data router, because the plain one ignores viewTransition
const router = createBrowserRouter([
  {
    element: <App />,
    errorElement: <MissingPage broken />,
    hydrateFallbackElement: <></>,
    children: [
      { path: '/', element: <DexPage /> },
      {
        path: '/pokemon/:slug',
        lazy: async () => ({
          Component: (await import('./features/pokemon/PokemonPage.tsx')).PokemonPage,
        }),
      },
      { path: '*', element: <MissingPage /> },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
