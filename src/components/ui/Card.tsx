import type { ReactNode } from 'react'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`app-card rounded-2xl bg-white/95 dark:bg-base-800/95 border border-base-100 dark:border-base-700 shadow-sm shadow-base-900/5 p-4 ${className}`}>
      {children}
    </div>
  )
}
