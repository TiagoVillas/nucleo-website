import FichaEmpresa from '@/components/admin/patrocinadores/FichaEmpresa'

export default async function FichaEmpresaPage({ params }: { params: Promise<{ cnpj: string }> }) {
  const { cnpj } = await params
  return <FichaEmpresa cnpj={cnpj.replace(/\D/g, '').slice(0, 14)} />
}
