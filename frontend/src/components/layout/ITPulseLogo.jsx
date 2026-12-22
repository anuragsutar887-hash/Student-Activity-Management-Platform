import logoSrc from '../../assets/it-pulse-logo.png'

export default function ITPulseLogo({ size = 40, className = '', shape = 'rounded', variant = 'light' }) {
  const isCircle = shape === 'circle'
  const isDarkSurface = variant === 'dark'
  const shapeClass = isCircle ? 'rounded-full' : 'rounded-[10px]'
  const surfaceClass = isDarkSurface
    ? 'bg-white border border-white/20 shadow-sm'
    : 'bg-[#142B4A] border border-[#E2E8F0] shadow-xs'

  return (
    <div
      style={{ width: `${size}px`, height: `${size}px` }}
      className={`relative shrink-0 overflow-hidden flex items-center justify-center transition-all duration-150 ${shapeClass} ${surfaceClass} ${className}`}
    >
      <img
        src={logoSrc}
        alt="ITVERTEX Logo"
        width={size}
        height={size}
        className="h-full w-full object-contain p-1 select-none pointer-events-none"
        loading="eager"
      />
    </div>
  )
}
