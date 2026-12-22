// Empresas que usam outras leis de incentivo e não a Rouanet.
// Fonte: Receita Federal, "renúncia declarada na ECF" (renuncia-irpj-csll-ecf.csv).
// Os valores são o imposto que a empresa DECLAROU ter deduzido: nunca somar nem
// comparar com os valores do MinC/Salic.

/** Leis acompanhadas: coluna do arquivo da Receita → campo nosso e nome na tela. */
export const ECF_LEIS = [
  { coluna: 'fundos_direitos_crianca_adolescente', campo: 'crianca', nome: 'Criança e adolescente' },
  { coluna: 'fundos_idoso', campo: 'idoso', nome: 'Idoso' },
  { coluna: 'incentivo_desporto', campo: 'esporte', nome: 'Esporte' },
  { coluna: 'atividade_audiov_deducao_ir', campo: 'audiovisual', nome: 'Audiovisual' },
  { coluna: 'pronon_deducao_ir', campo: 'pronon', nome: 'Pronon (oncologia)' },
  { coluna: 'pronas_pcd_deducao_ir', campo: 'pronas', nome: 'Pronas/PCD' },
] as const

export type EcfCampo = (typeof ECF_LEIS)[number]['campo']
export type EcfEmpresa = { cnpj: string; nome: string; cnae: string | null } & Record<EcfCampo, number>

/** "1.234.567,80" → 1234567.8. Vazio, inválido ou negativo vira 0. */
export function valorEcf(texto: string | undefined): number {
  if (!texto) return 0
  const n = Number(texto.replace(/\./g, '').replace(',', '.'))
  return Number.isFinite(n) && n > 0 ? n : 0
}

type Grupo = { cnpj: string; nome: string; cnae: string | null; deScp: boolean; pronac: number; centavos: Record<EcfCampo, number> }

/**
 * Junta as declarações do ano por raiz de CNPJ e devolve quem deduziu por alguma
 * das leis acompanhadas, não deduziu pela Rouanet e não está na base de
 * patrocinadores (`raizesNaBase`). Ordenado do maior total para o menor.
 */
export function agregarEcf(linhas: Iterable<Record<string, string>>, raizesNaBase: Set<string>, ano: number): EcfEmpresa[] {
  const grupos = new Map<string, Grupo>()
  for (const l of linhas) {
    if ((l.dt_fin ?? '').slice(-4) !== String(ano)) continue
    const cnpj = (l.cnpj ?? '').replace(/\D/g, '')
    if (cnpj.length !== 14) continue
    const raiz = cnpj.slice(0, 8)
    const deScp = !!l.cod_scp && l.cod_scp !== '0'
    let g = grupos.get(raiz)
    if (!g) {
      g = { cnpj, nome: '', cnae: null, deScp: true, pronac: 0, centavos: { crianca: 0, idoso: 0, esporte: 0, audiovisual: 0, pronon: 0, pronas: 0 } }
      grupos.set(raiz, g)
    }
    // o cadastro vem da declaração da própria empresa, não da de uma SCP
    if (!g.nome || (g.deScp && !deScp)) {
      const cnae = (l.cnae ?? '').replace(/\D/g, '')
      g.cnpj = cnpj
      g.nome = (l.razao_social ?? '').trim()
      g.cnae = cnae ? cnae.padStart(7, '0') : null
      g.deScp = deScp
    }
    g.pronac += valorEcf(l.pronac_deducao_ir)
    for (const lei of ECF_LEIS) g.centavos[lei.campo] += Math.round(valorEcf(l[lei.coluna]) * 100)
  }

  const total = (g: Grupo) => ECF_LEIS.reduce((s, lei) => s + g.centavos[lei.campo], 0)
  return [...grupos.entries()]
    .filter(([raiz, g]) => g.pronac === 0 && total(g) > 0 && !raizesNaBase.has(raiz))
    .sort(([, a], [, b]) => total(b) - total(a) || a.cnpj.localeCompare(b.cnpj))
    .map(([, g]) => ({
      cnpj: g.cnpj, nome: g.nome, cnae: g.cnae,
      crianca: g.centavos.crianca / 100, idoso: g.centavos.idoso / 100, esporte: g.centavos.esporte / 100,
      audiovisual: g.centavos.audiovisual / 100, pronon: g.centavos.pronon / 100, pronas: g.centavos.pronas / 100,
    }))
}
