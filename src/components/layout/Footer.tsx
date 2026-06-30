import Link from "next/link";
import Image from "next/image";

const navLinks = [
  { label: "Para Patrocinadores", href: "/patrocinadores" },
  { label: "Projetos Realizados", href: "/projetos" },
  { label: "Projetos Disponíveis", href: "/disponiveis" },
];

const INSTAGRAM_URL = "https://www.instagram.com/nucleocultural_";
const LINKEDIN_URL = "https://br.linkedin.com/in/ricardo-gramani-83b55749";

function InstagramIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2" y="2" width="20" height="20" rx="4" />
      <line x1="8" y1="11" x2="8" y2="17" />
      <line x1="8" y1="8" x2="8" y2="8.01" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M12 11v6m0-6c0 0 0-1 2-1s2 1 2 1v6" />
    </svg>
  );
}

export default function Footer() {
  return (
    <footer
      id="contato"
      style={{ backgroundColor: "var(--color-bg-dark)" }}
      className="text-white"
    >
      <div className="max-w-5xl mx-auto px-6 py-12 lg:py-16">
        {/* 3-column grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10 lg:gap-12">

          {/* Column 1 — Brand */}
          <div className="flex flex-col gap-4">
            <Link href="/" className="w-fit">
              <Image
                src="/nucleo_logo.webp"
                alt="Núcleo Cultural"
                width={140}
                height={36}
                className="h-9 w-auto object-contain brightness-0 invert"
              />
            </Link>

            <p className="text-sm leading-relaxed text-white/70 max-w-xs">
              Desenvolvimento, execução e gestão de projetos culturais e sociais
              em todo o Brasil.
            </p>

            {/* Social links */}
            <div className="flex items-center gap-4 mt-1">
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-sm text-white/70 hover:text-white transition-colors"
                aria-label="Instagram do Núcleo Cultural"
              >
                <InstagramIcon />
                <span>Instagram</span>
              </a>
              <a
                href={LINKEDIN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-sm text-white/70 hover:text-white transition-colors"
                aria-label="LinkedIn do Núcleo Cultural"
              >
                <LinkedInIcon />
                <span>LinkedIn</span>
              </a>
            </div>
          </div>

          {/* Column 2 — Navigation */}
          <div className="flex flex-col gap-4">
            <h3
              className="text-sm font-semibold uppercase tracking-widest"
              style={{ color: "var(--color-primary)" }}
            >
              Navegação
            </h3>
            <nav>
              <ul className="flex flex-col gap-2.5">
                {navLinks.map((link) =>
                  link.href.startsWith("/") && !link.href.startsWith("/#") ? (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="text-sm text-white/70 hover:text-white transition-colors"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ) : (
                    <li key={link.href}>
                      <a
                        href={link.href}
                        className="text-sm text-white/70 hover:text-white transition-colors"
                      >
                        {link.label}
                      </a>
                    </li>
                  )
                )}
              </ul>
            </nav>
          </div>

          {/* Column 3 — Contact */}
          <div className="flex flex-col gap-4">
            <h3
              className="text-sm font-semibold uppercase tracking-widest"
              style={{ color: "var(--color-primary)" }}
            >
              Contato
            </h3>
            <ul className="flex flex-col gap-2.5">
              <li>
                <a
                  href="mailto:contato@nucleocultural.com"
                  className="text-sm text-white/70 hover:text-white transition-colors"
                >
                  contato@nucleocultural.com
                </a>
              </li>
              <li>
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-sm text-white/70 hover:text-white transition-colors"
                  aria-label="Instagram do Núcleo Cultural"
                >
                  <InstagramIcon />
                  <span>Instagram</span>
                </a>
              </li>
              <li>
                <a
                  href={LINKEDIN_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-sm text-white/70 hover:text-white transition-colors"
                  aria-label="LinkedIn do Núcleo Cultural"
                >
                  <LinkedInIcon />
                  <span>LinkedIn</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-6 border-t border-white/10">
          <p className="text-xs text-white/40 text-center">
            © 2026 Núcleo Cultural. Todos os direitos reservados.
          </p>
        </div>
      </div>
    </footer>
  );
}
