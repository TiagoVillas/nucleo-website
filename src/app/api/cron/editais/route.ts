import { autorizado } from '@/lib/cron-auth'
import { coletarFatia } from '@/services/editais-coleta'
import { depsDaColeta } from '@/services/editais-coleta-db'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 300

// Um turno da coleta trabalha até 150 s. A última página pode custar mais 95 s
// (duas tentativas de 45 s + espera), e ainda assim cabe nos 300 s da função.
const ORCAMENTO_MS = 150_000

/**
 * Chamada pelos agendamentos da Vercel (vercel.json). Fica fora de /admin, então o
 * middleware não a protege: a própria rota exige o segredo do cron.
 */
export async function GET(request: Request) {
  if (!autorizado(request.headers.get('authorization'), process.env.CRON_SECRET)) {
    return new Response('Não autorizado', { status: 401 })
  }
  try {
    const r = await coletarFatia(depsDaColeta(), ORCAMENTO_MS)
    console.log('[editais] turno', JSON.stringify(r))
    return Response.json(r, { status: r.erro ? 502 : 200 })
  } catch (e) {
    console.error('[editais] turno falhou', e)
    return Response.json({ erro: 'A coleta falhou.' }, { status: 500 })
  }
}
