export function DashboardSkeleton({ cards = 4 }: { cards?: number }) {
  return (
    <div className="space-y-6 animate-pulse" aria-label="Loading dashboard">
      <div
        className={`grid grid-cols-2 lg:grid-cols-${Math.min(
          cards,
          5
        )} gap-4`}
      >
        {Array.from({ length: cards }).map((_, i) => (
          <div
            key={i}
            className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="h-3 w-24 bg-slate-200 rounded" />
              <div className="h-9 w-9 bg-slate-100 rounded-xl" />
            </div>
            <div className="h-7 w-16 bg-slate-200 rounded-lg" />
          </div>
        ))}
      </div>
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
        <div className="h-4 w-48 bg-slate-200 rounded" />
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-12 bg-slate-100 rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="p-5 space-y-3 animate-pulse" aria-label="Loading table">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="flex items-center justify-between gap-4 p-3 rounded-xl bg-slate-50 border border-slate-100"
        >
          <div className="space-y-2 flex-1">
            <div className="h-3.5 w-32 bg-slate-200 rounded" />
            <div className="h-3 w-64 bg-slate-200/70 rounded" />
          </div>
          <div className="h-6 w-20 bg-slate-200 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div
      className="grid lg:grid-cols-12 gap-6 animate-pulse"
      aria-label="Loading details"
    >
      <div className="lg:col-span-7 space-y-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
          <div className="h-5 w-28 bg-slate-200 rounded" />
          <div className="h-7 w-3/4 bg-slate-200 rounded" />
          <div className="h-24 w-full bg-slate-100 rounded-xl" />
        </div>
        <div className="bg-white rounded-2xl p-6 border border-slate-200 h-64" />
      </div>
      <div className="lg:col-span-5 space-y-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-200 h-56" />
        <div className="bg-white rounded-2xl p-6 border border-slate-200 h-56" />
      </div>
    </div>
  );
}
