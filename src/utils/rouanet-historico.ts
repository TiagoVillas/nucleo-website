import { SALIC_DESDE_ANO, type SalicDoacao, type SalicProjeto } from '@/lib/salic'

// O histórico de uma empresa chega à server action vindo do NAVEGADOR do admin
// (é ele quem espera os 20–47 s do Salic). Por isso é validado como qualquer
// entrada externa e recusado por inteiro se um item estiver fora do esperado.

export const MAX_DOACOES = 20_000
export const MAX_PROJETOS = 2_000

type Resultado =
  | { ok: true; doacoes: SalicDoacao[]; projetos: SalicProjeto[] }
  | { ok: false; erro: string }

type Obj = Record<string, unknown>
class Invalido extends Error {}
const falha = (msg: string): never => { throw new Invalido(msg) }

const objeto = (v: unknown, onde: string): Obj =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : falha(`${onde}: item inválido`)

function textoOpcional(v: unknown, max: number, onde: string): string | null {
  if (v === null || v === undefined) return null
  if (typeof v !== 'string') return falha(`${onde}: texto inválido`)
  const t = v.trim()
  if (t.length > max) return falha(`${onde}: texto longo demais`)
  return t || null
}

function dataValida(v: unknown, onde: string): string {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return falha(`${onde}: data inválida`)
  const dt = new Date(`${v}T00:00:00Z`)
  if (Number.isNaN(dt.getTime()) || dt.toISOString().slice(0, 10) !== v) return falha(`${onde}: data inválida`)
  return v
}

const dataOpcional = (v: unknown, onde: string) => (v === null || v === undefined ? null : dataValida(v, onde))

function valorOpcional(v: unknown, onde: string): number | null {
  if (v === null || v === undefined) return null
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 1e12) return falha(`${onde}: valor inválido`)
  return Math.round(v * 100) / 100
}

function pronacValido(v: unknown, onde: string): string {
  return typeof v === 'string' && /^\d{5,8}$/.test(v) ? v : falha(`${onde}: PRONAC inválido`)
}

export function validarHistorico(cnpj: string, doacoes: unknown, projetos: unknown, hoje: Date = new Date()): Resultado {
  try {
    if (typeof cnpj !== 'string' || !/^\d{14}$/.test(cnpj)) falha('CNPJ inválido')
    if (!Array.isArray(doacoes) || !Array.isArray(projetos)) return falha('Formato inválido')
    if (doacoes.length > MAX_DOACOES) falha('Aportes demais para uma empresa só')
    if (projetos.length > MAX_PROJETOS) falha('Projetos demais para uma empresa só')

    const minimo = `${SALIC_DESDE_ANO}-01-01`
    const maximo = `${hoje.getUTCFullYear() + 1}-12-31`

    const ds: SalicDoacao[] = doacoes.map((item, i) => {
      const onde = `aporte ${i + 1}`
      const o = objeto(item, onde)
      const valor = o.valor
      if (typeof valor !== 'number' || !Number.isFinite(valor) || valor <= 0 || valor > 1e12) falha(`${onde}: valor inválido`)
      const data_recibo = dataValida(o.data_recibo, onde)
      if (data_recibo < minimo || data_recibo > maximo) falha(`${onde}: data fora do período`)
      return {
        pronac: pronacValido(o.pronac, onde),
        valor: Math.round((valor as number) * 100) / 100,
        data_recibo,
        nome_projeto: textoOpcional(o.nome_projeto, 600, onde),
      }
    })

    const ps: SalicProjeto[] = projetos.map((item, i) => {
      const onde = `projeto ${i + 1}`
      const o = objeto(item, onde)
      const doc = textoOpcional(o.proponente_cnpj, 14, onde)
      if (doc !== null && !/^\d{14}$/.test(doc)) falha(`${onde}: CNPJ do proponente inválido`)
      const locaisBrutos = o.locais ?? []
      if (!Array.isArray(locaisBrutos) || locaisBrutos.length > 500) return falha(`${onde}: locais inválidos`)
      const locais = locaisBrutos.map((l) => {
        const lo = objeto(l, onde)
        const municipio = textoOpcional(lo.municipio, 120, onde)
        const uf = textoOpcional(lo.uf, 2, onde)
        if (!municipio || !uf) return falha(`${onde}: local inválido`)
        return { municipio, uf }
      })
      return {
        pronac: pronacValido(o.pronac, onde),
        nome: textoOpcional(o.nome, 600, onde),
        proponente: textoOpcional(o.proponente, 300, onde),
        proponente_cnpj: doc,
        uf: textoOpcional(o.uf, 2, onde),
        municipio: textoOpcional(o.municipio, 120, onde),
        segmento_cultural: textoOpcional(o.segmento_cultural, 200, onde),
        enquadramento: textoOpcional(o.enquadramento, 60, onde),
        mecanismo: textoOpcional(o.mecanismo, 60, onde),
        situacao: textoOpcional(o.situacao, 300, onde),
        resumo: textoOpcional(o.resumo, 4000, onde),
        valor_captado: valorOpcional(o.valor_captado, onde),
        valor_aprovado: valorOpcional(o.valor_aprovado, onde),
        data_inicio: dataOpcional(o.data_inicio, onde),
        data_termino: dataOpcional(o.data_termino, onde),
        locais,
      }
    })

    return { ok: true, doacoes: ds, projetos: ps }
  } catch (e) {
    if (e instanceof Invalido) return { ok: false, erro: e.message }
    throw e
  }
}

