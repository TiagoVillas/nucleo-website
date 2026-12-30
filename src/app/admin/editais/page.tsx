import EditaisPagina from '@/components/admin/editais/EditaisPagina'

export default function EditaisPage() {
  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, color: '#1a1a1a', marginBottom: 4 }}>Editais de prefeituras</h1>
      <p style={{ fontSize: 13, color: '#777', marginBottom: 16 }}>
        Contratações abertas no estado de São Paulo que batem com as palavras-chave · fonte: PNCP
      </p>
      <EditaisPagina />
    </div>
  )
}
