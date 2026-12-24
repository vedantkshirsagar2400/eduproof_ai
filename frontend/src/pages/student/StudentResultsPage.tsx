import { useEffect, useState } from 'react'
import { MessageSquare } from 'lucide-react'
import { DashboardLayout } from '../../components/DashboardLayout'
import { LoadingSkeleton } from '../../components/LoadingSkeleton'
import { EmptyState } from '../../components/EmptyState'
import { apiRequest } from '../../lib/api'
import type { StudentPortalPayload } from './StudentOverview'

export function StudentResultsPage() {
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
      title="Results & Question-Wise Feedback"
      subtitle="Transparent criterion breakdowns and educator comments for your released submissions."
    >
      {loading || !data ? (
        <LoadingSkeleton rows={4} />
      ) : data.results.length === 0 ? (
        <EmptyState
          title="No released results yet"
          description="Your faculty will publish rubric feedback here once reviews are complete."
        />
      ) : (
        <div className="space-y-5">
          {data.results.map((r) => (
            <div key={r.submission_id} className="rounded-2xl bg-[#162330]/70 border border-[#A9BDAA]/15 p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#A9BDAA]/12">
                <div>
                  <div className="font-mono text-xs text-[#8EB8D8]">{r.course_code} · {r.category.toUpperCase()}</div>
                  <h2 className="font-display text-xl font-semibold text-[#F5F2E9] mt-0.5">{r.title}</h2>
                </div>
                <div className="text-right">
                  <div className="font-mono text-2xl font-semibold text-[#D8B36A]">
                    {r.total_score.toFixed(1)} <span className="text-sm text-[#A9BDAA]">/ {r.max_score.toFixed(0)}</span>
                  </div>
                  <div className="font-mono text-xs text-[#A9BDAA]">{r.percentage}%</div>
                </div>
              </div>

              {r.faculty_comment && (
                <div className="rounded-xl bg-[#173C35]/40 border border-[#A9BDAA]/25 p-4 flex items-start gap-2.5">
                  <MessageSquare className="w-4 h-4 text-[#D8B36A] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-mono text-[10px] uppercase text-[#A9BDAA]">Faculty Comment</div>
                    <p className="text-sm text-[#F5F2E9] mt-0.5 leading-relaxed">{r.faculty_comment}</p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {r.criterion_scores.map((c) => (
                  <div key={c.id} className="rounded-xl bg-[#101A24]/85 border border-[#A9BDAA]/12 p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-display font-semibold text-[#F5F2E9]">{c.criterion_name}</span>
                      <span className="font-mono text-xs text-[#D8B36A]">{c.final_score.toFixed(1)}/{c.max_marks}</span>
                    </div>
                    <p className="text-[11.5px] text-[#A9BDAA] leading-relaxed">{c.feedback}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  )
}
