import Image from "next/image";

/** Moldura das telas de acesso do admin: painel da marca à esquerda, conteúdo à direita. */
export default function AuthShell({ children }: { children: React.ReactNode }) {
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

          {children}
        </div>
      </div>
    </div>
  );
}
