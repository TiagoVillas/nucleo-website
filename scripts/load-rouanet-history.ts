/**
 * Pré-carrega o histórico de aportes (API do Salic) das maiores empresas.
 *
 *   npx tsx scripts/load-rouanet-history.ts --cnpj 78958717000138   # uma empresa
 *   npx tsx scripts/load-rouanet-history.ts --limit 500             # as 500 maiores ainda sem histórico
 *   opções: --concorrencia 3 (padrão) · --refazer (inclui as já carregadas)
 *
 * Retomável: sem --refazer, só pega empresas com `historico_carregado_em` nulo.
 * Cada empresa é gravada de uma vez (troca todos os aportes dela), então rodar
 * de novo nunca duplica. Falha numa empresa não interrompe as outras.
 * A API leva 20–47 s por página de aportes: 500 empresas levam algumas horas.
 */
import { config } from 'dotenv'
config({ path: '.env.local' })

import { createClient } from '@supabase/supabase-js'
import { buscarDoacoes, buscarProjeto, type SalicProjeto } from '../src/lib/salic'
import { validarHistorico } from '../src/utils/rouanet-historico'
import { gravarHistorico, gravarProjetos, queryPronacsDesconhecidos } from '../src/services/rouanet-ficha'

const arg = (nome: string) => {
  const i = process.argv.indexOf(`--${nome}`)
  return i >= 0 ? process.argv[i + 1] ?? '' : undefined
}
const reais = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !chave) throw new Error('Faltam NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY no .env.local')
  const db = createClient(url, chave, { auth: { persistSession: false } })

  const limite = Number(arg('limit') ?? 500)
  const concorrencia = Math.max(1, Math.min(6, Number(arg('concorrencia') ?? 3)))
  const refazer = process.argv.includes('--refazer')
  const unico = arg('cnpj')

  // --ano 2026: começa pelas maiores de 2026 (para alcançar as empresas novas, que têm zero em 2025)
  const ordem = arg('ano') === '2026' ? 'apoio_2026' : 'apoio_2025'
  let consulta = db.from('rouanet_companies').select('cnpj, nome, apoio_2025').order(ordem, { ascending: false }).order('cnpj')
  if (unico) consulta = consulta.eq('cnpj', unico)
  else {
    consulta = consulta.eq('pessoa_fisica', false)
    if (!refazer) consulta = consulta.is('historico_carregado_em', null)
    consulta = consulta.limit(limite)
  }
  const { data, error } = await consulta
  if (error) throw error
  const empresas = data ?? []
  console.log(`${empresas.length} empresa(s) na fila · concorrência ${concorrencia}`)

  const falhas: string[] = []
  let feitas = 0
  const fila = [...empresas]
  const inicio = Date.now()

  async function trabalhador() {
    for (let e = fila.shift(); e; e = fila.shift()) {
      const t0 = Date.now()
      try {
        const doacoes = await buscarDoacoes(e.cnpj)
        const faltam = await queryPronacsDesconhecidos(db, doacoes.map((d) => d.pronac))
        const projetos: SalicProjeto[] = []
        for (const pronac of faltam) {
          try {
            const p = await buscarProjeto(pronac)
            if (p) projetos.push(p)
          } catch {
            // projeto sem detalhe não impede gravar os aportes; a ficha mostra o nome que veio no aporte
          }
        }
        // projetos em lotes e à parte: detalhe de projeto é opcional e não pode barrar os aportes
        for (let i = 0; i < projetos.length; i += 500) {
          const lote = validarHistorico(e.cnpj, [], projetos.slice(i, i + 500))
          if (lote.ok) await gravarProjetos(db, lote.projetos)
          else console.log(`    aviso ${e.cnpj}: lote de projetos ignorado (${lote.erro})`)
        }
        const v = validarHistorico(e.cnpj, doacoes, [])
        if (!v.ok) throw new Error(v.erro)
        await gravarHistorico(db, e.cnpj, v.doacoes, [])
        const t2025 = v.doacoes.filter((d) => d.data_recibo.startsWith('2025')).reduce((s, d) => s + Math.round(d.valor * 100), 0) / 100
        const difere = Math.abs(t2025 - Number(e.apoio_2025)) > 1 ? '  ≠ planilha' : ''
        feitas++
        console.log(
          `[${feitas}/${empresas.length}] ok  ${e.cnpj} ${e.nome.slice(0, 38).padEnd(38)} ${String(v.doacoes.length).padStart(5)} aportes · ` +
            `${projetos.length} projetos novos · 2025 Salic ${reais(t2025)} × planilha ${reais(Number(e.apoio_2025))}${difere} · ${Math.round((Date.now() - t0) / 1000)}s`
        )
      } catch (erro) {
        feitas++
        const msg = erro instanceof Error ? erro.message : String(erro)
        falhas.push(`${e.cnpj} ${e.nome}: ${msg}`)
        console.log(`[${feitas}/${empresas.length}] FALHOU ${e.cnpj} ${e.nome.slice(0, 38)} — ${msg}`)
      }
    }
  }

  await Promise.all(Array.from({ length: concorrencia }, trabalhador))
  console.log(`\nfim em ${Math.round((Date.now() - inicio) / 60000)} min · ${empresas.length - falhas.length} ok · ${falhas.length} falha(s)`)
  for (const f of falhas) console.log('  falhou:', f)
  if (falhas.length) process.exitCode = 1
}

main().catch((e) => { console.error(e); process.exit(1) })
