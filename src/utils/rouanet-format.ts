/** Maiúsculas, sem acento, espaços colapsados. Usado na coluna `nome_busca` e no termo digitado. */
export function normalizarBusca(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim()
}

export type BuscaInterpretada =
  | { tipo: 'cnpj'; digitos: string }
  | { tipo: 'nome'; termo: string }

/**
 * Decide se o que foi digitado é um CNPJ (inteiro, parcial, com ou sem
 * pontuação) ou um nome. É CNPJ quando, tirando `.`, `/`, `-` e espaços,
 * sobram só dígitos e são 3 ou mais.
 */
export function interpretarBusca(q: string): BuscaInterpretada | null {
  const limpo = q.trim()
  if (!limpo) return null
  const semPontuacao = limpo.replace(/[.\/\-\s]/g, '')
  if (/^\d{3,}$/.test(semPontuacao)) return { tipo: 'cnpj', digitos: semPontuacao }
  return { tipo: 'nome', termo: normalizarBusca(limpo) }
}

/** Escapa os curingas do LIKE para que `%` e `_` digitados sejam texto. */
export function escaparLike(texto: string): string {
  return texto.replace(/[\\%_]/g, (c) => `\\${c}`)
}

/**
 * "100.000,00", "R$ 1.000", "1500,5", "250000" → número. Vazio, inválido ou negativo → null.
 * Ponto sem vírgula só é separador de milhar quando separa grupos de 3 dígitos
 * ("1.000", "1.000.000"); senão é decimal ("1000.50").
 */
export function parseValorBR(texto: string): number | null {
  const limpo = texto.replace(/R\$/gi, '').replace(/\s/g, '')
  let normalizado: string
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(limpo)) normalizado = limpo.replace(/\./g, '').replace(',', '.')
  else if (/^\d+(,\d+)?$/.test(limpo)) normalizado = limpo.replace(',', '.')
  else if (/^\d+\.\d+$/.test(limpo)) normalizado = limpo
  else return null
  const valor = Number(normalizado)
  return Number.isFinite(valor) ? valor : null
}

/** "78958717000138" → "78.958.717/0001-38" */
export function formatarCnpj(cnpj: string): string {
  const c = cnpj.replace(/\D/g, '')
  if (c.length !== 14) return cnpj
  return `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}`
}

/** 318500 → "R$ 318.500" (sem centavos) */
export function formatarReais(valor: number): string {
  return 'R$ ' + Math.round(valor).toLocaleString('pt-BR')
}

/** CNPJ completo de um estabelecimento: raiz de 8 dígitos + ordem (1 = 0001) + dígitos verificadores. */
export function cnpjDoEstabelecimento(raiz: string, ordem: number): string {
  const base = `${raiz}${String(ordem).padStart(4, '0')}`
  const digito = (numeros: string) => {
    const pesos = numeros.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
    const resto = [...numeros].reduce((s, n, i) => s + Number(n) * pesos[i], 0) % 11
    return resto < 2 ? 0 : 11 - resto
  }
  const d1 = digito(base)
  return `${base}${d1}${digito(`${base}${d1}`)}`
}

type ComLocal = { cidade: string | null; uf: string | null; matriz_cidade?: string | null; matriz_uf?: string | null }

/** Onde fica o CNPJ que aportou e, quando ele é filial, onde fica a matriz. */
export function localDaEmpresa(e: ComLocal): { local: string; matriz: string | null } {
  const junta = (cidade?: string | null, uf?: string | null) => [cidade, uf].filter(Boolean).join(' – ')
  return { local: junta(e.cidade, e.uf) || 'sem local', matriz: junta(e.matriz_cidade, e.matriz_uf) || null }
}

/** Cidade e UF da sede (matriz) para a planilha exportada; vazio quando a matriz da filial não é conhecida. */
export function sedeDaEmpresa(e: ComLocal & { matriz_filial: string | null }): { cidade: string; uf: string } {
  if (e.matriz_cidade) return { cidade: e.matriz_cidade, uf: e.matriz_uf ?? '' }
  return e.matriz_filial === 'Matriz' ? { cidade: e.cidade ?? '', uf: e.uf ?? '' } : { cidade: '', uf: '' }
}

/** Tira CPF (11 dígitos, com ou sem pontuação) de um nome vindo da planilha: CPF nunca é guardado. */
export function semCpf(nome: string): string {
  return nome.replace(/\d{3}\.\d{3}\.\d{3}-\d{2}|(?<!\d)\d{11}(?!\d)/g, '').replace(/\s{2,}/g, ' ').trim()
}
