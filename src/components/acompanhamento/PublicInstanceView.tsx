'use client'

import Image from 'next/image'
import Link from 'next/link'
import type { PublicInstanceData } from '@/app/actions/public-access'

const STATUS_LABEL: Record<string, string> = {
  completed: 'Concluída',
  scheduled: 'Agendada',
  rescheduled: 'Remarcada',
  cancelled: 'Cancelada',
}

const STATUS_DOT_COLOR: Record<string, string> = {
  completed: '#22c55e',
  scheduled: '#3b82f6',
  rescheduled: '#eab308',
  cancelled: '#ef4444',
}

const STATUS_BG_COLOR: Record<string, string> = {
  completed: 'rgba(34, 197, 94, 0.2)',
  scheduled: 'rgba(59, 130, 246, 0.2)',
  rescheduled: 'rgba(234, 179, 8, 0.2)',
  cancelled: 'rgba(239, 68, 68, 0.2)',
}

const STATUS_BORDER_COLOR: Record<string, string> = {
  completed: 'rgba(34, 197, 94, 0.4)',
  scheduled: 'rgba(59, 130, 246, 0.4)',
  rescheduled: 'rgba(234, 179, 8, 0.4)',
  cancelled: 'rgba(239, 68, 68, 0.4)',
}

function formatDate(dateStr: string | null) {
  if (!dateStr) return null
  return new Date(dateStr).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function PublicInstanceView({
  backHref,
  data,
}: {
  backHref: string
  data: PublicInstanceData
}) {
  const { instance, presentations } = data
  const completedPresentations = presentations.filter((p) => p.status === 'completed')
  const completedCount = completedPresentations.length
  const peopleImpacted = completedPresentations.reduce(
    (sum, p) => sum + (p.audience ?? 0),
    0
  )
  const project = instance.project

  return (
    <div
      className="min-h-[calc(100vh-64px)]"
      style={{ backgroundColor: 'var(--color-bg-alt)' }}
    >
      <div
        className="relative w-full overflow-hidden h-[45vh] md:h-[80vh]"
        style={{ backgroundColor: 'var(--color-bg-alt)' }}
      >
        {project?.cover_image ? (
          <Image
            src={project.cover_image}
            alt={project?.title ?? ''}
            fill
            className="object-contain"
            sizes="100vw"
            priority
          />
        ) : (
          <div
            className="w-full h-full"
            style={{ backgroundColor: 'var(--color-bg-dark)' }}
          />
        )}
        <Link
          href={backHref}
          className="absolute top-4 left-4 md:top-6 md:left-6 flex items-center gap-1 text-sm text-white font-medium px-3 py-1.5 rounded-lg transition-colors"
          style={{ backgroundColor: 'rgba(0,0,0,0.35)' }}
        >
          ← Voltar
        </Link>
      </div>

      {instance.sponsor_logo && (
        <div className="w-full flex items-center justify-center py-6 md:py-12 px-6">
          <Image
            src={instance.sponsor_logo}
            alt={instance.sponsor_name ?? 'Patrocinador'}
            width={1200}
            height={420}
            className="object-contain max-h-48 md:max-h-[420px]"
            style={{ width: 'auto', maxWidth: 840 }}
          />
        </div>
      )}

      <div className="max-w-4xl mx-auto px-5 md:px-6 py-8 md:py-10 flex flex-col gap-6 md:gap-10">
        <div>
          {project?.category && (
            <span
              className="inline-block text-xs px-2 py-0.5 rounded-full mb-3 font-medium"
              style={{
                backgroundColor: 'var(--color-primary)',
                color: 'white',
              }}
            >
              {project.category.name}
            </span>
          )}
          <h1
            className="text-2xl md:text-3xl font-bold"
            style={{ color: 'var(--color-text)', fontFamily: 'var(--font-poppins)' }}
          >
            {project?.title ?? 'Projeto'}
          </h1>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div
            className="bg-white rounded-xl border p-6 text-center"
            style={{ borderColor: '#eeeeee' }}
          >
            <p
              className="font-bold mb-1"
              style={{
                fontSize: '2rem',
                color: 'var(--color-text)',
                fontFamily: 'var(--font-poppins)',
              }}
            >
              {completedCount}
            </p>
            <p
              className="text-xs font-medium uppercase tracking-wide"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              Apresentações Concluídas
            </p>
          </div>
          <div
            className="bg-white rounded-xl border p-6 text-center"
            style={{ borderColor: '#eeeeee' }}
          >
            <p
              className="font-bold mb-1"
              style={{
                fontSize: '2rem',
                color: 'var(--color-text)',
                fontFamily: 'var(--font-poppins)',
              }}
            >
              {peopleImpacted.toLocaleString('pt-BR')}
            </p>
            <p
              className="text-xs font-medium uppercase tracking-wide"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              Pessoas Impactadas
            </p>
          </div>
        </div>

        <div>
          <h2
            className="text-lg font-bold mb-4"
            style={{
              color: 'var(--color-text)',
              fontFamily: 'var(--font-poppins)',
            }}
          >
            Apresentações
          </h2>

          {presentations.length === 0 ? (
            <p
              className="text-sm"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              Nenhuma apresentação registrada ainda.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {presentations.map((p, idx) => {
                const showImage = p.status === 'completed' && p.image
                return (
                  <div
                    key={p.id}
                    className={`bg-white rounded-xl border overflow-hidden flex flex-col md:flex-row ${showImage ? '' : 'p-5 gap-4'}`}
                    style={{ borderColor: '#eeeeee' }}
                  >
                    {showImage && (
                      <div className="relative shrink-0 w-full h-56 md:h-auto md:w-[200px] md:self-stretch">
                        <Image
                          src={p.image!}
                          alt={p.title ?? 'Apresentação'}
                          fill
                          className="object-cover"
                          sizes="(min-width: 768px) 200px, 100vw"
                        />
                      </div>
                    )}
                    <div className={`flex-1 min-w-0 flex flex-col gap-2 ${showImage ? 'p-4 md:p-5' : ''}`}>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="text-sm font-bold shrink-0"
                            style={{
                              color: 'var(--color-primary)',
                              fontFamily: 'var(--font-poppins)',
                            }}
                          >
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span
                            className="font-semibold truncate"
                            style={{ color: 'var(--color-text)' }}
                          >
                            {p.title ?? 'Apresentação'}
                          </span>
                        </div>
                        <span
                          className="inline-flex items-center gap-2 text-xs px-2.5 py-1 rounded-full font-medium shrink-0"
                          style={{
                            backgroundColor: STATUS_BG_COLOR[p.status] ?? STATUS_BG_COLOR.scheduled,
                            border: `1px solid ${STATUS_BORDER_COLOR[p.status] ?? STATUS_BORDER_COLOR.scheduled}`,
                            color: 'var(--color-text)',
                          }}
                        >
                          <span
                            className="rounded-full shrink-0"
                            style={{ width: 8, height: 8, backgroundColor: STATUS_DOT_COLOR[p.status] ?? STATUS_DOT_COLOR.scheduled }}
                          />
                          {STATUS_LABEL[p.status] ?? p.status}
                        </span>
                      </div>

                      <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-2 md:gap-3 text-xs">
                        <div
                          className="flex flex-wrap items-center gap-x-3 gap-y-1"
                          style={{ color: 'var(--color-text-secondary)' }}
                        >
                          {p.location_name && <span>{p.location_name}</span>}
                          {p.city && <span>{p.city}</span>}
                          {p.audience && (
                            <span
                              className="px-2.5 py-1 rounded-full font-medium"
                              style={{
                                backgroundColor: '#f3f4f6',
                                color: 'var(--color-text-secondary)',
                              }}
                            >
                              {p.audience.toLocaleString('pt-BR')} pessoas
                            </span>
                          )}
                        </div>
                        {p.presentation_date && (
                          <span
                            className="self-start px-2.5 py-1 rounded-full font-medium md:shrink-0"
                            style={{
                              backgroundColor: '#f3f4f6',
                              color: 'var(--color-text-secondary)',
                            }}
                          >
                            {formatDate(p.presentation_date)}
                          </span>
                        )}
                      </div>

                      {p.address && (
                        <p
                          className="text-xs"
                          style={{ color: '#aaaaaa' }}
                        >
                          {p.address}
                        </p>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
