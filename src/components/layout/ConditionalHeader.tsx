"use client";

import { usePathname } from "next/navigation";
import Header from "./Header";

const PAGES_WITHOUT_HEADER = ["/login"];

export default function ConditionalHeader() {
  const pathname = usePathname();
  const isPublicAcompanhamento = pathname === "/acompanhamento" || pathname.startsWith("/acompanhamento/instancia");
  const isPrivateAcompanhamento = pathname.startsWith("/acompanhamento") && !isPublicAcompanhamento;
  if (PAGES_WITHOUT_HEADER.includes(pathname) || pathname.startsWith("/admin") || isPrivateAcompanhamento) return null;
  return <Header />;
}
