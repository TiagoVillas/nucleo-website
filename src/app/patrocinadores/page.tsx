import type { Metadata } from "next";
import Link from "next/link";
import LeadForm from "@/components/patrocinadores/LeadForm";
import { whatsappLink } from "@/lib/contact";

export const metadata: Metadata = {
  title: "Patrocine Cultura pela Lei de Incentivo",
  description:
    "Patrocine projetos culturais e sociais pela Lei de Incentivo (Rouanet, Esporte, Fumcad e mais). O Núcleo Cultural cuida de tudo: estruturação, execução, prestação de contas e relatórios de impacto. Fale com a gente.",
  alternates: { canonical: "/patrocinadores" },
  keywords: [
    "patrocinar projeto cultural",
    "lei de incentivo à cultura",
    "lei rouanet empresa",
    "abater imposto com cultura",
    "incentivo fiscal cultura",
    "patrocínio cultural",
  ],
  openGraph: {
    title: "Patrocine Cultura pela Lei de Incentivo | Núcleo Cultural",
    description:
      "Transforme parte do seu imposto em impacto cultural e social. O Núcleo cuida de todo o processo, com transparência e conformidade legal.",
    url: "/patrocinadores",
    type: "website",
  },
};

const STEPS: { n: string; title: string; text: string }[] = [
  {
    n: "1",
    title: "Escolha um projeto",
    text: "Você seleciona um projeto cultural ou social aprovado, alinhado aos valores e à marca da sua empresa.",
  },
  {
    n: "2",
    title: "Direcione o incentivo",
    text: "Parte do imposto que sua empresa já pagaria é direcionada ao projeto, via Lei de Incentivo. Seu contador confirma os limites.",
  },
  {
    n: "3",
    title: "O Núcleo executa",
    text: "Cuidamos de tudo — produção, gestão e prestação de contas — com rigor técnico e conformidade legal.",
  },
  {
    n: "4",
    title: "Você acompanha o impacto",
    text: "Você recebe relatórios de impacto e visibilidade de marca, e acompanha os resultados em tempo real.",
  },
];

const BENEFITS: { icon: string; title: string; text: string }[] = [
  {
    icon: "💸",
    title: "Incentivo fiscal",
    text: "Direcione parte do imposto devido para cultura, dentro dos limites da lei, em vez de pagá-lo integralmente.",
  },
  {
    icon: "✨",
    title: "Marca associada à cultura",
    text: "Vincule sua empresa a projetos de valor social, com presença nos materiais e na comunicação do projeto.",
  },
  {
    icon: "🤝",
    title: "Agenda ESG",
    text: "Fortaleça sua responsabilidade social e ambiental com investimento cultural de impacto real.",
  },
  {
    icon: "📊",
    title: "Relatórios de impacto",
    text: "Transparência total: receba a prestação de contas e os números de alcance de cada projeto.",
  },
];

const FAQ: { q: string; a: string }[] = [
  {
    q: "Quanto custa para a minha empresa?",
    a: "Pela Lei de Incentivo, a empresa direciona parte do imposto de renda devido para o projeto, dentro dos limites previstos em lei. Na prática, é redirecionar um recurso que já seria pago. Os percentuais variam conforme o regime tributário — seu contador confirma o que se aplica ao seu caso.",
  },
  {
    q: "Quais leis de incentivo vocês trabalham?",
    a: "Lei Rouanet (cultura), Lei de Incentivo ao Esporte, Fundos da Criança e do Adolescente e do Idoso (Fumcad), Pronas e Pronon, entre outras. Avaliamos qual faz mais sentido para o seu objetivo.",
  },
  {
    q: "Preciso entender de cultura ou de leis de incentivo?",
    a: "Não. O Núcleo cuida de todo o processo técnico, jurídico e de produção. Você decide onde quer apoiar; nós executamos e prestamos contas.",
  },
  {
    q: "Que retorno a minha marca tem?",
    a: "Além do impacto social, sua empresa ganha visibilidade nos materiais do projeto e relatórios que comprovam o investimento — úteis para comunicação, ESG e relacionamento.",
  },
  {
    q: "Como começo?",
    a: "Fale com a gente pelo WhatsApp ou preencha o formulário nesta página. A gente entende seu objetivo e apresenta os projetos disponíveis sem compromisso.",
  },
];

const FAQ_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ.map((item) => ({
    "@type": "Question",
    name: item.q,
    acceptedAnswer: { "@type": "Answer", text: item.a },
  })),
};

