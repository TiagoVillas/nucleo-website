export default function ProjetoPage({ params }: { params: { slug: string } }) {
  return <div>Projeto: {params.slug}</div>
}
