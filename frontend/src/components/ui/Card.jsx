export default function Card({
  title,
  value,
  description,
  Icon,
  iconClass = 'bg-[#EFF6FF] text-[#2563EB]',
  trend,
  className = '',
}) {
  return (
    <article
      className={`rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-[0_2px_12px_rgba(20,43,74,0.05)] transition-all duration-150 hover:border-[#CBD5E1] hover:shadow-[0_6px_20px_rgba(20,43,74,0.08)] ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium text-[#64748B]">{title}</p>
          <p className="mt-2 font-heading text-[28px] sm:text-[30px] font-bold leading-none tracking-tight text-[#142B4A]">
            {value}
          </p>
        </div>
        {Icon && (
          <span
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] ${iconClass}`}
            aria-hidden="true"
          >
            <Icon size={21} strokeWidth={1.9} />
          </span>
        )}
      </div>
      {(description || trend) && (
        <div className="mt-3 flex items-center justify-between gap-2 text-[12px] font-medium text-[#64748B]">
          <span className="truncate">{description}</span>
          {trend && <span className="shrink-0">{trend}</span>}
        </div>
      )}
    </article>
  )
}
