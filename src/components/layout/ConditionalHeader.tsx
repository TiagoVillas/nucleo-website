"use client";

import { usePathname } from "next/navigation";
import Header from "./Header";

const PAGES_WITHOUT_HEADER = ["/login"];

export default function ConditionalHeader() {
  const pathname = usePathname();
  if (PAGES_WITHOUT_HEADER.includes(pathname) || pathname.startsWith("/admin")) return null;
  return <Header />;
}