/** Totais por ano (do primeiro ao último ano com aporte, sem buracos) e por mês (jan=0). */
export function resumoHistorico(doacoes: { valor: number; data_recibo: string }[]): {
  porAno: { ano: number; total: number }[]
  porMes: number[]
} {
  const anos = new Map<number, number>() // em centavos, para não acumular erro de ponto flutuante
  const meses = Array<number>(12).fill(0)
  for (const d of doacoes) {
    const ano = Number(d.data_recibo.slice(0, 4))
    const mes = Number(d.data_recibo.slice(5, 7)) - 1
    const centavos = Math.round(d.valor * 100)
    anos.set(ano, (anos.get(ano) ?? 0) + centavos)
    meses[mes] += centavos
  }
  const porAno: { ano: number; total: number }[] = []
  if (anos.size) {
    const todos = [...anos.keys()]
    for (let a = Math.min(...todos); a <= Math.max(...todos); a++) porAno.push({ ano: a, total: (anos.get(a) ?? 0) / 100 })
  }
  return { porAno, porMes: meses.map((c) => c / 100) }
}

type AporteMin = { pronac: string; valor: number; data_recibo: string; nome_projeto: string | null }
type ProjetoMin = Pick<SalicProjeto, 'pronac' | 'nome' | 'proponente'>

export type ProjetoPatrocinado<P extends ProjetoMin> = {
  pronac: string
  nome: string
  total: number
  aportes: number
  primeiro: string
  ultimo: string
  projeto: P | null
}

/** Um item por projeto que a empresa patrocinou, do aporte mais recente para o mais antigo. */
export function projetosPatrocinados<P extends ProjetoMin>(doacoes: AporteMin[], projetos: P[]): ProjetoPatrocinado<P>[] {
  const detalhe = new Map(projetos.map((p) => [p.pronac, p]))
  const grupos = new Map<string, { centavos: number; aportes: number; primeiro: string; ultimo: string; nome: string | null }>()
  for (const d of doacoes) {
    const g = grupos.get(d.pronac) ?? { centavos: 0, aportes: 0, primeiro: d.data_recibo, ultimo: d.data_recibo, nome: d.nome_projeto }
    g.centavos += Math.round(d.valor * 100)
    g.aportes += 1
    if (d.data_recibo < g.primeiro) g.primeiro = d.data_recibo
    if (d.data_recibo > g.ultimo) g.ultimo = d.data_recibo
    g.nome ??= d.nome_projeto
    grupos.set(d.pronac, g)
  }
  return [...grupos.entries()]
    .map(([pronac, g]) => {
      const projeto = detalhe.get(pronac) ?? null
      return { pronac, nome: projeto?.nome ?? g.nome ?? `PRONAC ${pronac}`, total: g.centavos / 100, aportes: g.aportes, primeiro: g.primeiro, ultimo: g.ultimo, projeto }
    })
    .sort((a, b) => (a.ultimo < b.ultimo ? 1 : a.ultimo > b.ultimo ? -1 : b.total - a.total))
}

/** Produtores (proponentes) que mais receberam da empresa, por valor. */
export function produtoresQueMaisRecebem(doacoes: AporteMin[], projetos: ProjetoMin[]): { proponente: string; total: number; projetos: number }[] {
  const soma = new Map<string, { centavos: number; pronacs: Set<string> }>()
  for (const item of projetosPatrocinados(doacoes, projetos)) {
    const nome = item.projeto?.proponente
    if (!nome) continue
    const s = soma.get(nome) ?? { centavos: 0, pronacs: new Set<string>() }
    s.centavos += Math.round(item.total * 100)
    s.pronacs.add(item.pronac)
    soma.set(nome, s)
  }
  return [...soma.entries()]
    .map(([proponente, s]) => ({ proponente, total: s.centavos / 100, projetos: s.pronacs.size }))
    .sort((a, b) => b.total - a.total)
}
