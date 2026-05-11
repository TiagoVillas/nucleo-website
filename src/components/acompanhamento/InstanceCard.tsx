'use client'

import Image from 'next/image'
import Link from 'next/link'
import type { ProjectInstance } from '@/types'

export type InstanceCardProps = {
  instance: ProjectInstance
  completed: number
  peopleImpacted: number
  href: string
}

export default function InstanceCard({
  instance,
  completed,
  peopleImpacted,
  href,
}: InstanceCardProps) {
  const project = instance.project

  return (
    <Link
      href={href}
      className="bg-white rounded-xl border overflow-hidden cursor-pointer hover:shadow-md transition-shadow flex"
      style={{ borderColor: '#eeeeee', minHeight: 120 }}
    >
      <div
        className="relative shrink-0"
        style={{ width: '35%', minWidth: 120, maxWidth: 200 }}
      >
        {project?.cover_image ? (
          <Image
            src={project.cover_image}
            alt={project.title}
            fill
            className="object-cover"
            sizes="200px"
          />
        ) : (
          <div
            className="w-full h-full flex items-center justify-center text-2xl font-bold"
            style={{
              backgroundColor: 'var(--color-primary-light)',
              color: 'var(--color-primary)',
            }}
          >
            {project?.title?.[0]?.toUpperCase() ?? 'P'}
          </div>
        )}
      </div>

      <div className="flex flex-col justify-between p-4 flex-1 min-w-0">
        <div>
          <div className="flex flex-wrap items-center gap-1.5 mb-1">
            {project?.category && (
              <span
                className="text-xs px-2 py-0.5 rounded-full"
                style={{
                  backgroundColor: 'var(--color-primary-light)',
                  color: 'var(--color-primary-dark)',
                }}
              >
                {project.category.name}
              </span>
            )}
          </div>
          <h3
            className="font-semibold text-base leading-snug mb-1"
            style={{ color: 'var(--color-text)' }}
          >
            {project?.title ?? 'Projeto'}
          </h3>
          {project?.description && (
            <p
              className="text-xs line-clamp-2"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              {project.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2 mt-3">
          <span
            className="text-xs px-2 py-0.5 rounded-full font-medium"
            style={{
              backgroundColor: completed > 0 ? '#dcfce7' : '#f3f4f6',
              color: completed > 0 ? '#166534' : '#6b7280',
            }}
          >
            {completed} {completed === 1 ? 'apresentação concluída' : 'apresentações concluídas'}
          </span>
          <span
            className="text-xs px-2 py-0.5 rounded-full font-medium"
            style={{
              backgroundColor: '#f3f4f6',
              color: '#6b7280',
            }}
          >
            {peopleImpacted.toLocaleString('pt-BR')} pessoas impactadas
          </span>
        </div>
      </div>
    </Link>
  )
}
