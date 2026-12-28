import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { DexPage } from './features/dex/DexPage.tsx'
import { listenForPresses } from './features/pokemon/announcer.ts'
import './lib/letters.ts'
import { Lid } from './ui/Lid.tsx'
import { MissingPage } from './ui/MissingPage.tsx'
import { opensLid } from './ui/opening.ts'

// The list puts the scroll back itself, once its height is known
window.history.scrollRestoration = 'manual'

// Without this every address typed by hand would share one name, and one remembered place
if (!window.history.state?.key) {
  const name = Math.random().toString(36).slice(2, 10)
  window.history.replaceState({ ...window.history.state, key: name }, '')
}

// Caches of the previous version. Its pictures were kept without CORS and are useless as textures.
if ('caches' in window) {
  for (const old of ['pokemon-sprites', 'pokeapi-data']) void caches.delete(old).catch(() => {})
}

listenForPresses()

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
      {
        path: '/quien-es',
        lazy: async () => ({
          Component: (await import('./features/quiz/QuizPage.tsx')).QuizPage,
        }),
      },
      {
        path: '/comparar',
        lazy: async () => ({
          Component: (await import('./features/compare/ComparePage.tsx')).ComparePage,
        }),
      },
      {
        path: '/equipos',
        lazy: async () => ({
          Component: (await import('./features/teams/TeamsPage.tsx')).TeamsPage,
        }),
      },
      ...['/equipos/:id', '/equipo'].map((path) => ({
        path,
        lazy: async () => ({
          Component: (await import('./features/teams/TeamPage.tsx')).TeamPage,
        }),
      })),
      { path: '*', element: <MissingPage /> },
    ],
  },
])

const lid = opensLid(
  () => window.localStorage,
  window.location.pathname === '/' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
    {lid && <Lid />}
  </StrictMode>,
)
