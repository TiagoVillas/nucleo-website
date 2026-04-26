'use client'

import { useState } from 'react'
import { regenerateClientAccessToken } from '@/app/actions/client-tokens'

type Props = {
  clientId: string
  initialToken: string
  onTokenChanged?: (newToken: string) => void
}

export default function AccessTokenSection({ clientId, initialToken, onTokenChanged }: Props) {
  const [token, setToken] = useState(initialToken)
  const [regenerating, setRegenerating] = useState(false)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')

  const baseUrl =
    typeof window !== 'undefined' ? window.location.origin : ''
  const link = `${baseUrl}/acompanhamento/${token}`

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('Não foi possível copiar.')
    }
  }

  async function handleRegenerate() {
    if (
      !confirm(
        'Gerar novo link? O link atual deixará de funcionar imediatamente.'
      )
    )
      return
    setRegenerating(true)
    setError('')
    const result = await regenerateClientAccessToken(clientId)
    if ('error' in result) {
      setError(result.error)
    } else {
      setToken(result.token)
      onTokenChanged?.(result.token)
      setCopied(false)
    }
    setRegenerating(false)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <h3
        style={{
          fontSize: 14,
          fontWeight: 700,
          color: '#555',
          textTransform: 'uppercase',
          letterSpacing: 1,
          margin: 0,
        }}
      >
        Link de Acompanhamento
      </h3>
      <p style={{ fontSize: 12, color: '#888', margin: 0 }}>
        Compartilhe este link com o cliente. Quem tiver o link consegue ver os
        projetos sem precisar de login.
      </p>
      <div
        style={{
          display: 'flex',
          gap: 8,
          alignItems: 'stretch',
          flexWrap: 'wrap',
        }}
      >
        <input
          readOnly
          value={link}
          onFocus={(e) => e.currentTarget.select()}
          style={{
            flex: '1 1 240px',
            padding: '8px 12px',
            border: '1px solid #ddd',
            borderRadius: 6,
            fontSize: 12,
            background: '#f8f9fa',
            color: '#1a1a1a',
            fontFamily: 'monospace',
            minWidth: 0,
          }}
        />
        <button
          type="button"
          onClick={handleCopy}
          style={{
            padding: '8px 14px',
            borderRadius: 6,
            border: '1px solid #e0e0e0',
            background: copied ? '#dcfce7' : 'white',
            color: copied ? '#166534' : '#1a1a1a',
            cursor: 'pointer',
            fontWeight: 600,
            fontSize: 13,
            whiteSpace: 'nowrap',
          }}
        >
          {copied ? '✓ Copiado' : 'Copiar link'}
        </button>
        <button
          type="button"
          onClick={handleRegenerate}
          disabled={regenerating}
          style={{
            padding: '8px 14px',
            borderRadius: 6,
            border: 'none',
            background: regenerating ? '#aaa' : '#1a1a1a',
            color: 'white',
            cursor: regenerating ? 'default' : 'pointer',
            fontWeight: 600,
            fontSize: 13,
            whiteSpace: 'nowrap',
          }}
        >
          {regenerating ? 'Gerando...' : 'Gerar novo'}
        </button>
      </div>
      {error && (
        <p style={{ color: '#e53e3e', fontSize: 12, margin: 0 }}>{error}</p>
      )}
    </div>
  )
}
