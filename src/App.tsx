import { Outlet } from 'react-router-dom'

function App() {
  return (
    <>
      <a className="skip" href="#contenido">
        Saltar al contenido
      </a>
      <Outlet />
      <footer className="credits">
        <p>
          Pokémon y sus personajes pertenecen a Nintendo, Creatures y GAME FREAK. Este sitio lo hizo
          un fan, sin fines de lucro.
        </p>
        <p>
          Datos e imágenes de <a href="https://pokeapi.co/">PokéAPI</a>. Modelos 3D del proyecto{' '}
          <a href="https://github.com/Pokemon-3D-api/assets">Pokémon 3D API</a>. Voz generada con{' '}
          <a href="https://fish.audio/">Fish Audio</a>.
        </p>
      </footer>
    </>
  )
}

export default App
