export function Skeleton({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-[8px] bg-[#E2E8F0]/70 ${className}`}
    />
  )
}

export function CardSkeleton() {
  return (
    <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-[0_2px_12px_rgba(20,43,74,0.05)]">
      <div className="flex items-start justify-between">
        <div className="space-y-3">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-8 w-16" />
        </div>
        <Skeleton className="h-11 w-11 rounded-[10px]" />
      </div>
      <Skeleton className="mt-3 h-3 w-32" />
    </div>
  )
}

export function TableSkeleton({ rows = 5, cols = 5 }) {
  return (
    <div className="overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-white">
      <div className="h-11 border-b border-[#E2E8F0] bg-[#F8FAFC]" />
      <div className="divide-y divide-[#E2E8F0]">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div key={rIdx} className="flex items-center gap-4 px-4 py-4">
            {Array.from({ length: cols }).map((_, cIdx) => (
              <Skeleton key={cIdx} className={`h-4 ${cIdx === 0 ? 'w-40' : 'flex-1'}`} />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
