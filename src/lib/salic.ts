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
const texto = (v: unknown): string | null => {
  if (typeof v !== 'string' && typeof v !== 'number') return null
  const t = String(v).trim()
  return t ? t : null
}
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
      if (r.status === 404) return {}
      if (!r.ok) throw new Error(`Salic respondeu ${r.status}`)
      return await r.json()
    } catch (e) {
      ultimo = e
    }
  }
  throw ultimo
}

export function lerDoacoes(json: unknown): { itens: SalicDoacao[]; count: number } {
  const bruto = obj(obj(json)._embedded).doacoes
  const lista = Array.isArray(bruto) ? bruto : []
  const itens: SalicDoacao[] = []
  for (const linha of lista) {
    const l = obj(linha)
    const pronac = texto(l.PRONAC)
    const valor = numero(l.valor)
    const data_recibo = data(l.data_recibo)
    if (!pronac || valor === null || !data_recibo) continue
    itens.push({ pronac, valor, data_recibo, nome_projeto: texto(l.nome_projeto) })
  }
  return { itens, count: lista.length }
}

export function lerProjeto(json: unknown): SalicProjeto | null {
  const lista = obj(obj(json)._embedded).projetos
  const p = obj(Array.isArray(lista) ? lista[0] : null)
  const pronac = texto(p.PRONAC)
  if (!pronac) return null

  const documento = (texto(p.cgccpf) ?? '').replace(/\D/g, '')
  const locais: SalicProjeto['locais'] = []
  const vistos = new Set<string>()
  for (const item of Array.isArray(p.local_realizacao) ? p.local_realizacao : []) {
    const l = obj(item)
    const municipio = texto(l.municipio)
    const uf = texto(l.sigla_uf) ?? texto(l.uf)
    if (!municipio || !uf || vistos.has(`${municipio}|${uf}`)) continue
    vistos.add(`${municipio}|${uf}`)
    locais.push({ municipio, uf })
  }

  return {
    pronac,
    nome: texto(p.nome),
    proponente: texto(p.proponente),
    proponente_cnpj: documento.length === 14 ? documento : null, // 11 dígitos = CPF: não guardar
    uf: texto(p.UF),
    municipio: texto(p.municipio),
    segmento_cultural: texto(p.segmento),
    enquadramento: texto(p.enquadradmento) ?? texto(p.enquadramento), // a API escreve "enquadradmento"
    mecanismo: texto(p.mecanisnmo) ?? texto(p.mecanismo), // idem "mecanisnmo"
    situacao: texto(p.situacao),
    resumo: texto(p.resumo)?.slice(0, 2000) ?? null, // o resumo é público; cortado para a ficha não pesar
    valor_captado: numero(p.valor_captado),
    valor_aprovado: numero(p.valor_aprovado),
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
  opts: { buscar?: Buscar; desdeAno?: number; aoPaginar?: (lidas: number) => void } = {}
): Promise<SalicDoacao[]> {
  if (!/^\d{14}$/.test(cnpj)) throw new Error('CNPJ deve ter 14 dígitos')
  const buscar = opts.buscar ?? buscarPadrao
  const corte = `${opts.desdeAno ?? SALIC_DESDE_ANO}-01-01`

  const cache = new Map<number, { itens: SalicDoacao[]; count: number }>()
  const pagina = async (offset: number) => {
    let p = cache.get(offset)
    if (!p) {
      p = lerDoacoes(await buscar(`${SALIC_API}/incentivadores/${cnpj}/doacoes?limit=${PAGINA}&offset=${offset}`))
      cache.set(offset, p)
      opts.aoPaginar?.(cache.size)
    }
    return p
  }
  // página cheia e inteira anterior ao corte: o começo está mais à frente
  const todaAntiga = (p: { itens: SalicDoacao[]; count: number }) =>
    p.count === PAGINA && p.itens.every((d) => d.data_recibo < corte)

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
  return lerProjeto(await (opts.buscar ?? buscarPadrao)(`${SALIC_API}/projetos?PRONAC=${pronac}`))
}
