import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  FileText,
  GitFork,
  Users,
} from 'lucide-react'
import { DashboardLayout } from '../../components/DashboardLayout'
import { LoadingSkeleton } from '../../components/LoadingSkeleton'
import { StatusBadge, statusToBadge } from '../../components/StatusBadge'
import { apiRequest } from '../../lib/api'
import type { Submission } from '../../types'

interface OverviewData {
  kpis: {
    total_students: number
    total_submissions: number
    pending_assessments: number
    completed_assessments: number
    average_marks: number
    inconsistency_alerts: number
    viva_sessions: number
    passports_issued: number
    graph_nodes: number
    graph_edges: number
  }
  alerts: Array<{
    assessment_id: number
    submission_id: number
    submission_title: string
    student_id: number
    student_name: string
    course_code: string
    concept: string
    severity: string
    note: string
    source_title: string
  }>
  recent_submissions: Submission[]
  course_performance: Array<{ course: string; name: string; average: number; submissions: number }>
  by_category: Array<{ category: string; count: number }>
  concept_mastery: Array<{ concept: string; mastery: number }>
  trend: Array<{ month: string; evaluated: number; avg_score: number; consistency: number }>
  ai_status: { is_demo_mode: boolean; engine_label: string; disclaimer: string }
}

export function FacultyOverview() {
  const [data, setData] = useState<OverviewData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    apiRequest<OverviewData>('/dashboard/overview')
      .then(setData)
      .catch((err) => setError(err.message || 'Failed to load dashboard overview.'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <DashboardLayout
      role="faculty"
      title="Faculty Overview"
      subtitle="Monitor assessments, conceptual consistency indicators, and student progress across all courses."
    >
      {loading ? (
        <LoadingSkeleton />
      ) : error || !data ? (
        <div className="rounded-2xl border border-[#E08A7B]/40 bg-[#E08A7B]/10 p-6 text-sm text-[#F4B3A8]">
          {error || 'No dashboard data available.'}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Honest Demo Mode Banner */}
          {data.ai_status.is_demo_mode && (
            <div className="rounded-2xl border border-[#8EB8D8]/28 bg-[#162330]/75 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-[#C6D5DF] leading-relaxed">
                <strong className="text-[#8EB8D8] font-mono">DEMO MODE ACTIVE:</strong>{' '}
                {data.ai_status.disclaimer}
              </div>
              <Link to="/faculty/settings" className="text-xs font-mono text-[#D8B36A] hover:underline shrink-0">
                Configure AI Providers →
              </Link>
            </div>
          )}

          {/* KPI Widgets */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            {[
              { label: 'Total Students', value: data.kpis.total_students, icon: Users, accent: 'text-[#8EB8D8]' },
              { label: 'Total Submissions', value: data.kpis.total_submissions, icon: FileText, accent: 'text-[#F5F2E9]' },
              { label: 'Pending Review', value: data.kpis.pending_assessments, icon: Clock, accent: 'text-[#D8B36A]' },
              { label: 'Completed Reviews', value: data.kpis.completed_assessments, icon: CheckCircle2, accent: 'text-[#A9BDAA]' },
              { label: 'Average Marks', value: `${data.kpis.average_marks}%`, icon: Award, accent: 'text-[#D8B36A]' },
              { label: 'Review Indicators', value: data.kpis.inconsistency_alerts, icon: AlertTriangle, accent: 'text-[#E5C88B]' },
            ].map((k) => {
              const Icon = k.icon
              return (
                <div
                  key={k.label}
                  className="rounded-2xl bg-[#162330]/70 border border-[#A9BDAA]/14 p-4 flex flex-col justify-between hover:border-[#D8B36A]/35 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#A9BDAA]">{k.label}</span>
                    <Icon className={`w-4 h-4 ${k.accent}`} />
                  </div>
                  <div className="font-display text-2xl font-semibold text-[#F5F2E9] mt-2">{k.value}</div>
                </div>
              )
            })}
          </div>

          {/* Charts row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rounded-2xl bg-[#162330]/65 border border-[#A9BDAA]/14 p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#F5F2E9]">
                    Assessment Momentum &amp; Consistency
                  </h2>
                  <p className="text-xs text-[#A9BDAA]">Average rubric score (%) vs cross-submission coherence</p>
                </div>
                <span className="font-mono text-[11px] text-[#D8B36A]">Fall 2026</span>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.trend}>
                    <defs>
                      <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#D8B36A" stopOpacity={0.38} />
                        <stop offset="95%" stopColor="#D8B36A" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="consGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8EB8D8" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#8EB8D8" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(169,189,170,0.1)" />
                    <XAxis dataKey="month" stroke="#A9BDAA" fontSize={12} />
                    <YAxis domain={[50, 100]} stroke="#A9BDAA" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        background: '#0E1822',
                        border: '1px solid rgba(216,179,106,0.35)',
                        borderRadius: '12px',
                        color: '#F5F2E9',
                        fontSize: '12px',
                      }}
                    />
                    <Area type="monotone" dataKey="avg_score" name="Avg Score %" stroke="#D8B36A" strokeWidth={2} fill="url(#scoreGrad)" />
                    <Area type="monotone" dataKey="consistency" name="Consistency %" stroke="#8EB8D8" strokeWidth={2} fill="url(#consGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl bg-[#162330]/65 border border-[#A9BDAA]/14 p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#F5F2E9]">Course Average Performance</h2>
                  <p className="text-xs text-[#A9BDAA]">Mean rubric percentage by course code</p>
                </div>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.course_performance} barSize={36}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(169,189,170,0.1)" />
                    <XAxis dataKey="course" stroke="#A9BDAA" fontSize={12} />
                    <YAxis domain={[0, 100]} stroke="#A9BDAA" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        background: '#0E1822',
                        border: '1px solid rgba(169,189,170,0.28)',
                        borderRadius: '12px',
                        color: '#F5F2E9',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="average" name="Avg %" fill="#173C35" stroke="#A9BDAA" strokeWidth={1} radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Alerts + Graph Quick Action */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rounded-2xl bg-[#162330]/65 border border-[#A9BDAA]/14 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#F5F2E9]">
                    Conceptual Consistency Indicators
                  </h2>
                  <p className="text-xs text-[#A9BDAA]">
                    Supportive indicators for faculty dialogue — never automatic accusations.
                  </p>
                </div>
                <Link to="/faculty/graph" className="text-xs text-[#D8B36A] hover:underline flex items-center gap-1">
                  Open Graph <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {data.alerts.length === 0 ? (
                <p className="text-sm text-[#A9BDAA] py-4">No open consistency review indicators.</p>
              ) : (
                <div className="space-y-3">
                  {data.alerts.map((al, idx) => (
                    <div
                      key={`${al.assessment_id}-${idx}`}
                      className="rounded-xl bg-[#101A24]/85 border border-[#D8B36A]/28 p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <StatusBadge label="REVIEW INDICATOR" tone="amber" dot />
                          <span className="font-display text-sm font-medium text-[#F5F2E9]">{al.concept}</span>
                        </div>
                        <span className="font-mono text-xs text-[#A9BDAA]">{al.course_code}</span>
                      </div>
                      <p className="text-xs text-[#C4D0C9] leading-relaxed">{al.note}</p>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                        <span className="text-[#A9BDAA]">
                          Student: <strong className="text-[#F5F2E9]">{al.student_name}</strong> · Ref: {al.source_title}
                        </span>
                        <div className="flex items-center gap-3">
                          <Link
                            to={`/faculty/assessments/${al.submission_id}`}
                            className="text-[#8EB8D8] hover:underline"
                          >
                            Inspect Evidence
                          </Link>
                          <Link
                            to={`/faculty/viva?student=${al.student_id}&submission=${al.submission_id}`}
                            className="text-[#D8B36A] hover:underline"
                          >
                            Launch Micro-Viva →
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 rounded-2xl bg-gradient-to-br from-[#173C35]/75 to-[#101A24] border border-[#A9BDAA]/20 p-6 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-2xl bg-[#101A24] border border-[#D8B36A]/45 flex items-center justify-center text-[#D8B36A]">
                  <GitFork className="w-5 h-5" />
                </div>
                <h2 className="font-display text-xl font-semibold text-[#F5F2E9]">
                  Cross-Submission Knowledge Graph
                </h2>
                <p className="text-sm text-[#C4D3C8] leading-relaxed">
                  Explore <strong className="font-mono text-[#F5F2E9]">{data.kpis.graph_nodes}</strong> connected
                  nodes and <strong className="font-mono text-[#F5F2E9]">{data.kpis.graph_edges}</strong> verified
                  edges spanning exams, lab reports, code, viva transcripts, and reference texts.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 my-6">
                <div className="rounded-xl bg-[#101A24]/70 border border-[#A9BDAA]/15 p-3">
                  <div className="text-[11px] text-[#A9BDAA]">Viva Sessions</div>
                  <div className="font-mono text-xl font-semibold text-[#F5F2E9] mt-0.5">{data.kpis.viva_sessions}</div>
                </div>
                <div className="rounded-xl bg-[#101A24]/70 border border-[#A9BDAA]/15 p-3">
                  <div className="text-[11px] text-[#A9BDAA]">Passports Issued</div>
                  <div className="font-mono text-xl font-semibold text-[#D8B36A] mt-0.5">{data.kpis.passports_issued}</div>
                </div>
              </div>
              <Link
                to="/faculty/graph"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#D8B36A] px-5 py-2.5 text-sm font-semibold text-[#101A24] hover:bg-[#E5C88B] transition-colors"
              >
                Explore Interactive Graph
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Recent Submissions Table */}
          <div className="rounded-2xl bg-[#162330]/65 border border-[#A9BDAA]/14 overflow-hidden">
            <div className="px-5 py-4 border-b border-[#A9BDAA]/12 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#F5F2E9]">Recent Submissions</h2>
              <Link to="/faculty/submissions" className="text-xs text-[#D8B36A] hover:underline">
                View All →
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#101A24]/60 text-[11px] font-mono uppercase tracking-wider text-[#A9BDAA]">
                  <tr>
                    <th className="text-left px-5 py-3">Submission</th>
                    <th className="text-left px-4 py-3">Student</th>
                    <th className="text-left px-4 py-3">Course</th>
                    <th className="text-left px-4 py-3">Type</th>
                    <th className="text-left px-4 py-3">Score</th>
                    <th className="text-left px-4 py-3">Status</th>
                    <th className="text-right px-5 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#A9BDAA]/10">
                  {data.recent_submissions.map((s) => {
                    const badge = statusToBadge(s.status)
                    return (
                      <tr key={s.id} className="hover:bg-[#101A24]/45 transition-colors">
                        <td className="px-5 py-3 font-medium text-[#F5F2E9]">{s.title}</td>
                        <td className="px-4 py-3 text-[#C6D1CA]">{s.student_name}</td>
                        <td className="px-4 py-3 font-mono text-xs text-[#8EB8D8]">{s.course_code}</td>
                        <td className="px-4 py-3 capitalize text-xs text-[#A9BDAA]">{s.category}</td>
                        <td className="px-4 py-3 font-mono text-xs text-[#D8B36A]">
                          {s.score !== null && s.max_score !== null ? `${s.score.toFixed(1)}/${s.max_score.toFixed(0)}` : '—'}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge label={badge.label} tone={badge.tone} dot />
                        </td>
                        <td className="px-5 py-3 text-right">
                          <Link
                            to={`/faculty/assessments/${s.id}`}
                            className="text-xs font-medium text-[#D8B36A] hover:underline"
                          >
                            Review →
                          </Link>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
