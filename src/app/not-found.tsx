import Link from 'next/link'

export const metadata = {
  title: 'Página não encontrada | Núcleo Cultural',
  robots: { index: false, follow: false },
}

export default function NotFound() {
  return (
    <main
      className="min-h-[calc(100vh-128px)] flex items-center justify-center px-6 py-20"
      style={{ backgroundColor: 'var(--color-bg)' }}
    >
      <div className="max-w-md text-center">
        <p
          className="text-sm font-semibold uppercase tracking-widest mb-4"
          style={{ color: 'var(--color-primary)' }}
        >
          Erro 404
        </p>
        <h1
          className="text-3xl md:text-4xl font-bold mb-4"
          style={{
            fontFamily: 'var(--font-poppins), sans-serif',
            color: 'var(--color-text)',
          }}
        >
          Página não encontrada
        </h1>
        <p
          className="text-base mb-8"
          style={{ color: 'var(--color-text-secondary)' }}
        >
          O endereço que você acessou não existe ou foi removido.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center px-6 py-3 rounded-full text-sm font-semibold transition-colors"
          style={{
            backgroundColor: 'var(--color-primary)',
            color: '#ffffff',
          }}
        >
          Voltar para a página inicial
        </Link>
      </div>
    </main>
  )
}
