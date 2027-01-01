import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthShell from "@/components/auth/AuthShell";
import { NotAuthorizedError, requireAdmin } from "@/lib/require-admin";
import { loginComAviso } from "@/utils/redefinir-senha";
import NovaSenhaForm from "./NovaSenhaForm";

export const metadata: Metadata = {
  title: "Nova senha",
  robots: { index: false, follow: false },
};

// A checagem fica aqui, e não só no middleware: ele não roda no `next dev`.
export default async function RedefinirSenhaPage() {
  let admin = false;
  try {
    await requireAdmin();
    admin = true;
  } catch (e) {
    if (!(e instanceof NotAuthorizedError)) throw e;
  }
  if (!admin) redirect(loginComAviso("link-invalido"));

  return (
    <AuthShell>
      <NovaSenhaForm />
    </AuthShell>
  );
}