export default function PatrocinadoresPage() {
  const wa = whatsappLink();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(FAQ_JSON_LD) }}
      />
      {/* ── Hero ───────────────────────────────────────────────────────── */}
      <section className="px-6 pt-20 pb-16" style={{ backgroundColor: "var(--color-bg-alt)" }}>
        <div className="max-w-3xl mx-auto text-center">
          <span
            className="inline-block text-sm font-semibold uppercase tracking-widest mb-5"
            style={{ color: "var(--color-primary-dark)" }}
          >
            Para patrocinadores
          </span>
          <h1
            className="text-4xl md:text-5xl font-bold leading-tight mb-6"
            style={{ fontFamily: "var(--font-poppins), sans-serif", color: "var(--color-text)" }}
          >
            Invista em cultura e transforme imposto em impacto
          </h1>
          <p
            className="text-lg md:text-xl mb-10"
            style={{ fontFamily: "var(--font-inter), sans-serif", color: "var(--color-text-secondary)" }}
          >
            Sua empresa pode patrocinar projetos culturais e sociais pela Lei de Incentivo,
            com custo quase nulo e impacto real. O Núcleo Cultural cuida de todo o processo —
            da estruturação à prestação de contas.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            {wa && (
              <a
                href={wa}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center rounded-lg px-8 py-4 text-base font-semibold text-white transition-transform duration-200 hover:scale-[1.03]"
                style={{ backgroundColor: "#25D366" }}
              >
                Falar no WhatsApp
              </a>
            )}
            <a
              href="#contato"
              className="w-full sm:w-auto inline-flex items-center justify-center rounded-lg px-8 py-4 text-base font-semibold text-white transition-all duration-200 hover:opacity-90"
              style={{ backgroundColor: "var(--color-primary)" }}
            >
              Quero patrocinar
            </a>
          </div>
        </div>
      </section>

      {/* ── Como funciona ──────────────────────────────────────────────── */}
      <section className="px-6 py-20" style={{ backgroundColor: "var(--color-bg)" }}>
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <h2
              className="text-3xl md:text-4xl font-bold mb-4"
              style={{ fontFamily: "var(--font-poppins), sans-serif", color: "var(--color-text)" }}
            >
              Como funciona
            </h2>
            <p className="text-lg max-w-xl mx-auto" style={{ color: "var(--color-text-secondary)" }}>
              Patrocinar pela Lei de Incentivo é mais simples do que parece.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {STEPS.map((step) => (
              <div key={step.n} className="flex flex-col">
                <span
                  className="flex h-12 w-12 items-center justify-center rounded-full text-lg font-bold text-white mb-5"
                  style={{ backgroundColor: "var(--color-primary)" }}
                >
                  {step.n}
                </span>
                <h3
                  className="text-lg font-semibold mb-2"
                  style={{ fontFamily: "var(--font-poppins), sans-serif", color: "var(--color-text)" }}
                >
                  {step.title}
                </h3>
                <p className="text-base leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
                  {step.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Benefícios ─────────────────────────────────────────────────── */}
      <section className="px-6 py-20" style={{ backgroundColor: "var(--color-bg-alt)" }}>
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <h2
              className="text-3xl md:text-4xl font-bold mb-4"
              style={{ fontFamily: "var(--font-poppins), sans-serif", color: "var(--color-text)" }}
            >
              Por que patrocinar
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {BENEFITS.map((b) => (
              <div
                key={b.title}
                className="flex gap-5 p-7 rounded-xl border bg-white"
                style={{ borderColor: "#e2e6ea" }}
              >
                <span className="text-3xl">{b.icon}</span>
                <div>
                  <h3
                    className="text-lg font-semibold mb-2"
                    style={{ fontFamily: "var(--font-poppins), sans-serif", color: "var(--color-text)" }}
                  >
                    {b.title}
                  </h3>
                  <p className="text-base leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
                    {b.text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Confiança / Núcleo ─────────────────────────────────────────── */}
      <section className="px-6 py-20" style={{ backgroundColor: "var(--color-bg)" }}>
        <div className="max-w-3xl mx-auto text-center">
          <h2
            className="text-3xl md:text-4xl font-bold mb-6"
            style={{ fontFamily: "var(--font-poppins), sans-serif", color: "var(--color-text)" }}
          >
            Por que com o Núcleo Cultural
          </h2>
          <p className="text-lg leading-relaxed mb-8" style={{ color: "var(--color-text-secondary)" }}>
            Desenvolvemos, executamos e gerimos projetos culturais e sociais em todo o Brasil,
            com rigor técnico, transparência e conformidade legal. Você acompanha cada etapa e
            recebe a prestação de contas completa.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/projetos"
              className="text-base font-semibold underline-offset-4 hover:underline"
              style={{ color: "var(--color-primary-dark)" }}
            >
              Ver projetos já realizados →
            </Link>
            <Link
              href="/disponiveis"
              className="text-base font-semibold underline-offset-4 hover:underline"
              style={{ color: "var(--color-primary-dark)" }}
            >
              Ver projetos disponíveis para patrocínio →
            </Link>
          </div>
        </div>
      </section>

      {/* ── FAQ ────────────────────────────────────────────────────────── */}
      <section className="px-6 py-20" style={{ backgroundColor: "var(--color-bg-alt)" }}>
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <h2
              className="text-3xl md:text-4xl font-bold"
              style={{ fontFamily: "var(--font-poppins), sans-serif", color: "var(--color-text)" }}
            >
              Perguntas frequentes
            </h2>
          </div>
          <div className="flex flex-col gap-4">
            {FAQ.map((item) => (
              <details
                key={item.q}
                className="group rounded-xl border bg-white p-6"
                style={{ borderColor: "#e2e6ea" }}
              >
                <summary
                  className="cursor-pointer list-none text-lg font-semibold"
                  style={{ fontFamily: "var(--font-poppins), sans-serif", color: "var(--color-text)" }}
                >
                  {item.q}
                </summary>
                <p className="mt-3 text-base leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── Contato / Formulário ───────────────────────────────────────── */}
      <section id="contato" className="px-6 py-20" style={{ backgroundColor: "var(--color-bg)" }}>
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-10">
            <h2
              className="text-3xl md:text-4xl font-bold mb-4"
              style={{ fontFamily: "var(--font-poppins), sans-serif", color: "var(--color-text)" }}
            >
              Vamos conversar
            </h2>
            <p className="text-lg" style={{ color: "var(--color-text-secondary)" }}>
              Deixe seu contato que a gente retorna — sem compromisso.
              {wa && " Prefere agora? Chame no WhatsApp."}
            </p>
            {wa && (
              <a
                href={wa}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex items-center justify-center rounded-lg px-7 py-3 text-base font-semibold text-white transition-transform duration-200 hover:scale-[1.03]"
                style={{ backgroundColor: "#25D366" }}
              >
                Falar no WhatsApp
              </a>
            )}
          </div>
          <LeadForm />
        </div>
      </section>
    </>
  );
}
