// Cliente da API pública do Salic (MinC), usado no navegador (ficha) e no
// script de pré-carga. Sem autenticação, CORS liberado, licença CC-BY.
// A chamada de aportes é lenta (20–47 s por página): nada deve depender dela
// para abrir uma tela.
//
// Privacidade: do projeto guardamos só os campos de SalicProjeto. Textos como
// `ficha_tecnica` trazem nomes de pessoas e ficam de fora, assim como o CPF de
// proponente pessoa física.

export const SALIC_API = 'https://api.salic.cultura.gov.br/api/v1'
export const SALIC_DESDE_ANO = 2019
const PAGINA = 100

export type SalicDoacao = { pronac: string; valor: number; data_recibo: string; nome_projeto: string | null }

export type SalicProjeto = {
  pronac: string
  nome: string | null
  proponente: string | null
  proponente_cnpj: string | null
  uf: string | null
  municipio: string | null
  segmento_cultural: string | null
  enquadramento: string | null
  mecanismo: string | null
  situacao: string | null
  resumo: string | null
  valor_captado: number | null
  valor_aprovado: number | null
  data_inicio: string | null
  data_termino: string | null
  locais: { municipio: string; uf: string }[]
}

type Buscar = (url: string) => Promise<unknown>
type Obj = Record<string, unknown>

const obj = (v: unknown): Obj => (v && typeof v === 'object' ? (v as Obj) : {})
const texto = (v: unknown, max = 4000): string | null => {
  if (typeof v !== 'string' && typeof v !== 'number') return null
  const t = String(v).trim().slice(0, max)
  return t ? t : null
}
/** Valor monetário não negativo e plausível; o que foge disso vira nulo. */
const valorPositivo = (v: unknown): number | null => {
  const n = numero(v)
  return n !== null && n >= 0 && n <= 1e12 ? n : null
}
const sigla = (v: unknown): string | null => {
  const t = texto(v)
  return t && /^[A-Za-z]{2}$/.test(t) ? t.toUpperCase() : null
}
/** O Salic responde 404 com este código quando não há (mais) registros: é o fim da lista, não um erro. */
const SEM_REGISTROS = 11
const semRegistros = (json: unknown) => obj(json).message_code === SEM_REGISTROS
const numero = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null
}
const data = (v: unknown): string | null => {
  const t = texto(v)
  return t && /^\d{4}-\d{2}-\d{2}/.test(t) ? t.slice(0, 10) : null
}

/** Busca padrão: JSON, limite de 90 s, uma segunda tentativa se falhar. */
const buscarPadrao: Buscar = async (url) => {
  let ultimo: unknown
  for (let tentativa = 0; tentativa < 2; tentativa++) {
    try {
      const r = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(90_000) })
      if (!r.ok && r.status !== 404) throw new Error(`Salic respondeu ${r.status}`)
      return await r.json() // o 404 "sem registros" vem com corpo JSON; quem lê decide se é fim de lista
    } catch (e) {
      ultimo = e
    }
  }
  throw ultimo
}

export function lerDoacoes(json: unknown): { itens: SalicDoacao[]; count: number } {
  const bruto = obj(obj(json)._embedded).doacoes
  // Resposta que não é uma lista nem o "sem registros" é erro: tratá-la como
  // lista vazia faria um histórico cortado (ou apagado) parecer completo.
  if (!Array.isArray(bruto) && !semRegistros(json)) throw new Error('Resposta inesperada do Salic')
  const lista = Array.isArray(bruto) ? bruto : []
  const itens: SalicDoacao[] = []
  for (const linha of lista) {
    const l = obj(linha)
    const pronac = texto(l.PRONAC)
    const valor = numero(l.valor)
    const data_recibo = data(l.data_recibo)
    if (!pronac || !/^\d{5,8}$/.test(pronac) || valor === null || valor <= 0 || valor > 1e12 || !data_recibo) continue
    itens.push({ pronac, valor, data_recibo, nome_projeto: texto(l.nome_projeto, 600) })
  }
  return { itens, count: lista.length }
}

