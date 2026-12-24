export function LoadingSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 rounded-2xl border border-[#A9BDAA]/12 skeleton-shimmer" />
        ))}
      </div>
      <div className="rounded-2xl border border-[#A9BDAA]/12 p-5 space-y-3 bg-[#162330]/40">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-10 rounded-lg skeleton-shimmer" />
        ))}
      </div>
    </div>
  )
}
