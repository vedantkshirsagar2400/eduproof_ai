interface StatusBadgeProps {
  label: string
  tone?: 'gold' | 'sage' | 'blue' | 'amber' | 'neutral' | 'green'
  dot?: boolean
}

export function StatusBadge({ label, tone = 'neutral', dot = false }: StatusBadgeProps) {
  const styles: Record<string, string> = {
    gold: 'bg-[#D8B36A]/15 text-[#E5C88B] border-[#D8B36A]/35',
    sage: 'bg-[#A9BDAA]/15 text-[#A9BDAA] border-[#A9BDAA]/30',
    green: 'bg-[#173C35]/70 text-[#B8D4B9] border-[#A9BDAA]/35',
    blue: 'bg-[#8EB8D8]/15 text-[#8EB8D8] border-[#8EB8D8]/35',
    amber: 'bg-[#D8B36A]/18 text-[#F0D395] border-[#D8B36A]/45',
    neutral: 'bg-[#252D32]/70 text-[#D4D9DC] border-[#A9BDAA]/18',
  }
  const dotColors: Record<string, string> = {
    gold: 'bg-[#D8B36A]',
    sage: 'bg-[#A9BDAA]',
    green: 'bg-[#8FBE92]',
    blue: 'bg-[#8EB8D8]',
    amber: 'bg-[#E5B85C]',
    neutral: 'bg-[#94A3B0]',
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-medium font-sans tabular-nums tracking-[0.02em] whitespace-nowrap ${styles[tone]}`}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full ${dotColors[tone]}`} />}
      {label}
    </span>
  )
}

export function statusToBadge(status: string): { label: string; tone: StatusBadgeProps['tone'] } {
  const s = (status || '').toLowerCase()
  if (s === 'reviewed' || s === 'approved' || s === 'completed') {
    return { label: s.replace('_', ' ').toUpperCase(), tone: 'green' }
  }
  if (s === 'released') {
    return { label: 'RELEASED', tone: 'sage' }
  }
  if (s === 'flagged_indicator' || s === 'needs review' || s === 'review') {
    return { label: 'REVIEW INDICATOR', tone: 'amber' }
  }
  if (s === 'pending_review' || s === 'ai_draft' || s === 'in_progress') {
    return { label: s.replace('_', ' ').toUpperCase(), tone: 'blue' }
  }
  return { label: (s || 'UPLOADED').replace('_', ' ').toUpperCase(), tone: 'neutral' }
}
