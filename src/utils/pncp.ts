// Tradução do que a consulta pública do PNCP devolve para a linha que guardamos.
// Só passa adiante o que a tela usa: nada de `usuarioNome` nem de outro dado de pessoa.

/** Modalidades consultadas, na ordem: as mais prováveis primeiro, pregão eletrônico (o maior) por último. */
export const PNCP_MODALIDADES = [12, 8, 3, 10, 11, 4, 5, 7, 6] as const

export type EditalColetado = {
  pncp_id: string
  orgao_cnpj: string
  orgao_nome: string
  municipio: string
  esfera: string
  modalidade: string
  objeto: string
  valor_estimado: number | null
  abertura: string | null
  encerramento: string
  ano: number
  sequencial: number
  link_origem: string | null
}

type Solto = Record<string, unknown>
const objeto = (v: unknown): Solto => (v && typeof v === 'object' ? (v as Solto) : {})
const texto = (v: unknown): string => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '')

/** O PNCP manda data e hora de Brasília sem fuso; guardamos com o fuso explícito. */
function dataBrasilia(v: unknown): string | null {
  const t = texto(v)
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(t)) return null
  // 30 de fevereiro passa no formato, e o banco recusaria o lote inteiro por causa dele.
  const d = new Date(`${t}Z`)
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 19) !== t) return null
  return `${t}-03:00`
}

export function paraEdital(item: unknown): EditalColetado | null {
  const i = objeto(item)
  const orgao = objeto(i.orgaoEntidade)
  const unidade = objeto(i.unidadeOrgao)
  const pncp_id = texto(i.numeroControlePNCP)
  const orgao_cnpj = texto(orgao.cnpj)
  const obj = texto(i.objetoCompra)
  const encerramento = dataBrasilia(i.dataEncerramentoProposta)
  const ano = Number(i.anoCompra)
  const sequencial = Number(i.sequencialCompra)
  if (!pncp_id || !/^\d{14}$/.test(orgao_cnpj) || !obj || !encerramento) return null
  if (!Number.isInteger(ano) || !Number.isInteger(sequencial)) return null

  const valor = Number(i.valorTotalEstimado)
  const link = texto(i.linkSistemaOrigem)
  return {
    pncp_id,
    orgao_cnpj,
    orgao_nome: texto(orgao.razaoSocial),
    municipio: texto(unidade.municipioNome),
    esfera: texto(orgao.esferaId),
    modalidade: texto(i.modalidadeNome),
    objeto: obj,
    valor_estimado: Number.isFinite(valor) && valor > 0 ? valor : null,
    abertura: dataBrasilia(i.dataAberturaProposta),
    encerramento,
    ano,
    sequencial,
    link_origem: /^https:\/\/\S+$/.test(link) ? link : null,
  }
}

export function linkPncp(e: { orgao_cnpj: string; ano: number; sequencial: number }): string {
  return `https://pncp.gov.br/app/editais/${e.orgao_cnpj}/${e.ano}/${e.sequencial}`
}

/** Propostas abertas em SP. `dataFinal` distante: com data curta o PNCP corta os prazos longos. */
export function urlPropostas(modalidade: number, pagina: number, hoje: Date): string {
  const fim = new Date(Date.UTC(hoje.getUTCFullYear() + 3, hoje.getUTCMonth(), hoje.getUTCDate()))
  const p = new URLSearchParams({
    dataFinal: fim.toISOString().slice(0, 10).replaceAll('-', ''),
    uf: 'SP',
    codigoModalidadeContratacao: String(modalidade),
    tamanhoPagina: '50',
    pagina: String(pagina),
  })
  return `https://pncp.gov.br/api/consulta/v1/contratacoes/proposta?${p}`
}
