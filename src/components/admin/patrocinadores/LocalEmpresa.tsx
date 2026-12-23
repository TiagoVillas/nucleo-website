import { localDaEmpresa } from '@/utils/rouanet-format'

type Props = {
  empresa: { cidade: string | null; uf: string | null; matriz_cidade?: string | null; matriz_uf?: string | null }
  /** `linha`: tudo na mesma linha; `bloco`: a matriz vai numa segunda linha menor. */
  formato?: 'linha' | 'bloco'
  vazio?: string
}

/** Cidade do CNPJ que aportou e, quando ele é filial, a cidade da matriz. */
export default function LocalEmpresa({ empresa, formato = 'linha', vazio = 'sem local' }: Props) {
  const { local, matriz } = localDaEmpresa(empresa)
  const texto = local === 'sem local' ? vazio : local
  if (!matriz) return <>{texto}</>
  if (formato === 'linha') return <>{texto} (filial) · matriz em {matriz}</>
  return (
    <>
      {texto}
      <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>filial · matriz em {matriz}</div>
    </>
  )
}
