import { Link } from 'react-router-dom'
import { DeviceHeader } from './DeviceHeader'
import { usePageTitle } from './hooks'
import { Notice } from './Notice'

/** For an address that does not exist, and for a page that failed to open. */
export function MissingPage({ broken = false }: { broken?: boolean }) {
  usePageTitle(broken ? 'Algo falló · Pokédex' : 'Página no encontrada · Pokédex')
  return (
    <>
      <DeviceHeader title={<h1 className="device-title">Pokédex</h1>} />
      <main id="contenido" className="pt-16">
        {broken ? (
          <Notice title="La página no se pudo abrir">
            <p>Puede ser la conexión. Volvé a cargarla y, si sigue igual, entrá desde la lista.</p>
            <div className="notice-actions">
              <button
                type="button"
                className="control main"
                onClick={() => window.location.reload()}
              >
                Volver a cargar
              </button>
              <a className="control" href="/">
                Ir a la lista
              </a>
            </div>
          </Notice>
        ) : (
          <Notice title="Esta página no existe">
            <p>La dirección no lleva a ningún Pokémon.</p>
            <Link className="control main" to="/">
              Ir a la lista
            </Link>
          </Notice>
        )}
      </main>
    </>
  )
}
