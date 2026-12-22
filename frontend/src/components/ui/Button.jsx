export default function Button({
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  ...props
}) {
  const variants = {
    primary:
      'bg-[#2563EB] text-white border border-transparent hover:bg-[#1D4ED8] focus-visible:ring-[#2563EB]',
    secondary:
      'bg-white text-[#142B4A] border border-[#E2E8F0] hover:bg-[#F8FAFC] hover:border-[#CBD5E1] focus-visible:ring-[#2563EB]',
    success:
      'bg-[#0F9D8A] text-white border border-transparent hover:bg-[#0d8575] focus-visible:ring-[#0F9D8A]',
    danger:
      'bg-[#DC2626] text-white border border-transparent hover:bg-[#b91c1c] focus-visible:ring-[#DC2626]',
    dangerOutline:
      'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA] hover:bg-[#FEE2E2] focus-visible:ring-[#DC2626]',
    ghost:
      'bg-transparent text-[#64748B] border border-transparent hover:bg-[#F1F5F9] hover:text-[#142B4A] focus-visible:ring-[#2563EB]',
  }

  const sizes = {
    sm: 'h-8 px-3 text-xs rounded-[8px]',
    md: 'h-10 px-[18px] text-[14px] rounded-[8px]',
    lg: 'h-11 px-5 text-[14px] rounded-[8px]',
    icon: 'h-9 w-9 p-0 rounded-[8px]',
  }

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex shrink-0 items-center justify-center gap-2 font-semibold whitespace-nowrap transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${variants[variant] ?? variants.primary} ${sizes[size] ?? sizes.md} ${className}`}
      {...props}
    >
      {loading && (
        <span
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent"
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  )
}
