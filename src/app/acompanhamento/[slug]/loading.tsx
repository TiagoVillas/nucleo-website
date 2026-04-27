export default function Loading() {
  return (
    <div
      className="min-h-[calc(100vh-64px)]"
      style={{ backgroundColor: 'var(--color-bg-alt)' }}
    >
      <div className="max-w-5xl mx-auto px-6 py-12">
        <div className="mb-10">
          <div className="h-9 w-72 rounded bg-gray-200 animate-pulse mb-2" />
          <div className="h-4 w-96 rounded bg-gray-100 animate-pulse" />
        </div>
        <div className="h-3 w-40 rounded bg-gray-200 animate-pulse mb-6" />
        <div className="flex flex-col gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="bg-white rounded-xl border overflow-hidden flex"
              style={{ borderColor: '#eeeeee', minHeight: 120 }}
            >
              <div
                className="shrink-0 bg-gray-100 animate-pulse"
                style={{ width: '35%', minWidth: 120, maxWidth: 200 }}
              />
              <div className="flex flex-col justify-between p-4 flex-1 min-w-0 gap-3">
                <div>
                  <div className="h-4 w-20 rounded-full bg-gray-200 animate-pulse mb-2" />
                  <div className="h-5 w-3/4 rounded bg-gray-200 animate-pulse mb-2" />
                  <div className="h-3 w-full rounded bg-gray-100 animate-pulse" />
                </div>
                <div className="flex gap-2">
                  <div className="h-5 w-32 rounded-full bg-gray-100 animate-pulse" />
                  <div className="h-5 w-28 rounded-full bg-gray-100 animate-pulse" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
