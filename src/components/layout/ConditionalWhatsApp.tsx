"use client";

import { usePathname } from "next/navigation";
import WhatsAppButton from "@/components/WhatsAppButton";

// Mesma lógica de visibilidade do ConditionalHeader: só nas páginas públicas.
const PAGES_WITHOUT_WHATSAPP = ["/login"];

export default function ConditionalWhatsApp() {
  const pathname = usePathname();
  const isPublicAcompanhamento =
    pathname === "/acompanhamento" || pathname.startsWith("/acompanhamento/instancia");
  const isPrivateAcompanhamento =
    pathname.startsWith("/acompanhamento") && !isPublicAcompanhamento;
  if (
    PAGES_WITHOUT_WHATSAPP.includes(pathname) ||
    pathname.startsWith("/admin") ||
    isPrivateAcompanhamento
  )
    return null;
  return <WhatsAppButton />;
}
