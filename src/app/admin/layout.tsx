import AdminSidebar from '@/components/admin/AdminSidebar'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <AdminSidebar />
      <main style={{ flex: 1, background: '#f8f9fa', padding: 24, overflowY: 'auto' }}>
        {children}
      </main>
    </div>
  )
}
