export default function Loading() {
  return (
    <main style={{ backgroundColor: 'var(--color-bg)' }}>
      <section
        className="py-16 px-6"
        style={{
          background:
            'linear-gradient(160deg, var(--color-primary-light) 0%, var(--color-bg) 60%)',
        }}
      >
        <div className="max-w-5xl mx-auto">
          <div className="h-3 w-24 rounded bg-gray-200 animate-pulse mb-3" />
          <div className="h-10 md:h-12 w-72 rounded bg-gray-200 animate-pulse mb-4" />
          <div className="h-5 w-full max-w-xl rounded bg-gray-100 animate-pulse" />
        </div>
      </section>
      <section className="pt-12">
        <div className="max-w-7xl mx-auto px-4 pb-24">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="rounded-2xl border overflow-hidden"
                style={{ borderColor: '#e5e7eb' }}
              >
                <div className="bg-gray-100 animate-pulse" style={{ aspectRatio: '4/3' }} />
                <div className="p-5">
                  <div className="h-4 w-3/4 rounded bg-gray-200 animate-pulse mb-3" />
                  <div className="h-3 w-full rounded bg-gray-100 animate-pulse mb-2" />
                  <div className="h-3 w-2/3 rounded bg-gray-100 animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}
