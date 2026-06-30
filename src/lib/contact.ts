// Configuração de contato. Os valores reais ficam em variáveis de ambiente
// (ver .env.example) — nunca no código — pra dar pra trocar sem mexer no site.

/** WhatsApp em formato internacional, só dígitos. Ex.: 5511999998888 */
export const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? ''

export const DEFAULT_WHATSAPP_MESSAGE =
  'Olá! Vim pelo site e tenho interesse em patrocinar um projeto cultural.'

/** Monta o link wa.me com a mensagem pré-preenchida. Null se não configurado. */
export function whatsappLink(message: string = DEFAULT_WHATSAPP_MESSAGE): string | null {
  if (!WHATSAPP_NUMBER) return null
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
}
