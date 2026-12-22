import { CNAE_DIVISOES } from './cnae-divisoes'

export type ClassificacaoCnae = {
  cnae: string
  macro: string
  segmento: string
  revisar: boolean
  motivo: string | null
}

// CNAEs em que a atividade registrada não mostra o negócio real do grupo.
const MOTIVOS_REVISAO: Record<string, string> = {
  '6462': 'Holding: o CNAE não mostra o negócio do grupo',
  '6463': 'Holding: o CNAE não mostra o negócio do grupo',
  '7010': 'Sede de empresa: o CNAE não mostra o negócio do grupo',
  '8211': 'Escritório administrativo: pode esconder o negócio real',
}

/**
 * Classifica um CNAE (subclasse, 7 dígitos) em macro-segmento e segmento.
 * Aceita número ou texto sem zero à esquerda: 600001 é a divisão 06, não 60.
 */
export function classificarCnae(cnae: string | number | null | undefined): ClassificacaoCnae | null {
  if (cnae === null || cnae === undefined) return null
  const digitos = String(cnae).replace(/\D/g, '')
  if (!digitos || digitos.length > 7) return null
  const codigo = digitos.padStart(7, '0')
  const divisao = CNAE_DIVISOES[codigo.slice(0, 2)]
  if (!divisao) return null
  const motivo = MOTIVOS_REVISAO[codigo.slice(0, 4)] ?? null
  return { cnae: codigo, macro: divisao.macro, segmento: divisao.segmento, revisar: motivo !== null, motivo }
}

/** "2731700" → "27.31-7-00" */
export function formatarCnae(cnae: string): string {
  const c = cnae.replace(/\D/g, '').padStart(7, '0')
  return `${c.slice(0, 2)}.${c.slice(2, 4)}-${c.slice(4, 5)}-${c.slice(5)}`
}
