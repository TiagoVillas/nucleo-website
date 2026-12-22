// Panorama da base de 2025: agregações para os gráficos. Sempre sobre
// `apoio_2025` (o valor da planilha), o único número que existe para todas.

export type FaixaApoio = { rotulo: string; min: number | null; max: number | null }

/** Faixas de apoio em 2025: `min` exclusivo, `max` inclusivo (a primeira começa em zero). */
export const FAIXAS_APOIO: FaixaApoio[] = [
  { rotulo: 'até R$ 10 mil', min: null, max: 10_000 },
  { rotulo: 'R$ 10 mil a 50 mil', min: 10_000, max: 50_000 },
  { rotulo: 'R$ 50 mil a 100 mil', min: 50_000, max: 100_000 },
  { rotulo: 'R$ 100 mil a 500 mil', min: 100_000, max: 500_000 },
  { rotulo: 'R$ 500 mil a 1 mi', min: 500_000, max: 1_000_000 },
  { rotulo: 'acima de R$ 1 mi', min: 1_000_000, max: null },
]

export const faixaDoValor = (valor: number): FaixaApoio =>
  FAIXAS_APOIO.find((f) => f.max === null || valor <= f.max) ?? FAIXAS_APOIO[FAIXAS_APOIO.length - 1]

export type Barra = { chave: string; empresas: number; valor: number }
export type Panorama = {
  empresas: number
  valor: number
  porMacro: Barra[]
  porSegmento: (Barra & { macro: string })[]
  porUf: Barra[]
  porFaixa: (Barra & { faixa: FaixaApoio })[]
}

export const SEM_SEGMENTO = 'Sem segmento'
export const SEM_UF = 'Sem UF'

type Linha = { macro_efetivo: string | null; segmento_efetivo: string | null; uf: string | null; apoio_2025: number | string }

export function agregarPanorama(linhas: Linha[]): Panorama {
  // somas em centavos para não acumular erro de ponto flutuante
  const somar = (mapa: Map<string, { empresas: number; centavos: number }>, chave: string, centavos: number) => {
    const g = mapa.get(chave) ?? { empresas: 0, centavos: 0 }
    g.empresas += 1
    g.centavos += centavos
    mapa.set(chave, g)
  }
  const macros = new Map<string, { empresas: number; centavos: number }>()
  const segmentos = new Map<string, { empresas: number; centavos: number }>()
  const ufs = new Map<string, { empresas: number; centavos: number }>()
  const faixas = new Map<string, { empresas: number; centavos: number }>()
  let total = 0

  for (const l of linhas) {
    const valor = Number(l.apoio_2025)
    const centavos = Math.round(valor * 100)
    const macro = l.macro_efetivo ?? SEM_SEGMENTO
    total += centavos
    somar(macros, macro, centavos)
    somar(segmentos, `${macro}\u0000${l.segmento_efetivo ?? SEM_SEGMENTO}`, centavos)
    somar(ufs, l.uf ?? SEM_UF, centavos)
    somar(faixas, faixaDoValor(valor).rotulo, centavos)
  }

  const barras = (mapa: Map<string, { empresas: number; centavos: number }>): Barra[] =>
    [...mapa.entries()]
      .map(([chave, g]) => ({ chave, empresas: g.empresas, valor: g.centavos / 100 }))
      .sort((a, b) => b.valor - a.valor || a.chave.localeCompare(b.chave))

  return {
    empresas: linhas.length,
    valor: total / 100,
    porMacro: barras(macros),
    porSegmento: barras(segmentos).map((b) => {
      const [macro, chave] = b.chave.split('\u0000')
      return { chave, macro, empresas: b.empresas, valor: b.valor }
    }),
    porUf: barras(ufs),
    porFaixa: FAIXAS_APOIO.map((faixa) => {
      const g = faixas.get(faixa.rotulo)
      return { chave: faixa.rotulo, faixa, empresas: g?.empresas ?? 0, valor: (g?.centavos ?? 0) / 100 }
    }),
  }
}
