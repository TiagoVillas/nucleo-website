"use client";

import { useState } from "react";
import { submitLead } from "@/app/actions/leads";

type Status = "idle" | "sending" | "ok" | "error";

const inputClass =
  "w-full rounded-lg border px-4 py-3 text-base outline-none transition-colors focus:border-[var(--color-primary)]";
const inputStyle = { borderColor: "#cbd2da", color: "var(--color-text)" } as const;

export default function LeadForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");

  async function handleAction(formData: FormData) {
    setStatus("sending");
    setError("");
    const res = await submitLead(formData);
    if (res.ok) {
      setStatus("ok");
    } else {
      setStatus("error");
      setError(res.error ?? "Não foi possível enviar.");
    }
  }

  if (status === "ok") {
    return (
      <div
        className="rounded-xl border p-8 text-center"
        style={{ borderColor: "var(--color-primary)", backgroundColor: "var(--color-primary-light)" }}
      >
        <p className="text-2xl mb-2">✅</p>
        <h3
          className="text-xl font-semibold mb-2"
          style={{ fontFamily: "var(--font-poppins), sans-serif", color: "var(--color-text)" }}
        >
          Recebemos seu contato!
        </h3>
        <p style={{ color: "var(--color-text-secondary)" }}>
          Em breve a equipe do Núcleo Cultural retorna pra você.
        </p>
      </div>
    );
  }

  return (
    <form action={handleAction} className="flex flex-col gap-4">
      {/* Honeypot anti-spam — escondido de humanos */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="name" className="text-sm font-medium" style={{ color: "var(--color-text)" }}>
            Nome *
          </label>
          <input id="name" name="name" required className={inputClass} style={inputStyle} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="company" className="text-sm font-medium" style={{ color: "var(--color-text)" }}>
            Empresa
          </label>
          <input id="company" name="company" className={inputClass} style={inputStyle} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="email" className="text-sm font-medium" style={{ color: "var(--color-text)" }}>
            E-mail *
          </label>
          <input id="email" name="email" type="email" required className={inputClass} style={inputStyle} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="phone" className="text-sm font-medium" style={{ color: "var(--color-text)" }}>
            Telefone / WhatsApp
          </label>
          <input id="phone" name="phone" type="tel" className={inputClass} style={inputStyle} />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="message" className="text-sm font-medium" style={{ color: "var(--color-text)" }}>
          Mensagem *
        </label>
        <textarea
          id="message"
          name="message"
          required
          rows={4}
          placeholder="Conte um pouco sobre sua empresa e o que você procura."
          className={inputClass}
          style={inputStyle}
        />
      </div>

      {status === "error" && (
        <p className="text-sm" style={{ color: "#c0392b" }}>
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "sending"}
        className="mt-2 inline-flex items-center justify-center rounded-lg px-7 py-3.5 text-base font-semibold text-white transition-all duration-200 hover:opacity-90 disabled:opacity-60"
        style={{ backgroundColor: "var(--color-primary)" }}
      >
        {status === "sending" ? "Enviando..." : "Enviar mensagem"}
      </button>
    </form>
  );
}
