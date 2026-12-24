import { useEffect, useState } from 'react'
import { Download, FileCheck2 } from 'lucide-react'
import { DashboardLayout } from '../../components/DashboardLayout'
import { LoadingSkeleton } from '../../components/LoadingSkeleton'
import { EmptyState } from '../../components/EmptyState'
import { apiRequest, buildAuthenticatedUrl } from '../../lib/api'
import type { StudentPortalPayload } from './StudentOverview'

export function StudentPassportsPage() {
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
      title="Permitted Evidence Passports"
      subtitle="Download official PDF summaries shared by your faculty."
    >
      {loading || !data ? (
        <LoadingSkeleton rows={3} />
      ) : data.passports.length === 0 ? (
        <EmptyState
          title="No shared passports yet"
          description="When faculty publish an Evidence Passport for your work, it will be downloadable right here."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {data.passports.map((p) => (
            <div key={p.id} className="rounded-2xl bg-[#F5F2E9] text-[#101A24] border border-[#D8B36A]/40 p-6 space-y-4 shadow-soft">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-widest text-[#173C35] font-semibold flex items-center gap-1.5">
                    <FileCheck2 className="w-3.5 h-3.5" /> Evidence Passport
                  </div>
                  <h3 className="font-display text-lg font-semibold mt-1">{p.title}</h3>
                </div>
                <span className="font-mono text-xs px-2.5 py-1 rounded bg-[#101A24] text-[#D8B36A]">
                  {p.passport_code}
                </span>
              </div>
              <p className="text-sm text-[#252D32]/80 leading-relaxed">
                {p.faculty_comments || 'Verified academic assessment summary issued by faculty.'}
              </p>
              <div className="flex items-center justify-between pt-3 border-t border-[#101A24]/10">
                <span className="font-mono text-xs text-[#252D32]/65">
                  {p.course_code} · Issued {p.generated_at.slice(0, 10)}
                </span>
                <a
                  href={buildAuthenticatedUrl(p.download_url)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#101A24] px-4 py-2 text-xs font-semibold text-[#F5F2E9] hover:bg-[#173C35] transition-colors"
                >
                  <Download className="w-3.5 h-3.5" /> Download PDF
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  )
}
