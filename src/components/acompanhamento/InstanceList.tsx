'use client'

import type { ProjectInstance } from '@/types'
import InstanceCard from './InstanceCard'

export type InstanceListProps = {
  instances: ProjectInstance[]
  completedByInstance: Record<string, number>
  peopleImpactedByInstance: Record<string, number>
  hrefFor: (instance: ProjectInstance) => string
  emptyTitle?: string
  emptyDescription?: string
}

export default function InstanceList({
  instances,
  completedByInstance,
  peopleImpactedByInstance,
  hrefFor,
  emptyTitle = 'Nenhum projeto registrado ainda',
  emptyDescription = 'Quando um projeto for adicionado, ele aparecerá aqui.',
}: InstanceListProps) {
  if (instances.length === 0) {
    return (
      <div
        className="rounded-xl border-2 border-dashed flex flex-col items-center justify-center py-20 text-center"
        style={{ borderColor: '#dddddd' }}
      >
        <div
          className="w-12 h-12 rounded-full flex items-center justify-center mb-4"
          style={{ backgroundColor: 'var(--color-primary-light)' }}
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ color: 'var(--color-primary)' }}
          >
            <path d="M3 3h18v18H3z" />
            <path d="M3 9h18M9 21V9" />
          </svg>
        </div>
        <p
          className="font-medium mb-1"
          style={{ color: 'var(--color-text)' }}
        >
          {emptyTitle}
        </p>
        <p
          className="text-sm"
          style={{ color: 'var(--color-text-secondary)' }}
        >
          {emptyDescription}
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {instances.map((instance) => (
        <InstanceCard
          key={instance.id}
          instance={instance}
          completed={completedByInstance[instance.id] ?? 0}
          peopleImpacted={peopleImpactedByInstance[instance.id] ?? 0}
          href={hrefFor(instance)}
        />
      ))}
    </div>
  )
}
