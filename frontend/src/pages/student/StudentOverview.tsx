import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Award, CheckCircle2, ClipboardCheck, FileCheck2, TrendingUp } from 'lucide-react'
import { DashboardLayout } from '../../components/DashboardLayout'
import { LoadingSkeleton } from '../../components/LoadingSkeleton'
import { apiRequest } from '../../lib/api'

export interface StudentPortalPayload {
  student: { full_name: string; student_id_code?: string; department: string }
  summary: {
    total_submissions: number
    released_assessments: number
    average_score: number
    learning_gaps_count: number
    available_passports: number
  }
  results: Array<{
    submission_id: number
    title: string
    category: string
    course_code: string
    course_name: string
    submitted_at: string
    total_score: number
    max_score: number
    percentage: number
    summary_feedback: string
    faculty_comment: string
    criterion_scores: Array<{ id: number; criterion_name: string; final_score: number; max_marks: number; feedback: string }>
    questions: Array<{ id: string; question: string; score: number; max_score: number; rationale: string }>
  }>
  pending_submissions: Array<{ id: number; title: string; course_code: string; category: string; status: string }>
  learning_gaps: Array<{ concept: string; status: string; priority: string; recommendation: string; course_code: string; submission_title: string }>
  mastery: Array<{ concept: string; mastery: number; description: string }>
  score_trend: Array<{ assessment: string; score: number; course: string }>
  passports: Array<{ id: number; passport_code: string; title: string; course_code: string; faculty_comments: string; generated_at: string; download_url: string }>
}

export function StudentOverview() {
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
      title="Student Learning Portal"
      subtitle="Track released assessment feedback, concept mastery, and permitted Evidence Passports."
    >
      {loading || !data ? (
        <LoadingSkeleton rows={4} />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Average Score', value: `${data.summary.average_score}%`, icon: Award, accent: 'text-[#D8B36A]' },
              { label: 'Released Results', value: data.summary.released_assessments, icon: ClipboardCheck, accent: 'text-[#A9BDAA]' },
              { label: 'Focus Areas', value: data.summary.learning_gaps_count, icon: TrendingUp, accent: 'text-[#8EB8D8]' },
              { label: 'Evidence Passports', value: data.summary.available_passports, icon: FileCheck2, accent: 'text-[#D8B36A]' },
            ].map((k) => {
              const Icon = k.icon
              return (
                <div key={k.label} className="rounded-2xl bg-[#162330]/70 border border-[#A9BDAA]/15 p-5">
                  <div className="flex items-center justify-between text-xs text-[#A9BDAA]">
                    <span>{k.label}</span>
                    <Icon className={`w-4 h-4 ${k.accent}`} />
                  </div>
                  <div className="font-display text-3xl font-semibold text-[#F5F2E9] mt-2">{k.value}</div>
                </div>
              )
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rounded-2xl bg-[#162330]/65 border border-[#A9BDAA]/14 p-5">
              <h2 className="font-display text-base font-semibold text-[#F5F2E9] mb-1">Academic Progress</h2>
              <p className="text-xs text-[#A9BDAA] mb-4">Percentage across released coursework</p>
              {data.score_trend.length === 0 ? (
                <p className="text-sm text-[#A9BDAA] py-12 text-center">Released assessments will appear here.</p>
              ) : (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.score_trend}>
                      <defs>
                        <linearGradient id="stScore" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#D8B36A" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#D8B36A" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(169,189,170,0.1)" />
                      <XAxis dataKey="assessment" stroke="#A9BDAA" fontSize={11} />
                      <YAxis domain={[0, 100]} stroke="#A9BDAA" fontSize={11} />
                      <Tooltip
                        contentStyle={{ background: '#0E1822', border: '1px solid rgba(216,179,106,0.35)', borderRadius: '10px', fontSize: '12px' }}
                      />
                      <Area type="monotone" dataKey="score" name="Score %" stroke="#D8B36A" strokeWidth={2} fill="url(#stScore)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 rounded-2xl bg-[#162330]/65 border border-[#A9BDAA]/14 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#F5F2E9]">Concept Mastery</h2>
                <Link to="/student/gaps" className="text-xs text-[#D8B36A] hover:underline">Learning Plan →</Link>
              </div>
              {data.mastery.length === 0 ? (
                <p className="text-xs text-[#A9BDAA]">Concept mastery updates as work is reviewed.</p>
              ) : (
                <div className="space-y-3">
                  {data.mastery.map((m) => (
                    <div key={m.concept} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-[#F5F2E9]">{m.concept}</span>
                        <span className="font-mono text-[#D8B36A]">{m.mastery}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-[#101A24] overflow-hidden">
                        <div className="h-full rounded-full bg-gradient-to-r from-[#173C35] to-[#A9BDAA]" style={{ width: `${m.mastery}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl bg-[#162330]/65 border border-[#A9BDAA]/14 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#F5F2E9]">Recent Released Feedback</h2>
              <Link to="/student/results" className="text-xs text-[#D8B36A] hover:underline">View All →</Link>
            </div>
            {data.results.length === 0 ? (
              <p className="text-sm text-[#A9BDAA]">No assessments have been released yet.</p>
            ) : (
              data.results.slice(0, 3).map((r) => (
                <div key={r.submission_id} className="rounded-xl bg-[#101A24]/80 border border-[#A9BDAA]/12 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#A9BDAA]" />
                      <span className="font-medium text-sm text-[#F5F2E9]">{r.title}</span>
                      <span className="font-mono text-xs text-[#8EB8D8]">{r.course_code}</span>
                    </div>
                    {r.faculty_comment && (
                      <p className="text-xs text-[#A9BDAA] mt-1">Faculty: “{r.faculty_comment}”</p>
                    )}
                  </div>
                  <div className="font-mono text-base font-semibold text-[#D8B36A]">
                    {r.total_score.toFixed(1)}/{r.max_score.toFixed(0)} ({r.percentage}%)
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