export function lerProjeto(json: unknown): SalicProjeto | null {
  const lista = obj(obj(json)._embedded).projetos
  const p = obj(Array.isArray(lista) ? lista[0] : null)
  const pronac = texto(p.PRONAC)
  if (!pronac || !/^\d{5,8}$/.test(pronac)) return null

  const documento = (texto(p.cgccpf) ?? '').replace(/\D/g, '')
  const locais: SalicProjeto['locais'] = []
  const vistos = new Set<string>()
  for (const item of Array.isArray(p.local_realizacao) ? p.local_realizacao : []) {
    const l = obj(item)
    const municipio = texto(l.municipio, 120)
    const uf = sigla(l.sigla_uf) ?? sigla(l.uf)
    if (!municipio || !uf || locais.length >= 300 || vistos.has(`${municipio}|${uf}`)) continue
    vistos.add(`${municipio}|${uf}`)
    locais.push({ municipio, uf })
  }

  return {
    pronac,
    nome: texto(p.nome, 600),
    proponente: texto(p.proponente, 300),
    proponente_cnpj: documento.length === 14 ? documento : null, // 11 dígitos = CPF: não guardar
    uf: sigla(p.UF),
    municipio: texto(p.municipio, 120),
    segmento_cultural: texto(p.segmento, 200),
    enquadramento: texto(p.enquadradmento, 60) ?? texto(p.enquadramento, 60), // a API escreve "enquadradmento"
    mecanismo: texto(p.mecanisnmo, 60) ?? texto(p.mecanismo, 60), // idem "mecanisnmo"
    situacao: texto(p.situacao, 300),
    resumo: texto(p.resumo, 2000), // o resumo é público; cortado para a ficha não pesar
    valor_captado: valorPositivo(p.valor_captado),
    valor_aprovado: valorPositivo(p.valor_aprovado),
    data_inicio: data(p.data_inicio),
    data_termino: data(p.data_termino),
    locais,
  }
}

/**
 * Todos os aportes do CNPJ de `desdeAno` em diante, em ordem crescente de data.
 *
 * A API não filtra por data, devolve em ordem crescente e informa um `total`
 * errado: pagina-se até vir uma página incompleta. Para doadores com muito
 * histórico antigo, em vez de ler tudo desde o início, galopa (100, 300, 700…)
 * e faz busca binária até achar a primeira página com aporte recente.
 */
export async function buscarDoacoes(
  cnpj: string,
  opts: { buscar?: Buscar; desdeAno?: number; aoPaginar?: (lidas: number) => void; maxPaginas?: number } = {}
): Promise<SalicDoacao[]> {
  if (!/^\d{14}$/.test(cnpj)) throw new Error('CNPJ deve ter 14 dígitos')
  const buscar = opts.buscar ?? buscarPadrao
  const corte = `${opts.desdeAno ?? SALIC_DESDE_ANO}-01-01`

  const cache = new Map<number, { itens: SalicDoacao[]; count: number }>()
  const pagina = async (offset: number) => {
    let p = cache.get(offset)
    if (!p) {
      if (opts.maxPaginas && cache.size >= opts.maxPaginas) throw new Error(`Mais de ${opts.maxPaginas} páginas de aportes`)
      p = lerDoacoes(await buscar(`${SALIC_API}/incentivadores/${cnpj}/doacoes?limit=${PAGINA}&offset=${offset}`))
      cache.set(offset, p)
      opts.aoPaginar?.(cache.size)
    }
    return p
  }
  // página cheia e inteira anterior ao corte: o começo está mais à frente
  const todaAntiga = (p: { itens: SalicDoacao[]; count: number }) =>
    p.count === PAGINA && p.itens.length > 0 && p.itens.every((d) => d.data_recibo < corte)

  let inicio = 0
  if (todaAntiga(await pagina(0))) {
    let antiga = 0 // última página conhecida como toda antiga
    let passo = PAGINA
    let limite = -1 // primeira página conhecida que NÃO é toda antiga
    while (limite < 0) {
      const alvo = antiga + passo
      if (todaAntiga(await pagina(alvo))) { antiga = alvo; passo *= 2 } else limite = alvo
    }
    while (limite - antiga > PAGINA) {
      const meio = Math.floor((antiga + limite) / (2 * PAGINA)) * PAGINA
      if (todaAntiga(await pagina(meio))) antiga = meio
      else limite = meio
    }
    inicio = limite
  }

  const resultado: SalicDoacao[] = []
  for (let offset = inicio; ; offset += PAGINA) {
    const p = await pagina(offset)
    for (const d of p.itens) if (d.data_recibo >= corte) resultado.push(d)
    if (p.count < PAGINA) break
  }
  return resultado
}

export async function buscarProjeto(pronac: string, opts: { buscar?: Buscar } = {}): Promise<SalicProjeto | null> {
  if (!/^\d{5,8}$/.test(pronac)) return null
  const json = await (opts.buscar ?? buscarPadrao)(`${SALIC_API}/projetos?PRONAC=${pronac}`)
  if (!Array.isArray(obj(obj(json)._embedded).projetos) && !semRegistros(json)) throw new Error('Resposta inesperada do Salic')
  return lerProjeto(json)
}
