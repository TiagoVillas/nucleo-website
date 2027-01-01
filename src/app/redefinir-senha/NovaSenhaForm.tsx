"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase-browser";
import { erroDaNovaSenha, loginComAviso, mensagemErroSenha, SENHA_MINIMA } from "@/utils/redefinir-senha";

const inputClass =
  "w-full px-4 py-3 rounded-lg border text-sm outline-none transition-colors focus:border-[var(--color-primary)]";
const inputStyle = { borderColor: "#dddddd", color: "var(--color-text)" };

export default function NovaSenhaForm() {
  const router = useRouter();
  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const invalida = erroDaNovaSenha(senha, confirmacao);
    if (invalida) {
      setError(invalida);
      return;
    }
    setError("");
    setLoading(true);
    // A senha vai do navegador direto para o Supabase, sem passar pelo nosso servidor.
    const { error } = await supabase.auth.updateUser({ password: senha });
    if (error) {
      setError(mensagemErroSenha(error.code ?? error.name));
      setLoading(false);
      return;
    }
    // Encerra todas as sessões. Se a rede falhar, ao menos a deste navegador.
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) await supabase.auth.signOut({ scope: "local" });
    router.replace(loginComAviso("senha-criada"));
  }

  return (
    <>
      <h1
        className="text-2xl font-bold mb-2"
        style={{ color: "var(--color-text)", fontFamily: "var(--font-poppins)" }}
      >
        Criar nova senha
      </h1>
      <p className="text-sm mb-8" style={{ color: "var(--color-text-secondary)" }}>
        Use pelo menos {SENHA_MINIMA} caracteres. Depois, entre com seu email e a nova senha.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="senha" className="block text-sm font-medium mb-1" style={{ color: "var(--color-text)" }}>
            Nova senha
          </label>
          <input
            id="senha"
            type="password"
            autoComplete="new-password"
            required
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            className={inputClass}
            style={inputStyle}
          />
        </div>
        <div>
          <label htmlFor="confirmacao" className="block text-sm font-medium mb-1" style={{ color: "var(--color-text)" }}>
            Repita a nova senha
          </label>
          <input
            id="confirmacao"
            type="password"
            autoComplete="new-password"
            required
            value={confirmacao}
            onChange={(e) => setConfirmacao(e.target.value)}
            className={inputClass}
            style={inputStyle}
          />
        </div>

        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-lg text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
          style={{ backgroundColor: "var(--color-primary)" }}
        >
          {loading ? "Salvando..." : "Salvar senha"}
        </button>
      </form>
    </>
  );
}
