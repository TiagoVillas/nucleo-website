import Link from 'next/link'
import { formatarCnpj } from '@/utils/rouanet-format'

export default async function FichaEmpresaPage({ params }: { params: Promise<{ cnpj: string }> }) {
  const { cnpj } = await params
  const digitos = cnpj.replace(/\D/g, '').slice(0, 14)

  return (
    <div>
      <Link href="/admin/patrocinadores" style={{ fontSize: 14, color: '#555', textDecoration: 'none' }}>
        ← Voltar para a lista
      </Link>
      <h1 style={{ fontSize: 22, fontWeight: 700, color: '#1a1a1a', margin: '16px 0 8px' }}>
        Ficha da empresa
      </h1>
      <p style={{ fontSize: 14, color: '#555' }}>CNPJ {formatarCnpj(digitos)}</p>
      <div style={{ marginTop: 16, background: 'white', border: '1px solid #e0e0e0', borderRadius: 8, padding: 24, color: '#555', fontSize: 14 }}>
        Em construção: aqui entram o histórico de aportes, os projetos patrocinados, o andamento e as anotações.
      </div>
    </div>
  )
}
