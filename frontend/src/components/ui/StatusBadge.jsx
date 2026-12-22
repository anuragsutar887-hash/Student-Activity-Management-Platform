import { CheckCircle2, Clock3, Eye, FileEdit, XCircle } from 'lucide-react'

const badgeConfig = {
  Verified: {
    className: 'bg-[#ECFDF5] text-[#0F9D8A]',
    iconClass: 'text-[#0F9D8A]',
    label: 'Verified',
    Icon: CheckCircle2,
  },
  Approved: {
    className: 'bg-[#ECFDF5] text-[#0F9D8A]',
    iconClass: 'text-[#0F9D8A]',
    label: 'Approved',
    Icon: CheckCircle2,
  },
  Active: {
    className: 'bg-[#ECFDF5] text-[#0F9D8A]',
    iconClass: 'text-[#0F9D8A]',
    label: 'Active',
    Icon: CheckCircle2,
  },
  Pending: {
    className: 'bg-[#FFFBEB] text-[#B45309]',
    iconClass: 'text-[#B45309]',
    label: 'Pending',
    Icon: Clock3,
  },
  'Under Review': {
    className: 'bg-[#EFF6FF] text-[#2563EB]',
    iconClass: 'text-[#2563EB]',
    label: 'Under Review',
    Icon: Eye,
  },
  Rejected: {
    className: 'bg-[#FEF2F2] text-[#DC2626]',
    iconClass: 'text-[#DC2626]',
    label: 'Rejected',
    Icon: XCircle,
  },
  Inactive: {
    className: 'bg-[#F1F5F9] text-[#64748B]',
    iconClass: 'text-[#64748B]',
    label: 'Inactive',
    Icon: FileEdit,
  },
  Draft: {
    className: 'bg-[#F1F5F9] text-[#64748B]',
    iconClass: 'text-[#64748B]',
    label: 'Draft',
    Icon: FileEdit,
  },
}

export default function StatusBadge({ status = 'Draft', showIcon = true, iconOnly = false, size = 'sm', label }) {
  const config = badgeConfig[status] ?? badgeConfig.Draft
  const { Icon, className, iconClass } = config
  const displayText = label || config.label || status

  if (iconOnly) {
    return (
      <span
        title={displayText}
        className={`inline-flex items-center justify-center rounded-full p-1 ${className}`}
      >
        <Icon size={size === 'sm' ? 14 : 16} className={iconClass} />
        <span className="sr-only">{displayText}</span>
      </span>
    )
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold leading-none whitespace-nowrap ${className}`}
    >
      {showIcon && <Icon size={13} className={`shrink-0 ${iconClass}`} />}
      {displayText}
    </span>
  )
}
