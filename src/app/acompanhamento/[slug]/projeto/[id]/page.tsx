import { notFound } from 'next/navigation'
import { getPublicInstance } from '@/app/actions/public-access'
import PublicInstanceView from '@/components/acompanhamento/PublicInstanceView'

export const metadata = {
  title: 'Projeto — Núcleo Cultural',
  robots: { index: false, follow: false },
}

// Sem isso a rota on-demand fica no full route cache até o próximo deploy.
export const revalidate = 3600

export default async function PublicInstancePage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>
}) {
  const { slug, id } = await params
  const data = await getPublicInstance(slug, id)
  if (!data) notFound()

  return <PublicInstanceView backHref={`/acompanhamento/${slug}`} data={data} />
}
