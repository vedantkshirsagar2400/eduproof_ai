import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FileCode2, FileText, Image as ImageIcon, Search, Trash2, UploadCloud, X } from 'lucide-react'
import { DashboardLayout } from '../../components/DashboardLayout'
import { LoadingSkeleton } from '../../components/LoadingSkeleton'
import { StatusBadge, statusToBadge } from '../../components/StatusBadge'
import { apiRequest, uploadWithProgress } from '../../lib/api'
import { useToast } from '../../lib/toast'
import type { Course, Rubric, StudentSummaryRow, Submission } from '../../types'

export function SubmissionsPage() {
  const { notify } = useToast()
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)

  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [students, setStudents] = useState<StudentSummaryRow[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [rubrics, setRubrics] = useState<Rubric[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')

  // Upload state
  const [dragActive, setDragActive] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<'exam' | 'assignment' | 'lab' | 'project' | 'code'>('exam')
  const [studentId, setStudentId] = useState('')
  const [courseId, setCourseId] = useState('')
  const [rubricId, setRubricId] = useState('')
  const [transcriptNote, setTranscriptNote] = useState('')
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)

  const loadAll = async () => {
    setLoading(true)
    try {
      const [subRes, stRes, cRes, rRes] = await Promise.all([
        apiRequest<{ submissions: Submission[] }>('/submissions'),
        apiRequest<{ students: StudentSummaryRow[] }>('/dashboard/students'),
        apiRequest<{ courses: Course[] }>('/courses'),
        apiRequest<{ rubrics: Rubric[] }>('/courses/rubrics'),
      ])
      setSubmissions(subRes.submissions)
      setStudents(stRes.students)
      setCourses(cRes.courses)
      setRubrics(rRes.rubrics)
      if (!studentId && stRes.students[0]) setStudentId(String(stRes.students[0].id))
      if (!courseId && cRes.courses[0]) setCourseId(String(cRes.courses[0].id))
    } catch (err: any) {
      notify(err.message || 'Failed to load submissions.', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [])

  const pickFile = (f: File) => {
    setFile(f)
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '))
    if (f.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(f))
    } else {
      setPreviewUrl(null)
    }
  }

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) {
      notify('Please choose or drop a submission file first.', 'error')
      return
    }
    setUploading(true)
    setProgress(8)
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('student_id', studentId)
      fd.append('course_id', courseId)
      if (rubricId) fd.append('rubric_id', rubricId)
      fd.append('title', title || file.name)
      fd.append('category', category)
      fd.append('auto_assess', 'true')
      if (transcriptNote.trim()) fd.append('transcript_override', transcriptNote.trim())

      const res = await uploadWithProgress<{ submission: Submission }>('/submissions/upload', fd, setProgress)
      notify('Uploaded & evaluated with AI rubric draft!', 'success')
      setFile(null)
      setPreviewUrl(null)
      setTitle('')
      setTranscriptNote('')
      setProgress(0)
      await loadAll()
      if (res.submission?.id) {
        navigate(`/faculty/assessments/${res.submission.id}`)
      }
    } catch (err: any) {
      notify(err.message || 'Upload failed.', 'error')
      setProgress(0)
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (id: number) => {
    try {
      await apiRequest(`/submissions/${id}`, { method: 'DELETE' })
      notify('Submission removed.', 'info')
      loadAll()
    } catch (err: any) {
      notify(err.message || 'Delete failed.', 'error')
    }
  }

  const filteredSubs = submissions.filter((s) => {
    if (categoryFilter !== 'all' && s.category !== categoryFilter) return false
    if (search) {
      const hay = `${s.title} ${s.student_name} ${s.course_code} ${s.file_name}`.toLowerCase()
      return hay.includes(search.toLowerCase())
    }
    return true
  })

  const courseRubrics = rubrics.filter((r) => String(r.course_id) === courseId)

  return (
    <DashboardLayout
      role="faculty"
      title="Submission Upload & Library"
      subtitle="Upload PDFs, handwritten JPG/PNG answer sheets, lab reports, project docs, and source code."
    >
      <div className="space-y-6">
        {/* Upload Studio */}
        <form
          onSubmit={handleUpload}
          className="rounded-2xl bg-[#162330]/70 border border-[#A9BDAA]/18 p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6"
        >
          <div className="lg:col-span-5 space-y-3">
            <div
              onDragOver={(e) => {
                e.preventDefault()
                setDragActive(true)
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDragActive(false)
                if (e.dataTransfer.files?.[0]) pickFile(e.dataTransfer.files[0])
              }}
              onClick={() => inputRef.current?.click()}
              className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition-all min-h-[220px] flex flex-col items-center justify-center ${
                dragActive
                  ? 'border-[#D8B36A] bg-[#173C35]/40'
                  : 'border-[#A9BDAA]/28 bg-[#101A24]/65 hover:border-[#D8B36A]/55'
              }`}
            >
              <input
                ref={inputRef}
                type="file"
                className="hidden"
                accept=".pdf,.jpg,.jpeg,.png,.txt,.md,.docx,.py,.js,.ts,.java,.cpp,.c,.csv,.json"
                onChange={(e) => {
                  if (e.target.files?.[0]) pickFile(e.target.files[0])
                }}
              />
              {file ? (
                <div className="space-y-3 w-full">
                  {previewUrl ? (
                    <img src={previewUrl} alt="Upload preview" className="max-h-36 mx-auto rounded-lg border border-[#A9BDAA]/25 object-contain" />
                  ) : file.name.match(/\.(py|js|ts|java|c|cpp)$/i) ? (
                    <FileCode2 className="w-10 h-10 text-[#D8B36A] mx-auto" />
                  ) : (
                    <FileText className="w-10 h-10 text-[#8EB8D8] mx-auto" />
                  )}
                  <div className="text-sm font-medium text-[#F5F2E9] truncate px-2">{file.name}</div>
                  <div className="text-xs font-mono text-[#A9BDAA]">{(file.size / 1024).toFixed(1)} KB</div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setFile(null)
                      setPreviewUrl(null)
                    }}
                    className="inline-flex items-center gap-1 text-xs text-[#E08A7B] hover:underline"
                  >
                    <X className="w-3 h-3" /> Remove file
                  </button>
                </div>
              ) : (
                <>
                  <div className="w-12 h-12 rounded-2xl bg-[#173C35]/60 border border-[#D8B36A]/30 flex items-center justify-center text-[#D8B36A] mb-3">
                    <UploadCloud className="w-6 h-6" />
                  </div>
                  <p className="font-display text-sm font-semibold text-[#F5F2E9]">
                    Drop academic file here or click to browse
                  </p>
                  <p className="text-xs text-[#A9BDAA] mt-1.5 max-w-xs">
                    PDF, JPG/PNG answer sheets, DOCX, TXT/MD reports, and source code (up to 20 MB).
                  </p>
                </>
              )}
            </div>

            {uploading && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] font-mono text-[#A9BDAA]">
                  <span>Uploading &amp; running OCR + semantic rubric draft...</span>
                  <span className="text-[#D8B36A]">{progress}%</span>
                </div>
                <div className="h-2 rounded-full bg-[#101A24] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#173C35] via-[#D8B36A] to-[#8EB8D8] transition-all duration-200"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs text-[#A9BDAA] mb-1">Submission Title</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Midterm Exam Q1–Q2"
                  className="w-full rounded-xl border border-[#A9BDAA]/20 bg-[#101A24]/75 px-3.5 py-2.5 text-sm text-[#F5F2E9]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A9BDAA] mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as any)}
                  className="w-full rounded-xl border border-[#A9BDAA]/20 bg-[#101A24]/75 px-3.5 py-2.5 text-sm text-[#F5F2E9]"
                >
                  <option value="exam">Examination Answer Sheet</option>
                  <option value="assignment">Assignment</option>
                  <option value="lab">Laboratory Report</option>
                  <option value="project">Project Documentation</option>
                  <option value="code">Source Code</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs text-[#A9BDAA] mb-1">Student</label>
                <select
                  required
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  className="w-full rounded-xl border border-[#A9BDAA]/20 bg-[#101A24]/75 px-3 py-2.5 text-sm text-[#F5F2E9]"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>{s.full_name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#A9BDAA] mb-1">Course</label>
                <select
                  required
                  value={courseId}
                  onChange={(e) => {
                    setCourseId(e.target.value)
                    setRubricId('')
                  }}
                  className="w-full rounded-xl border border-[#A9BDAA]/20 bg-[#101A24]/75 px-3 py-2.5 text-sm text-[#F5F2E9]"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>{c.code} — {c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#A9BDAA] mb-1">Rubric</label>
                <select
                  value={rubricId}
                  onChange={(e) => setRubricId(e.target.value)}
                  className="w-full rounded-xl border border-[#A9BDAA]/20 bg-[#101A24]/75 px-3 py-2.5 text-sm text-[#F5F2E9]"
                >
                  <option value="">Auto-select Course Rubric</option>
                  {courseRubrics.map((r) => (
                    <option key={r.id} value={r.id}>{r.title}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#A9BDAA] mb-1">
                Optional Handwritten Transcript / Note (overrides demo OCR stub for image scans)
              </label>
              <textarea
                rows={2}
                value={transcriptNote}
                onChange={(e) => setTranscriptNote(e.target.value)}
                placeholder="Paste transcribed text if testing a scanned image in Demo Mode..."
                className="w-full rounded-xl border border-[#A9BDAA]/20 bg-[#101A24]/75 px-3.5 py-2 text-xs text-[#F5F2E9]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-[11px] font-mono text-[#8EB8D8]">
                Auto-runs OCR extraction, rubric evaluation &amp; graph linking.
              </span>
              <button
                type="submit"
                disabled={uploading || !file}
                className="inline-flex items-center gap-2 rounded-full bg-[#D8B36A] px-6 py-2.5 text-sm font-semibold text-[#101A24] hover:bg-[#E5C88B] disabled:opacity-50"
              >
                <UploadCloud className="w-4 h-4" />
                {uploading ? 'Processing...' : 'Upload & Analyze'}
              </button>
            </div>
          </div>
        </form>

        {/* Filter bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#A9BDAA] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search submissions..."
              className="w-full rounded-xl border border-[#A9BDAA]/20 bg-[#162330]/75 pl-10 pr-4 py-2 text-sm text-[#F5F2E9]"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['all', 'exam', 'assignment', 'lab', 'project', 'code'].map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-full px-3 py-1.5 text-xs font-mono capitalize border transition-colors ${
                  categoryFilter === cat
                    ? 'bg-[#173C35] text-[#F5F2E9] border-[#D8B36A]/45'
                    : 'bg-[#162330]/50 text-[#A9BDAA] border-[#A9BDAA]/15 hover:text-[#F5F2E9]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <LoadingSkeleton rows={5} />
        ) : (
          <div className="rounded-2xl bg-[#162330]/65 border border-[#A9BDAA]/14 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#101A24]/60 text-[11px] font-mono uppercase tracking-wider text-[#A9BDAA]">
                  <tr>
                    <th className="text-left px-5 py-3">Document</th>
                    <th className="text-left px-4 py-3">Student</th>
                    <th className="text-left px-4 py-3">Course</th>
                    <th className="text-left px-4 py-3">OCR Conf.</th>
                    <th className="text-left px-4 py-3">Score</th>
                    <th className="text-left px-4 py-3">Status</th>
                    <th className="text-right px-5 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#A9BDAA]/10">
                  {filteredSubs.map((s) => {
                    const badge = statusToBadge(s.status)
                    const Icon = ['png', 'jpg', 'jpeg'].includes(s.file_type)
                      ? ImageIcon
                      : ['py', 'js', 'ts'].includes(s.file_type)
                        ? FileCode2
                        : FileText
                    return (
                      <tr key={s.id} className="hover:bg-[#101A24]/45 transition-colors">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2.5">
                            <Icon className="w-4 h-4 text-[#8EB8D8] shrink-0" />
                            <div>
                              <div className="font-medium text-[#F5F2E9]">{s.title}</div>
                              <div className="text-[11px] font-mono text-[#A9BDAA]">{s.file_name}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[#C6D1CA]">{s.student_name}</td>
                        <td className="px-4 py-3 font-mono text-xs text-[#8EB8D8]">{s.course_code}</td>
                        <td className="px-4 py-3 font-mono text-xs text-[#A9BDAA]">{Math.round(s.ocr_confidence * 100)}%</td>
                        <td className="px-4 py-3 font-mono text-xs text-[#D8B36A]">
                          {s.score !== null ? `${s.score.toFixed(1)}/${s.max_score?.toFixed(0)}` : '—'}
                        </td>
                        <td className="px-4 py-3"><StatusBadge label={badge.label} tone={badge.tone} dot /></td>
                        <td className="px-5 py-3 text-right">
                          <div className="inline-flex items-center gap-3">
                            <Link to={`/faculty/assessments/${s.id}`} className="text-xs font-medium text-[#D8B36A] hover:underline">
                              Analyze →
                            </Link>
                            <button
                              onClick={() => handleDelete(s.id)}
                              className="text-[#A9BDAA]/55 hover:text-[#E08A7B]"
                              title="Delete submission"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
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
    </DashboardLayout>
  )
}
