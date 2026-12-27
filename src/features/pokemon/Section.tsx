import type { ReactNode } from 'react'

interface SectionProps {
  id: string
  title: string
  /** One sentence under the title */
  lead?: ReactNode
  children: ReactNode
}

export function Section({ id, title, lead, children }: SectionProps) {
  return (
    <section id={id} className="data" aria-labelledby={`${id}-titulo`}>
      <h2 id={`${id}-titulo`} tabIndex={-1}>
        {title}
      </h2>
      {lead && <p className="data-lead">{lead}</p>}
      {children}
    </section>
  )
}
