import type { ReactNode } from 'react'
import './notice.css'

/** A message in place of the content: what happened and what to do about it. */
export function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="notice">
      <span className="notice-disc" aria-hidden="true" />
      <h2>{title}</h2>
      {children}
    </div>
  )
}
