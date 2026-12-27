// Temporary: the previous detail page inside the new shell, until the 3D one takes its place.
import { useLayoutEffect } from 'react'
import type { MouseEvent } from 'react'
import { Link, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import { DeviceHeader } from '../../ui/DeviceHeader'
import { usePageTitle } from '../../ui/hooks'
import { PokemonDetailPage } from '../pokemon-detail/PokemonDetailPage'
import { wayBack } from './place'
import { useDex } from './useDex'

export function OldDetail() {
  const slug = useParams()['*'] ?? ''
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { entries, failed } = useDex()
  const entry = entries?.find((candidate) => candidate.slug === slug)
  usePageTitle(`${entry?.name ?? 'Pokémon'} · Pokédex`)

  useLayoutEffect(() => {
    // Not as an expression: scrollTo returns a promise in new browsers, and React would call it
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [slug])

  const back = wayBack()
  // Its own way back goes to the plain list, or to itself when the species has no form of its name
  const catchBack = (event: MouseEvent) => {
    const target = (event.target as Element).closest('a')?.getAttribute('href')
    if (target !== '/' && target !== pathname) return
    event.preventDefault()
    event.stopPropagation()
    void navigate(back.to, { state: back.state, viewTransition: true })
  }

  return (
    <>
      <DeviceHeader
        title={
          <Link className="device-title" viewTransition {...back}>
            Pokédex
          </Link>
        }
      />
      <main id="contenido" className="pt-10" onClickCapture={catchBack}>
        {/* PokeAPI knows Deoxys and others by their number, not by the name of the species */}
        {(entries || failed) && (
          <Routes location={`/pokemon/${entry?.id ?? slug}`}>
            <Route path=":name" element={<PokemonDetailPage />} />
          </Routes>
        )}
      </main>
    </>
  )
}
