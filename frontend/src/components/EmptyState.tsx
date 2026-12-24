import React from 'react'
import { FolderOpen } from 'lucide-react'

interface EmptyStateProps {
  title: string
  description: string
  action?: React.ReactNode
  icon?: React.ReactNode
}

export function EmptyState({ title, description, action, icon }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6 rounded-2xl border border-dashed border-[#A9BDAA]/22 bg-[#162330]/35">
      <div className="w-12 h-12 rounded-2xl bg-[#173C35]/50 border border-[#A9BDAA]/25 flex items-center justify-center text-[#D8B36A] mb-4">
        {icon || <FolderOpen className="w-5 h-5" />}
      </div>
      <h3 className="font-display text-lg font-medium text-[#F5F2E9]">{title}</h3>
      <p className="text-sm text-[#A9BDAA] max-w-md mt-1.5 leading-relaxed">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
