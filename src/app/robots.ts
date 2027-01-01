import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/projetos', '/projetos/', '/disponiveis'],
        disallow: ['/admin', '/admin/', '/acompanhamento', '/acompanhamento/', '/login', '/redefinir-senha', '/auth'],
      },
    ],
  }
}
