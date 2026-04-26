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
  params: Promise<{ token: string; id: string }>
}) {
  const { token, id } = await params
  const data = await getPublicInstance(token, id)
  if (!data) notFound()

  return <PublicInstanceView token={token} data={data} />
}
