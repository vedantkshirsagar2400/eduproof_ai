import { useEffect, useState } from 'react'
import { CheckCircle2, TrendingUp } from 'lucide-react'
import { DashboardLayout } from '../../components/DashboardLayout'
import { LoadingSkeleton } from '../../components/LoadingSkeleton'
import { StatusBadge } from '../../components/StatusBadge'
import { apiRequest } from '../../lib/api'
import type { StudentPortalPayload } from './StudentOverview'

export function StudentGapsPage() {
  const [data, setData] = useState<StudentPortalPayload | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiRequest<StudentPortalPayload>('/student/portal')
      .then(setData)
      .finally(() => setLoading(false))
  }, [])

  return (
    <DashboardLayout
      role="student"
      title="Learning Gaps & Study Focus"
      subtitle="Constructive recommendations generated from your rubric criterion breakdown."
    >
      {loading || !data ? (
        <LoadingSkeleton rows={4} />
      ) : data.learning_gaps.length === 0 ? (
        <div className="rounded-2xl bg-[#173C35]/40 border border-[#A9BDAA]/25 p-10 text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-[#A9BDAA] mx-auto" />
          <h3 className="font-display text-lg font-semibold text-[#F5F2E9]">Strong Concept Alignment</h3>
          <p className="text-sm text-[#C6D5CA]">No priority learning gaps are currently flagged across your released coursework.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.learning_gaps.map((g, idx) => (
            <div key={idx} className="rounded-2xl bg-[#162330]/70 border border-[#A9BDAA]/15 p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[#D8B36A]">
                  <TrendingUp className="w-4 h-4" />
                  <span className="font-display text-base font-semibold text-[#F5F2E9]">{g.concept}</span>
                </div>
                <StatusBadge label={g.status.toUpperCase()} tone={g.priority === 'high' ? 'amber' : 'blue'} />
              </div>
              <p className="text-xs font-mono text-[#8EB8D8]">{g.course_code} · {g.submission_title}</p>
              <p className="text-sm text-[#C6D1CA] leading-relaxed">{g.recommendation}</p>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  )
}
