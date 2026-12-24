import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search, UserPlus, X } from 'lucide-react'
import { DashboardLayout } from '../../components/DashboardLayout'
import { LoadingSkeleton } from '../../components/LoadingSkeleton'
import { StatusBadge, statusToBadge } from '../../components/StatusBadge'
import { EmptyState } from '../../components/EmptyState'
import { apiRequest } from '../../lib/api'
import { useToast } from '../../lib/toast'
import type { Course, PassportReport, StudentSummaryRow, Submission, VivaSession } from '../../types'

export function StudentsPage() {
  const { notify } = useToast()
  const [students, setStudents] = useState<StudentSummaryRow[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [courseFilter, setCourseFilter] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ full_name: '', email: '', department: 'Computer Science & Engineering', student_id_code: '' })
  const [selected, setSelected] = useState<{
    student: StudentSummaryRow
    submissions: Submission[]
    viva_sessions: VivaSession[]
    passports: PassportReport[]
  } | null>(null)

  const load = async (q = search, cid = courseFilter) => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (q) params.set('search', q)
      if (cid) params.set('course_id', cid)
      const [sRes, cRes] = await Promise.all([
        apiRequest<{ students: StudentSummaryRow[] }>(`/dashboard/students?${params.toString()}`),
        apiRequest<{ courses: Course[] }>('/courses'),
      ])
      setStudents(sRes.students)
      setCourses(cRes.courses)
    } catch (err: any) {
      notify(err.message || 'Failed to load students.', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load('', '')
  }, [])

  const openProfile = async (s: StudentSummaryRow) => {
    try {
      const detail = await apiRequest<any>(`/dashboard/students/${s.id}`)
      setSelected({ ...detail, student: s })
    } catch (err: any) {
      notify(err.message || 'Could not load student profile.', 'error')
    }
  }

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await apiRequest('/dashboard/students', { method: 'POST', body: JSON.stringify(form) })
      notify('Student profile added.', 'success')
      setShowAdd(false)
      setForm({ full_name: '', email: '', department: 'Computer Science & Engineering', student_id_code: '' })
      load()
    } catch (err: any) {
      notify(err.message || 'Failed to add student.', 'error')
    }
  }

  return (
    <DashboardLayout
      role="faculty"
      title="Students"
      subtitle="Searchable, filterable cohort directory with connected submissions, vivas, and Evidence Passports."
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-[#A9BDAA] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  load(e.target.value, courseFilter)
                }}
                placeholder="Search name, email, or student ID..."
                className="w-full rounded-xl border border-[#A9BDAA]/20 bg-[#162330]/75 pl-10 pr-4 py-2.5 text-sm text-[#F5F2E9] focus:outline-none focus:border-[#D8B36A]"
              />
            </div>
            <select
              value={courseFilter}
              onChange={(e) => {
                setCourseFilter(e.target.value)
                load(search, e.target.value)
              }}
              className="rounded-xl border border-[#A9BDAA]/20 bg-[#162330]/75 px-3.5 py-2.5 text-sm text-[#F5F2E9] focus:outline-none focus:border-[#D8B36A]"
            >
              <option value="">All Courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.code} — {c.name}</option>
              ))}
            </select>
          </div>
          <button
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-2 rounded-full bg-[#D8B36A] px-5 py-2.5 text-sm font-semibold text-[#101A24] hover:bg-[#E5C88B]"
          >
            <UserPlus className="w-4 h-4" />
            Add Student
          </button>
        </div>

        {loading ? (
          <LoadingSkeleton rows={5} />
        ) : students.length === 0 ? (
          <EmptyState
            title="No matching students"
            description="Adjust your search filter or add a new student profile to begin tracking assessments."
          />
        ) : (
          <div className="rounded-2xl bg-[#162330]/65 border border-[#A9BDAA]/14 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#101A24]/60 text-[11px] font-mono uppercase tracking-wider text-[#A9BDAA]">
                  <tr>
                    <th className="text-left px-5 py-3.5">Student</th>
                    <th className="text-left px-4 py-3.5">ID Code</th>
                    <th className="text-left px-4 py-3.5">Courses</th>
                    <th className="text-left px-4 py-3.5">Submissions</th>
                    <th className="text-left px-4 py-3.5">Average</th>
                    <th className="text-left px-4 py-3.5">Status</th>
                    <th className="text-right px-5 py-3.5">Profile</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#A9BDAA]/10">
                  {students.map((s) => {
                    const badge = statusToBadge(s.status)
                    return (
                      <tr key={s.id} className="hover:bg-[#101A24]/45 transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-[#173C35] border border-[#D8B36A]/35 flex items-center justify-center font-display text-xs font-semibold text-[#F5F2E9] shrink-0">
                              {s.avatar_initials}
                            </div>
                            <div>
                              <div className="font-medium text-[#F5F2E9]">{s.full_name}</div>
                              <div className="text-xs text-[#A9BDAA]">{s.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-[#8EB8D8]">{s.student_id_code || '—'}</td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap gap-1">
                            {s.courses.length ? s.courses.map((c) => (
                              <span key={c} className="font-mono text-[10px] px-2 py-0.5 rounded bg-[#101A24] text-[#C6D1CA] border border-[#A9BDAA]/18">{c}</span>
                            )) : <span className="text-xs text-[#A9BDAA]">—</span>}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-[#F5F2E9]">{s.submission_count}</td>
                        <td className="px-4 py-3.5 font-mono text-xs text-[#D8B36A]">
                          {s.average_score !== null ? `${s.average_score}%` : '—'}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge label={badge.label} tone={badge.tone} dot />
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            onClick={() => openProfile(s)}
                            className="text-xs font-medium text-[#D8B36A] hover:underline"
                          >
                            Inspect →
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Add Student Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#0E1822] border border-[#A9BDAA]/20 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-[#F5F2E9]">Add Student Profile</h3>
              <button onClick={() => setShowAdd(false)} className="text-[#A9BDAA] hover:text-[#F5F2E9]"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleAdd} className="space-y-3.5">
              <input
                required
                placeholder="Full Name"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="w-full rounded-xl border border-[#A9BDAA]/20 bg-[#162330]/75 px-3.5 py-2.5 text-sm text-[#F5F2E9]"
              />
              <input
                required
                type="email"
                placeholder="student@university.edu"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl border border-[#A9BDAA]/20 bg-[#162330]/75 px-3.5 py-2.5 text-sm text-[#F5F2E9]"
              />
              <input
                placeholder="Student ID Code (optional)"
                value={form.student_id_code}
                onChange={(e) => setForm({ ...form, student_id_code: e.target.value })}
                className="w-full rounded-xl border border-[#A9BDAA]/20 bg-[#162330]/75 px-3.5 py-2.5 text-sm text-[#F5F2E9]"
              />
              <input
                placeholder="Department"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full rounded-xl border border-[#A9BDAA]/20 bg-[#162330]/75 px-3.5 py-2.5 text-sm text-[#F5F2E9]"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 text-xs text-[#A9BDAA]">Cancel</button>
                <button type="submit" className="inline-flex items-center gap-1.5 rounded-full bg-[#D8B36A] px-5 py-2 text-xs font-semibold text-[#101A24]">
                  <Plus className="w-3.5 h-3.5" /> Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Slide-over Student Drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSelected(null)} />
          <div className="relative w-full max-w-lg bg-[#0E1822] border-l border-[#A9BDAA]/20 h-full overflow-y-auto p-6 space-y-6 z-10">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#A9BDAA]/15">
              <div>
                <div className="font-mono text-xs text-[#8EB8D8]">{selected.student.student_id_code}</div>
                <h2 className="font-display text-2xl font-semibold text-[#F5F2E9]">{selected.student.full_name}</h2>
                <p className="text-xs text-[#A9BDAA]">{selected.student.email} · {selected.student.department}</p>
              </div>
              <button onClick={() => setSelected(null)} className="p-1 text-[#A9BDAA] hover:text-[#F5F2E9]"><X className="w-5 h-5" /></button>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link to={`/faculty/graph?student=${selected.student.id}`} className="rounded-full bg-[#173C35] border border-[#A9BDAA]/30 px-3.5 py-1.5 text-xs font-medium text-[#F5F2E9] hover:border-[#D8B36A]">
                View Knowledge Graph
              </Link>
              <Link to={`/faculty/viva?student=${selected.student.id}`} className="rounded-full bg-[#D8B36A] px-3.5 py-1.5 text-xs font-semibold text-[#101A24]">
                Launch AI Viva
              </Link>
            </div>

            <div className="space-y-3">
              <h3 className="font-display text-sm font-semibold text-[#F5F2E9]">Submissions ({selected.submissions.length})</h3>
              {selected.submissions.map((sub) => (
                <Link
                  key={sub.id}
                  to={`/faculty/assessments/${sub.id}`}
                  className="block rounded-xl bg-[#162330]/70 border border-[#A9BDAA]/15 p-3.5 hover:border-[#D8B36A]/45 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-[#F5F2E9]">{sub.title}</span>
                    <span className="font-mono text-xs text-[#D8B36A]">
                      {sub.score !== null ? `${sub.score}/${sub.max_score}` : 'Pending'}
                    </span>
                  </div>
                  <div className="text-xs text-[#A9BDAA] mt-1">{sub.course_code} · {sub.category}</div>
                </Link>
              ))}
            </div>

            <div className="space-y-2">
              <h3 className="font-display text-sm font-semibold text-[#F5F2E9]">Passports ({selected.passports.length})</h3>
              {selected.passports.length === 0 ? (
                <p className="text-xs text-[#A9BDAA]">No Evidence Passports issued yet.</p>
              ) : selected.passports.map((p) => (
                <div key={p.id} className="rounded-xl bg-[#162330]/70 border border-[#A9BDAA]/15 p-3 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-medium text-[#F5F2E9]">{p.title}</div>
                    <div className="font-mono text-[#A9BDAA]">{p.passport_code}</div>
                  </div>
                  <Link to="/faculty/passports" className="text-[#D8B36A] hover:underline">Open →</Link>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
