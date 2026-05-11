"use client";

import { usePathname } from "next/navigation";
import Footer from "./Footer";

const PAGES_WITHOUT_FOOTER = ["/login"];

export default function ConditionalFooter() {
  const pathname = usePathname();
  const isPublicAcompanhamento = pathname === "/acompanhamento" || pathname.startsWith("/acompanhamento/instancia");
  const isPrivateAcompanhamento = pathname.startsWith("/acompanhamento") && !isPublicAcompanhamento;
  if (PAGES_WITHOUT_FOOTER.includes(pathname) || pathname.startsWith("/admin") || isPrivateAcompanhamento) return null;
  return <Footer />;
}
