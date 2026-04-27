'use client'

import { useState } from 'react'
import { updateClientSlug } from '@/app/actions/client-slugs'

type Props = {
  clientId: string
  initialSlug: string
  onSlugChanged?: (newSlug: string) => void
}

export default function AccessSlugSection({
  clientId,
  initialSlug,
  onSlugChanged,
}: Props) {
  const [slug, setSlug] = useState(initialSlug)
  const [draft, setDraft] = useState(initialSlug)
  const [saving, setSaving] = useState(false)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const baseUrl = typeof window !== 'undefined' ? window.location.origin : ''
  const link = `${baseUrl}/acompanhamento/${slug}`
  const dirty = draft.trim() !== slug

  async function handleSave() {
    setSaving(true)
    setError('')
    setSuccess('')
    const result = await updateClientSlug(clientId, draft)
    if ('error' in result) {
      setError(result.error)
    } else {
      setSlug(result.slug)
      setDraft(result.slug)
      setSuccess('Slug salvo!')
      onSlugChanged?.(result.slug)
      setTimeout(() => setSuccess(''), 2000)
    }
    setSaving(false)
  }

  async function handleCopy() {
    setError('')
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('Não foi possível copiar.')
    }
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
        Defina um identificador memorável (ex: <code>petrobras</code>). Apenas letras minúsculas, números e hífens.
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
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="petrobras"
          style={{
            flex: '1 1 240px',
            padding: '8px 12px',
            border: '1px solid #ddd',
            borderRadius: 6,
            fontSize: 13,
            background: 'white',
            color: '#1a1a1a',
            fontFamily: 'monospace',
            minWidth: 0,
          }}
        />
        <button
          type="button"
          onClick={handleSave}
          disabled={saving || !dirty}
          style={{
            padding: '8px 14px',
            borderRadius: 6,
            border: 'none',
            background: saving || !dirty ? '#aaa' : '#1a1a1a',
            color: 'white',
            cursor: saving || !dirty ? 'default' : 'pointer',
            fontWeight: 600,
            fontSize: 13,
            whiteSpace: 'nowrap',
          }}
        >
          {saving ? 'Salvando...' : 'Salvar'}
        </button>
      </div>

      {dirty && (
        <p
          style={{
            fontSize: 11,
            color: '#854d0e',
            background: '#fef9c3',
            border: '1px solid #fde047',
            borderRadius: 6,
            padding: '6px 10px',
            margin: 0,
          }}
        >
          Atenção: alterar o slug invalida links já compartilhados.
        </p>
      )}

      <div
        style={{
          display: 'flex',
          gap: 8,
          alignItems: 'center',
          flexWrap: 'wrap',
          padding: '8px 12px',
          background: '#f8f9fa',
          borderRadius: 6,
          border: '1px solid #eee',
        }}
      >
        <span
          style={{
            fontSize: 12,
            color: '#1a1a1a',
            fontFamily: 'monospace',
            wordBreak: 'break-all',
            flex: 1,
          }}
        >
          {link}
        </span>
        {slug.length >= 2 && (
          <button
            type="button"
            onClick={() => window.open(link, '_blank', 'noopener,noreferrer')}
            style={{
              padding: '4px 10px',
              borderRadius: 4,
              border: '1px solid #e0e0e0',
              background: 'white',
              color: '#1a1a1a',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: 12,
              whiteSpace: 'nowrap',
            }}
          >
            ↗ Abrir
          </button>
        )}
        <button
          type="button"
          onClick={handleCopy}
          style={{
            padding: '4px 10px',
            borderRadius: 4,
            border: '1px solid #e0e0e0',
            background: copied ? '#dcfce7' : 'white',
            color: copied ? '#166534' : '#1a1a1a',
            cursor: 'pointer',
            fontWeight: 600,
            fontSize: 12,
            whiteSpace: 'nowrap',
          }}
        >
          {copied ? '✓ Copiado' : 'Copiar'}
        </button>
      </div>

      {error && (
        <p style={{ color: '#e53e3e', fontSize: 12, margin: 0 }}>{error}</p>
      )}
      {success && (
        <p style={{ color: '#166534', fontSize: 12, margin: 0 }}>{success}</p>
      )}
    </div>
  )
}
