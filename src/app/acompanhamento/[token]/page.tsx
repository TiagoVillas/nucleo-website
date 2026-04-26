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
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  const data = await getPublicDashboard(token)
  if (!data) notFound()

  return <PublicDashboardView token={token} data={data} />
}
