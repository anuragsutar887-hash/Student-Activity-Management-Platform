export default function Card({ title, value, description, Icon, iconClass = 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300' }) {
  return (
    <article className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm transition-all hover:shadow-md sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">{value}</p>
        </div>
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11 ${iconClass}`} aria-hidden="true">
          <Icon size={20} strokeWidth={1.9} />
        </span>
      </div>
      {description && <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">{description}</p>}
    </article>
  )
}
