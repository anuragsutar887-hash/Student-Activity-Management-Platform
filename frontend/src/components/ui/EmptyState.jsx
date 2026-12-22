export default function EmptyState({ Icon, title, description, action, className = '' }) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-[12px] border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-6 py-12 text-center ${className}`}
    >
      {Icon && (
        <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#EFF6FF] text-[#2563EB]">
          <Icon size={28} strokeWidth={1.6} />
        </span>
      )}
      <h3 className="font-heading text-[16px] font-semibold text-[#142B4A]">{title}</h3>
      {description && (
        <p className="mt-1 max-w-sm text-[13px] text-[#64748B]">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
