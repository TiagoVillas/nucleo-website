'use client'

import Link from 'next/link'
import { useEffect } from 'react'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[error-boundary]', error)
  }, [error])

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
          Algo deu errado
        </p>
        <h1
          className="text-3xl md:text-4xl font-bold mb-4"
          style={{
            fontFamily: 'var(--font-poppins), sans-serif',
            color: 'var(--color-text)',
          }}
        >
          Não foi possível carregar a página
        </h1>
        <p
          className="text-base mb-8"
          style={{ color: 'var(--color-text-secondary)' }}
        >
          Tente novamente em alguns instantes. Se o problema continuar, entre em contato.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={reset}
            className="inline-flex items-center justify-center px-6 py-3 rounded-full text-sm font-semibold transition-colors"
            style={{
              backgroundColor: 'var(--color-primary)',
              color: '#ffffff',
            }}
          >
            Tentar novamente
          </button>
          <Link
            href="/"
            className="inline-flex items-center justify-center px-6 py-3 rounded-full text-sm font-semibold transition-colors border"
            style={{
              borderColor: 'var(--color-text-secondary)',
              color: 'var(--color-text)',
            }}
          >
            Voltar ao início
          </Link>
        </div>
      </div>
    </main>
  )
}
