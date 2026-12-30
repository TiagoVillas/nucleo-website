// Classifica o objeto de um edital do PNCP para as duas listas do admin.
// As regras nasceram dos termos do documento "Esforço Prefeituras 2027" e foram
// ajustadas contra objetos reais (editais-amostra.json). Mexeu aqui? Rode os testes.

export type Aderencia = 'alta' | 'media'
export type Lista = 'truks' | 'ciencia'
export type Classificacao = { truks: Aderencia | null; ciencia: Aderencia | null; excluido: Lista[] }

type Regras = {
  /** Exclui sempre, mesmo com termo de aderência alta (obra, locação de estrutura…). */
  duro: RegExp
  alta: RegExp
  /** Exclui só quando não há termo de aderência alta (carnaval, show musical…). */
  leve: RegExp | null
  media: RegExp
}

const REGRAS: Record<Lista, Regras> = {
  truks: {
    duro: /anfiteatro|(reforma|restauro|requalificacao|construcao|manutencao|ampliacao|obras?|cobertura|climatizacao|poltronas|pintura)\b.{0,80}teatr|projetos? executivos?|arquitet|paine(l|is) de led|locacao|estruturas? temporaria|fornecimento integral de estrutura|centro cirurgico/,
    alta: /artes cenicas|\bteatr(o|os|al|ais)\b|espetaculos? (infant|teatra|cenic|de teatro)|contacao de historias|bonecos|companhias? (teatra|de teatro)/,
    leve: /carnaval|shows? musica|apresentac(ao|oes) musica|circens|rodeio|\bhino\b|pirotecn|esportiv/,
    media: /credenciamento de (propostas de )?artistas|apresentac(ao|oes) artistic|servicos artistic|programacao cultural|circuito cultural|formacao cultural|atividades culturais|agentes culturais|fazedores de cultura|atracoes (artistic|cultura)|espetaculo/,
  },
  ciencia: {
    duro: /sistema (de ensino|apostilado|estruturado)|apostil|acervo (documental|arquivistic|museologic|tecnico)|digitalizacao|licenciamento ambiental|estudos? ambienta|laboratorio de analises|analises clinicas|scanner|estruturas? temporaria|locacao|reforma|arquitet|engenharia|mao de obra|materia(l|is) de expediente/,
    alta: /oficinas? de ciencia|experiencias? cientific|experiment(o|os|acao)\b|laboratorio (itinerante|movel)|feira de ciencias|mostra cientific|clube de ciencias|divulgacao cientific|popularizacao da ciencia|educacao cientific|kits? (de experiment|cientific|de ciencias)|paradidatic|robotica educacional|astronomia|planetario|\bsteam\b|cultura maker|educacao ambiental/,
    leve: null,
    media: /iniciacao cientific|livros? de ciencias|kits? pedagogic|jogos educativos|literatura infant|incentivo a leitura|biblioteca escolar|mediacao de leitura|aquisicao de livros|salas? de leitura|acervo (bibliografic|literari|de livros)|materia(l|is) pedagogic|robotica|atividades educativas/,
  },
}

/** Sem acento, em minúsculas e com espaços colapsados: é assim que as regras leem o texto. */
export function normalizar(texto: string): string {
  return (texto ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
}

function aderencia(t: string, r: Regras): { valor: Aderencia | null; excluido: boolean } {
  const alta = r.alta.test(t)
  const media = r.media.test(t)
  if (!alta && !media) return { valor: null, excluido: false }
  if (r.duro.test(t)) return { valor: null, excluido: true }
  if (alta) return { valor: 'alta', excluido: false }
  if (r.leve?.test(t)) return { valor: null, excluido: true }
  return { valor: 'media', excluido: false }
}

export function classificarEdital(objeto: string): Classificacao {
  const t = normalizar(objeto)
  const truks = aderencia(t, REGRAS.truks)
  const ciencia = aderencia(t, REGRAS.ciencia)
  const excluido: Lista[] = []
  if (truks.excluido) excluido.push('truks')
  if (ciencia.excluido) excluido.push('ciencia')
  return { truks: truks.valor, ciencia: ciencia.valor, excluido }
}
