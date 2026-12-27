import { Outlet } from 'react-router-dom'

function App() {
  return (
    <>
      <a className="skip" href="#contenido">
        Saltar al contenido
      </a>
      <Outlet />
      <footer className="credits">
        Pokémon es una marca de Nintendo, Creatures y GAME FREAK. Este sitio es de fans, sin fines
        de lucro. Datos e imágenes de <a href="https://pokeapi.co/">PokéAPI</a>.
      </footer>
    </>
  )
}

export default App
