import { notFound } from 'next/navigation'
import { getPublicInstance } from '@/app/actions/public-access'
import PublicInstanceView from './PublicInstanceView'

export const metadata = {
  title: 'Projeto — Núcleo Cultural',
  robots: { index: false, follow: false },
}

export default async function PublicInstancePage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>
}) {
  const { slug, id } = await params
  const data = await getPublicInstance(slug, id)
  if (!data) notFound()

  return <PublicInstanceView slug={slug} data={data} />
}
