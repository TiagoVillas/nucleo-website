import { getRouanetPronacsDesconhecidos, saveRouanetHistory, saveRouanetProjects } from '@/app/actions/rouanet'
import { buscarDoacoes, buscarProjeto, type SalicProjeto } from '@/lib/salic'

// Busca o histórico no Salic A PARTIR DO NAVEGADOR (a API é pública e libera
// CORS) e entrega às server actions, que validam e gravam. Fica no navegador
// porque uma página de aportes leva 20–47 s, mais que o tempo de uma função.

/**
 * Empresas com mais páginas de aportes que isto entram pelo script: o envio
 * passaria do limite de 1 MB de uma server action, e a espera, de meia hora.
 */
const MAX_PAGINAS = 40

/** Erro cuja mensagem pode ser mostrada ao usuário como está. */
export class ErroExplicado extends Error {}
const GRANDE_DEMAIS = 'Esta empresa tem aportes demais para carregar por aqui. Peça ao Tiago para rodar a carga dela pelo script.'
const LOTE_PROJETOS = 40

export type Progresso = (mensagem: string) => void

export async function carregarHistoricoPeloNavegador(cnpj: string, progresso: Progresso): Promise<{ aportes: number }> {
  progresso('Buscando aportes no MinC… (cerca de 30 segundos)')
  const doacoes = await buscarDoacoes(cnpj, {
    maxPaginas: MAX_PAGINAS,
    aoPaginar: (paginas) => { if (paginas > 1) progresso(`Buscando aportes no MinC… (${paginas} páginas lidas)`) },
  }).catch((e) => {
    throw e instanceof Error && /páginas de aportes/.test(e.message) ? new ErroExplicado(GRANDE_DEMAIS) : e
  })

  const faltam = await getRouanetPronacsDesconhecidos([...new Set(doacoes.map((d) => d.pronac))])
  if ('error' in faltam) throw new ErroExplicado(faltam.error)

  const projetos: SalicProjeto[] = []
  let feitos = 0
  const fila = [...faltam]
  const trabalhador = async () => {
    for (let pronac = fila.shift(); pronac; pronac = fila.shift()) {
      try {
        const p = await buscarProjeto(pronac)
        if (p) projetos.push(p)
      } catch {
        // sem detalhe do projeto a ficha ainda mostra o nome que veio no aporte
      }
      progresso(`Buscando os projetos patrocinados… (${++feitos} de ${faltam.length})`)
    }
  }
  await Promise.all(Array.from({ length: 4 }, trabalhador))

  progresso('Guardando…')
  for (let i = 0; i < projetos.length; i += LOTE_PROJETOS) {
    // detalhe de projeto é opcional: um lote recusado não impede gravar os aportes
    await saveRouanetProjects(cnpj, projetos.slice(i, i + LOTE_PROJETOS)).catch(() => null)
  }
  const r = await saveRouanetHistory(cnpj, doacoes, [])
  if ('error' in r) throw new ErroExplicado(r.error)
  return { aportes: r.gravadas }
}
