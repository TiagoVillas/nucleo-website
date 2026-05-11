import type { PublicTrackingTotals } from '@/app/actions/public-access'

const STATS: Array<{
  key: keyof PublicTrackingTotals
  label: string
  format: (n: number) => string
}> = [
  { key: 'presentations', label: 'Apresentações realizadas', format: (n) => n.toLocaleString('pt-BR') },
  { key: 'peopleImpacted', label: 'Pessoas impactadas', format: (n) => n.toLocaleString('pt-BR') },
  { key: 'cities', label: 'Cidades alcançadas', format: (n) => n.toLocaleString('pt-BR') },
  { key: 'activeProjects', label: 'Projetos ativos', format: (n) => n.toLocaleString('pt-BR') },
]

export default function TotalsHero({ totals }: { totals: PublicTrackingTotals }) {
  return (
    <section
      className="py-16 px-6"
      style={{
        background:
          'linear-gradient(160deg, var(--color-primary-light) 0%, var(--color-bg) 60%)',
      }}
    >
      <div className="max-w-5xl mx-auto">
        <p
          className="text-sm font-semibold uppercase tracking-widest mb-3"
          style={{ color: 'var(--color-primary)' }}
        >
          Acompanhamento
        </p>
        <h1
          className="text-4xl md:text-5xl font-bold mb-4"
          style={{
            fontFamily: 'var(--font-poppins), sans-serif',
            color: 'var(--color-text)',
          }}
        >
          Impacto em tempo real
        </h1>
        <p
          className="text-lg max-w-2xl mb-10"
          style={{
            fontFamily: 'var(--font-inter), sans-serif',
            color: 'var(--color-text-secondary)',
          }}
        >
          Os números do trabalho que realizamos com nossos parceiros — apresentações, pessoas e cidades alcançadas.
        </p>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {STATS.map((stat) => (
            <div
              key={stat.key}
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
                {stat.format(totals[stat.key])}
              </p>
              <p
                className="text-xs font-medium uppercase tracking-wide"
                style={{ color: 'var(--color-text-secondary)' }}
              >
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
