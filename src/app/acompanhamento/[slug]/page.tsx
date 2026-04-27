import { notFound } from 'next/navigation'
import { getPublicDashboard } from '@/app/actions/public-access'
import PublicDashboardView from './PublicDashboardView'

export const metadata = {
  title: 'Acompanhamento — Núcleo Cultural',
  robots: { index: false, follow: false },
}

export default async function PublicDashboardPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const data = await getPublicDashboard(slug)
  if (!data) notFound()

  return <PublicDashboardView slug={slug} data={data} />
}
