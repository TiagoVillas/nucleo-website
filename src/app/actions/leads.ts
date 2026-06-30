"use server";

import { Resend } from "resend";
import { headers } from "next/headers";

export interface LeadResult {
  ok: boolean;
  error?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Rate limit simples, por IP, em memória. É uma 1ª barreira contra flood casual.
// ⚠️ Em serverless (Vercel) o estado é por-instância e efêmero — para proteção
// robusta, complementar com o Firewall/WAF da Vercel (rate limiting na borda).
const RATE_LIMIT_MAX = 3;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 min
const submissionsByIp = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (submissionsByIp.get(ip) ?? []).filter(
    (t) => now - t < RATE_LIMIT_WINDOW_MS
  );

  if (recent.length >= RATE_LIMIT_MAX) {
    submissionsByIp.set(ip, recent);
    return true;
  }

  recent.push(now);
  submissionsByIp.set(ip, recent);

  // Limpeza ocasional pra o Map não crescer indefinidamente.
  if (submissionsByIp.size > 5000) {
    for (const [key, times] of submissionsByIp) {
      if (times.every((t) => now - t >= RATE_LIMIT_WINDOW_MS)) {
        submissionsByIp.delete(key);
      }
    }
  }

  return false;
}

/**
 * Recebe um lead da página de patrocinadores e envia por e-mail (Resend) pro
 * endereço configurado em LEAD_NOTIFICATION_EMAIL. Server-only — a chave do
 * Resend nunca chega ao navegador.
 */
export async function submitLead(formData: FormData): Promise<LeadResult> {
  // Honeypot anti-spam: bots costumam preencher campos escondidos.
  if (String(formData.get("website") ?? "").trim()) {
    return { ok: true }; // finge sucesso e descarta
  }

  // Rate limit por IP (1ª barreira; ver nota no topo do arquivo).
  const hdrs = await headers();
  const ip =
    (hdrs.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  if (isRateLimited(ip)) {
    return {
      ok: false,
      error: "Muitas tentativas. Tente novamente em alguns minutos ou use o WhatsApp.",
    };
  }

  const name = String(formData.get("name") ?? "").trim();
  const company = String(formData.get("company") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();

  if (!name || !email || !message) {
    return { ok: false, error: "Preencha nome, e-mail e mensagem." };
  }
  if (!EMAIL_RE.test(email)) {
    return { ok: false, error: "E-mail inválido." };
  }

  const apiKey = process.env.RESEND_API_KEY;
  // E-mail público de contato do Núcleo (mesmo do rodapé). Pode sobrescrever via env.
  const to = process.env.LEAD_NOTIFICATION_EMAIL ?? "contato@nucleocultural.com";
  const from = process.env.LEAD_FROM_EMAIL ?? "Núcleo Cultural <site@nucleocultural.com>";

  if (!apiKey || !to) {
    console.error(
      "[submitLead] Faltam RESEND_API_KEY e/ou LEAD_NOTIFICATION_EMAIL nas variáveis de ambiente."
    );
    return { ok: false, error: "Não foi possível enviar agora. Tente pelo WhatsApp." };
  }

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to,
      replyTo: email,
      subject: `Novo lead do site — ${name}${company ? ` (${company})` : ""}`,
      text:
        `Novo contato pela página de patrocinadores:\n\n` +
        `Nome: ${name}\n` +
        `Empresa: ${company || "—"}\n` +
        `E-mail: ${email}\n` +
        `Telefone: ${phone || "—"}\n\n` +
        `Mensagem:\n${message}\n`,
    });

    if (error) {
      console.error("[submitLead] Erro do Resend:", error);
      return { ok: false, error: "Não foi possível enviar agora. Tente pelo WhatsApp." };
    }
    return { ok: true };
  } catch (e) {
    console.error("[submitLead] Falha inesperada:", e);
    return { ok: false, error: "Não foi possível enviar agora. Tente pelo WhatsApp." };
  }
}
