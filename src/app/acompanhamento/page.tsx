import { getPublicTrackingOverview } from '@/app/actions/public-access'
import TotalsHero from '@/components/acompanhamento/TotalsHero'
import InstanceList from '@/components/acompanhamento/InstanceList'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Acompanhamento de Projetos | Núcleo Cultural',
  description:
    'Acompanhe em tempo real o impacto dos projetos culturais e sociais executados pela Núcleo Cultural em parceria com clientes e patrocinadores.',
  robots: { index: true, follow: true },
}

export default async function AcompanhamentoPage() {
  const overview = await getPublicTrackingOverview()

  return (
    <main style={{ backgroundColor: 'var(--color-bg)' }}>
      <TotalsHero totals={overview.totals} />

      <section className="max-w-5xl mx-auto px-6 py-12">
        <h2
          className="text-sm font-semibold uppercase tracking-widest mb-6"
          style={{ color: 'var(--color-text-secondary)' }}
        >
          Projetos em acompanhamento
        </h2>

        <InstanceList
          instances={overview.instances}
          completedByInstance={overview.completedByInstance}
          peopleImpactedByInstance={overview.peopleImpactedByInstance}
          hrefFor={(instance) => `/acompanhamento/instancia/${instance.id}`}
          emptyTitle="Nenhum projeto em acompanhamento no momento"
          emptyDescription="Quando um projeto for iniciado, ele aparecerá aqui."
        />
      </section>
    </main>
  )
}
