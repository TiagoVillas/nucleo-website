'use client'

import type { PublicDashboardData } from '@/app/actions/public-access'
import InstanceList from '@/components/acompanhamento/InstanceList'

export default function PublicDashboardView({
  slug,
  data,
}: {
  slug: string
  data: PublicDashboardData
}) {
  const { client, instances, completedByInstance, peopleImpactedByInstance } = data

  return (
    <div
      className="min-h-[calc(100vh-64px)]"
      style={{ backgroundColor: 'var(--color-bg-alt)' }}
    >
      <div className="max-w-5xl mx-auto px-6 py-12">
        <div className="mb-10">
          <h1
            className="text-3xl font-bold mb-1"
            style={{
              color: 'var(--color-text)',
              fontFamily: 'var(--font-poppins)',
            }}
          >
            Olá, {client.name}
          </h1>
          <p
            className="text-sm"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            Acompanhe aqui os projetos monitorados pela sua organização.
          </p>
        </div>

        <h2
          className="text-sm font-semibold uppercase tracking-widest mb-6"
          style={{ color: 'var(--color-text-secondary)' }}
        >
          Projetos monitorados
        </h2>

        <InstanceList
          instances={instances}
          completedByInstance={completedByInstance}
          peopleImpactedByInstance={peopleImpactedByInstance}
          hrefFor={(instance) => `/acompanhamento/${slug}/projeto/${instance.id}`}
          emptyTitle="Nenhum projeto registrado ainda"
          emptyDescription="Quando um projeto for associado à sua conta, ele aparecerá aqui."
        />
      </div>
    </div>
  )
}
