import { useEffect, useRef } from 'react'
import { Icon } from '../../ui/Icon'

interface SearchFieldProps {
  value: string
  onChange: (text: string) => void
}

export function SearchField({ value, onChange }: SearchFieldProps) {
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const focus = (event: KeyboardEvent) => {
      const { key: pressed, target } = event
      const busy =
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        document.querySelector('dialog[open]') ||
        (target instanceof Element && target.closest('input, textarea, select'))
      if (pressed !== '/' || busy) return
      event.preventDefault()
      input.current?.focus()
      input.current?.select()
    }
    window.addEventListener('keydown', focus)
    return () => window.removeEventListener('keydown', focus)
  }, [])

  return (
    <form
      className="dex-search"
      role="search"
      onSubmit={(event) => {
        event.preventDefault()
        // Puts the phone keyboard away; the results are already there
        input.current?.blur()
      }}
    >
      <Icon name="search" />
      <input
        ref={input}
        type="search"
        aria-label="Buscar por nombre o número"
        aria-keyshortcuts="/"
        placeholder="Nombre o número"
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {value ? (
        <button
          type="button"
          aria-label="Borrar la búsqueda"
          onClick={() => {
            onChange('')
            input.current?.focus()
          }}
        >
          <Icon name="close" />
        </button>
      ) : (
        <kbd aria-hidden="true">/</kbd>
      )}
    </form>
  )
}
