// Configuração de contato. Os valores reais ficam em variáveis de ambiente
// (ver .env.example) — nunca no código — pra dar pra trocar sem mexer no site.

/** WhatsApp em formato internacional, só dígitos. Ex.: 5511999998888
 *  Número público do Núcleo: (11) 96433-8480. Pode sobrescrever via env var. */
export const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '5511964338480'

export const DEFAULT_WHATSAPP_MESSAGE =
  'Olá! Vim pelo site e tenho interesse em patrocinar um projeto cultural.'

/** Monta o link wa.me com a mensagem pré-preenchida. Null se não configurado. */
export function whatsappLink(message: string = DEFAULT_WHATSAPP_MESSAGE): string | null {
  if (!WHATSAPP_NUMBER) return null
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
}
