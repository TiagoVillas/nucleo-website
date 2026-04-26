"use client";

import { usePathname } from "next/navigation";
import Header from "./Header";

const PAGES_WITHOUT_HEADER = ["/login"];

export default function ConditionalHeader() {
  const pathname = usePathname();
  if (PAGES_WITHOUT_HEADER.includes(pathname) || pathname.startsWith("/admin") || pathname.startsWith("/acompanhamento")) return null;
  return <Header />;
}
