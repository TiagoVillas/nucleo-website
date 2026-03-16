"use client";

import { usePathname } from "next/navigation";
import Footer from "./Footer";

const PAGES_WITHOUT_FOOTER = ["/login"];

export default function ConditionalFooter() {
  const pathname = usePathname();
  if (PAGES_WITHOUT_FOOTER.includes(pathname)) return null;
  return <Footer />;
}
