"use client";

import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
  isAdmin?: boolean;
}

export default function MobileMenu({ isOpen, onClose, isAdmin = false }: MobileMenuProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Dark overlay */}
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-black/50"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Slide-in menu panel */}
          <motion.div
            key="menu"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.3 }}
            className="fixed top-0 right-0 z-50 h-full w-72 flex flex-col"
            style={{ backgroundColor: "var(--color-bg)" }}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
              <Image
                src="/nucleo_logo.webp"
                alt="Núcleo Cultural"
                width={140}
                height={36}
                className="h-9 w-auto object-contain"
              />
              <button
                onClick={onClose}
                aria-label="Fechar menu"
                className="p-2 rounded-md hover:bg-gray-100 transition-colors"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {/* Nav links */}
            <nav className="flex-1 px-6 py-8 flex flex-col gap-2">
              <Link
                href="/projetos"
                onClick={onClose}
                className="py-3 text-base font-medium border-b border-gray-100 transition-opacity hover:opacity-60"
                style={{ color: "var(--color-text)" }}
              >
                Projetos Realizados
              </Link>
              <Link
                href="/acompanhamento"
                onClick={onClose}
                className="py-3 text-base font-medium border-b border-gray-100 transition-opacity hover:opacity-60"
                style={{ color: "var(--color-text)" }}
              >
                Acompanhamento
              </Link>
              <Link
                href="/disponiveis"
                onClick={onClose}
                className="py-3 text-base font-medium border-b border-gray-100 transition-opacity hover:opacity-60"
                style={{ color: "var(--color-text)" }}
              >
                Projetos Disponíveis
              </Link>
              <Link
                href="/patrocinadores"
                onClick={onClose}
                className="mt-3 block text-center py-3 px-6 rounded-lg font-semibold text-base text-white transition-all duration-200 hover:opacity-90"
                style={{ backgroundColor: "var(--color-primary)" }}
              >
                Para Patrocinadores
              </Link>
            </nav>

            {/* CTAs */}
            {isAdmin && (
              <div className="px-6 py-6 border-t border-gray-100 flex flex-col gap-3">
                <Link
                  href="/admin"
                  onClick={onClose}
                  className="block w-full text-center py-3 px-6 rounded-lg font-semibold text-base transition-all duration-200"
                  style={{ backgroundColor: "var(--color-bg-alt)", color: "var(--color-text-secondary)" }}
                >
                  Admin
                </Link>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
