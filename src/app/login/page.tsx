"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { supabase } from "@/lib/supabase-browser";

// Evita open redirect: só aceita caminho interno (começa com "/" e não "//").
function sanitizeNext(raw: string | null): string {
  return raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : "/admin";
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);

  async function handleEmailLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError("Email ou senha incorretos.");
      setLoading(false);
      return;
    }
    const { data: clientUser } = await supabase
      .from('client_users')
      .select('role')
      .eq('user_id', data.user.id)
      .single();
    if (clientUser?.role !== 'admin') {
      await supabase.auth.signOut();
      setError("Esta área é restrita à administração.");
      setLoading(false);
      return;
    }
    router.push(sanitizeNext(searchParams.get('next')));
  }

  async function handleGoogleLogin() {
    setError("");
    const next = sanitizeNext(searchParams.get('next'));
    const callbackUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callbackUrl },
    });
  }

  async function handleForgotPassword(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback`,
    });
    if (error) {
      setError("Não foi possível enviar o email. Tente novamente.");
    } else {
      setForgotSent(true);
    }
    setLoading(false);
  }

  return (
    <div className="min-h-screen flex">
      {/* Left panel — branding */}
      <div
        className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12"
        style={{ backgroundColor: "var(--color-bg-dark)" }}
      >
        <Image
          src="/nucleo_logo.webp"
          alt="Núcleo Cultural"
          width={120}
          height={40}
          className="object-contain"
          style={{ filter: "brightness(0) invert(1)" }}
        />
        <div>
          <h2
            className="text-3xl font-bold text-white mb-4"
            style={{ fontFamily: "var(--font-poppins)" }}
          >
            Painel administrativo
          </h2>
          <p className="text-base" style={{ color: "#aaaaaa" }}>
            Acesso restrito à equipe Núcleo Cultural.
          </p>
        </div>
        <p className="text-xs" style={{ color: "#666666" }}>
          © {new Date().getFullYear()} Núcleo Cultural
        </p>
      </div>

      {/* Right panel — form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <div className="w-full max-w-sm">
          {/* Logo mobile */}
          <div className="lg:hidden mb-8 flex justify-center">
            <Image
              src="/nucleo_logo.webp"
              alt="Núcleo Cultural"
              width={100}
              height={34}
              className="object-contain"
            />
          </div>

          {forgotMode ? (
            <>
              <h1
                className="text-2xl font-bold mb-2"
                style={{ color: "var(--color-text)", fontFamily: "var(--font-poppins)" }}
              >
                Recuperar senha
              </h1>
              <p className="text-sm mb-8" style={{ color: "var(--color-text-secondary)" }}>
                Digite seu email e enviaremos um link para redefinir sua senha.
              </p>

              {forgotSent ? (
                <div
                  className="rounded-lg p-4 text-sm text-center"
                  style={{ backgroundColor: "var(--color-primary-light)", color: "var(--color-primary-dark)" }}
                >
                  Email enviado! Verifique sua caixa de entrada.
                </div>
              ) : (
                <form onSubmit={handleForgotPassword} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-text)" }}>
                      Email
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-4 py-3 rounded-lg border text-sm outline-none transition-colors focus:border-[var(--color-primary)]"
                      style={{ borderColor: "#dddddd", color: "var(--color-text)" }}
                      placeholder="seu@email.com"
                    />
                  </div>

                  {error && (
                    <p className="text-sm text-red-600">{error}</p>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 rounded-lg text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
                    style={{ backgroundColor: "var(--color-primary)" }}
                  >
                    {loading ? "Enviando..." : "Enviar link"}
                  </button>
                </form>
              )}

              <button
                onClick={() => { setForgotMode(false); setForgotSent(false); setError(""); }}
                className="mt-6 text-sm w-full text-center transition-opacity hover:opacity-60"
                style={{ color: "var(--color-text-secondary)" }}
              >
                ← Voltar ao login
              </button>
            </>
          ) : (
            <>
              <h1
                className="text-2xl font-bold mb-2"
                style={{ color: "var(--color-text)", fontFamily: "var(--font-poppins)" }}
              >
                Acesso administrativo
              </h1>
              <p className="text-sm mb-8" style={{ color: "var(--color-text-secondary)" }}>
                Restrito à equipe Núcleo Cultural.
              </p>

              {/* Google */}
              <button
                onClick={handleGoogleLogin}
                className="w-full flex items-center justify-center gap-3 py-3 rounded-lg border text-sm font-medium transition-colors hover:bg-gray-50 mb-6"
                style={{ borderColor: "#dddddd", color: "var(--color-text)" }}
              >
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
                  <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853"/>
                  <path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05"/>
                  <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
                </svg>
                Continuar com Google
              </button>

              <div className="relative mb-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t" style={{ borderColor: "#eeeeee" }} />
                </div>
                <div className="relative flex justify-center">
                  <span className="px-3 text-xs bg-white" style={{ color: "var(--color-text-secondary)" }}>
                    ou
                  </span>
                </div>
              </div>

              {/* Email + senha */}
              <form onSubmit={handleEmailLogin} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-text)" }}>
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3 rounded-lg border text-sm outline-none transition-colors focus:border-[var(--color-primary)]"
                    style={{ borderColor: "#dddddd", color: "var(--color-text)" }}
                    placeholder="seu@email.com"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: "var(--color-text)" }}>
                    Senha
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-3 rounded-lg border text-sm outline-none transition-colors focus:border-[var(--color-primary)]"
                    style={{ borderColor: "#dddddd", color: "var(--color-text)" }}
                    placeholder="••••••••"
                  />
                </div>

                {error && (
                  <p className="text-sm text-red-600">{error}</p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-lg text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
                  style={{ backgroundColor: "var(--color-primary)" }}
                >
                  {loading ? "Entrando..." : "Entrar"}
                </button>
              </form>

              <button
                onClick={() => { setForgotMode(true); setError(""); }}
                className="mt-4 text-sm w-full text-center transition-opacity hover:opacity-60"
                style={{ color: "var(--color-text-secondary)" }}
              >
                Esqueci minha senha
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
