export default function DashboardLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="h-8 w-48 animate-pulse rounded bg-sand" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-32 animate-pulse rounded-2xl border border-line bg-card" />
        ))}
      </div>
      <div className="h-48 animate-pulse rounded-2xl border border-line bg-card" />
    </div>
  );
}
