import { notFound } from 'next/navigation'
import { getPublicInstanceById } from '@/app/actions/public-access'
import PublicInstanceView from '@/components/acompanhamento/PublicInstanceView'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Projeto em Acompanhamento | Núcleo Cultural',
  description:
    'Veja o impacto deste projeto — apresentações realizadas, pessoas alcançadas, e o trabalho em parceria com clientes e patrocinadores.',
  robots: { index: true, follow: true },
}

export default async function PublicInstancePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const data = await getPublicInstanceById(id)
  if (!data) notFound()

  return <PublicInstanceView backHref="/acompanhamento" data={data} />
}
