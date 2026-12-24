interface LogoProps {
  variant?: 'light' | 'dark'
  showSubtitle?: boolean
  size?: 'sm' | 'md'
}

export function Logo({ variant = 'light', showSubtitle = false, size = 'md' }: LogoProps) {
  const textColor = variant === 'light' ? 'text-[#F5F2E9]' : 'text-[#101A24]'
  const subColor = variant === 'light' ? 'text-[#A9BDAA]' : 'text-[#252D32]/70'
  const dim = size === 'sm' ? 'w-8 h-8' : 'w-9 h-9'

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`${dim} rounded-xl bg-gradient-to-br from-[#173C35] to-[#101A24] border border-[#D8B36A]/45 flex items-center justify-center shadow-sm shrink-0`}
      >
        <svg viewBox="0 0 32 32" className="w-5 h-5" fill="none" aria-hidden="true">
          <path
            d="M8 21L16 8L24 21H8Z"
            stroke="#A9BDAA"
            strokeWidth="1.5"
            strokeLinejoin="round"
            opacity="0.7"
          />
          <path d="M16 8V21" stroke="#D8B36A" strokeWidth="1.5" opacity="0.85" />
          <circle cx="16" cy="8" r="2.6" fill="#D8B36A" />
          <circle cx="8" cy="21" r="2.3" fill="#8EB8D8" />
          <circle cx="24" cy="21" r="2.3" fill="#A9BDAA" />
          <circle cx="16" cy="21" r="2.2" fill="#F5F2E9" />
        </svg>
      </div>
      <div className="leading-tight">
        <div className={`font-display font-semibold tracking-tight ${size === 'sm' ? 'text-base' : 'text-[17px]'} ${textColor}`}>
          EduProof <span className="text-[#D8B36A]">AI</span>
        </div>
        {showSubtitle && (
          <div className={`text-[10px] font-mono uppercase tracking-[0.14em] ${subColor}`}>
            Explainable Assessment
          </div>
        )}
      </div>
    </div>
  )
}
