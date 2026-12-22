import { getRouanetPronacsDesconhecidos, saveRouanetHistory, saveRouanetProjects } from '@/app/actions/rouanet'
import { buscarDoacoes, buscarProjeto, type SalicProjeto } from '@/lib/salic'

// Busca o histórico no Salic A PARTIR DO NAVEGADOR (a API é pública e libera
// CORS) e entrega às server actions, que validam e gravam. Fica no navegador
// porque uma página de aportes leva 20–47 s, mais que o tempo de uma função.

/** Acima disto o envio passaria do limite de 1 MB de uma server action; essas empresas entram pelo script. */
const MAX_NO_NAVEGADOR = 6000
const LOTE_PROJETOS = 40

export type Progresso = (mensagem: string) => void

export async function carregarHistoricoPeloNavegador(cnpj: string, progresso: Progresso): Promise<{ aportes: number }> {
  progresso('Buscando aportes no MinC… (cerca de 30 segundos)')
  const doacoes = await buscarDoacoes(cnpj, {
    aoPaginar: (paginas) => { if (paginas > 1) progresso(`Buscando aportes no MinC… (${paginas} páginas lidas)`) },
  })
  if (doacoes.length > MAX_NO_NAVEGADOR) {
    throw new Error('Esta empresa tem aportes demais para carregar por aqui. Peça ao Tiago para rodar a carga dela pelo script.')
  }

  const faltam = await getRouanetPronacsDesconhecidos([...new Set(doacoes.map((d) => d.pronac))])
  if ('error' in faltam) throw new Error(faltam.error)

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
    const r = await saveRouanetProjects(cnpj, projetos.slice(i, i + LOTE_PROJETOS))
    if ('error' in r) throw new Error(r.error)
  }
  const r = await saveRouanetHistory(cnpj, doacoes, [])
  if ('error' in r) throw new Error(r.error)
  return { aportes: r.gravadas }
}
