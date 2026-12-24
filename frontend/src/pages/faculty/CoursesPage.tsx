import { useEffect, useState } from 'react'
import { BookOpen, Plus, Trash2, X } from 'lucide-react'
import { DashboardLayout } from '../../components/DashboardLayout'
import { LoadingSkeleton } from '../../components/LoadingSkeleton'
import { apiRequest } from '../../lib/api'
import { useToast } from '../../lib/toast'
import type { Course, Rubric } from '../../types'

export function CoursesPage() {
  const { notify } = useToast()
  const [courses, setCourses] = useState<Course[]>([])
  const [rubrics, setRubrics] = useState<Rubric[]>([])
  const [loading, setLoading] = useState(true)
  const [showCourseModal, setShowCourseModal] = useState(false)
  const [showRubricModal, setShowRubricModal] = useState(false)
  const [courseForm, setCourseForm] = useState({ code: '', name: '', semester: 'Fall 2026', credits: 4, description: '' })
  const [rubricForm, setRubricForm] = useState({
    course_id: '',
    title: '',
    question_prompt: '',
    reference_answer: '',
    c1Name: 'Conceptual Accuracy',
    c1Marks: 10,
    c2Name: 'Reasoning & Evidence',
    c2Marks: 10,
  })

  const load = async () => {
    setLoading(true)
    try {
      const [cRes, rRes] = await Promise.all([
        apiRequest<{ courses: Course[] }>('/courses'),
        apiRequest<{ rubrics: Rubric[] }>('/courses/rubrics'),
      ])
      setCourses(cRes.courses)
      setRubrics(rRes.rubrics)
      if (!rubricForm.course_id && cRes.courses[0]) {
        setRubricForm((prev) => ({ ...prev, course_id: String(cRes.courses[0].id) }))
      }
    } catch (err: any) {
      notify(err.message || 'Failed to load courses.', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const createCourse = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await apiRequest('/courses', { method: 'POST', body: JSON.stringify(courseForm) })
      notify('Course created.', 'success')
      setShowCourseModal(false)
      setCourseForm({ code: '', name: '', semester: 'Fall 2026', credits: 4, description: '' })
      load()
    } catch (err: any) {
      notify(err.message || 'Failed to create course.', 'error')
    }
  }

  const createRubric = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const criteria = [
        { id: 'c1', name: rubricForm.c1Name, description: 'Rubric criterion 1', max_marks: Number(rubricForm.c1Marks), keywords: [] },
        { id: 'c2', name: rubricForm.c2Name, description: 'Rubric criterion 2', max_marks: Number(rubricForm.c2Marks), keywords: [] },
      ]
      await apiRequest(`/courses/${rubricForm.course_id}/rubrics`, {
        method: 'POST',
        body: JSON.stringify({
          title: rubricForm.title,
          question_prompt: rubricForm.question_prompt,
          reference_answer: rubricForm.reference_answer,
          max_marks: Number(rubricForm.c1Marks) + Number(rubricForm.c2Marks),
          criteria,
        }),
      })
      notify('Evaluation rubric saved.', 'success')
      setShowRubricModal(false)
      load()
    } catch (err: any) {
      notify(err.message || 'Failed to save rubric.', 'error')
    }
  }

  const deleteRubric = async (id: number) => {
    try {
      await apiRequest(`/courses/rubrics/${id}`, { method: 'DELETE' })
      notify('Rubric removed.', 'info')
      load()
    } catch (err: any) {
      notify(err.message || 'Failed to delete rubric.', 'error')
    }
  }

  return (
    <DashboardLayout
      role="faculty"
      title="Courses & Rubrics"
      subtitle="Manage academic courses, reference answers, and weighted evaluation criteria."
    >
      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-[#F5F2E9]">Active Courses ({courses.length})</h2>
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setShowRubricModal(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#A9BDAA]/30 px-4 py-2 text-xs font-medium text-[#F5F2E9] hover:border-[#D8B36A]"
              >
                <Plus className="w-3.5 h-3.5" /> New Rubric
              </button>
              <button
                onClick={() => setShowCourseModal(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#D8B36A] px-4 py-2 text-xs font-semibold text-[#101A24]"
              >
                <Plus className="w-3.5 h-3.5" /> Add Course
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {courses.map((c) => (
              <div key={c.id} className="rounded-2xl bg-[#162330]/70 border border-[#A9BDAA]/14 p-5 space-y-3 hover:border-[#D8B36A]/35 transition-colors">
                <div className="flex items-start justify-between">
                  <span className="font-mono text-xs px-2.5 py-1 rounded-lg bg-[#173C35] text-[#D8B36A] border border-[#D8B36A]/30">
                    {c.code}
                  </span>
                  <span className="text-xs font-mono text-[#A9BDAA]">{c.semester}</span>
                </div>
                <h3 className="font-display text-lg font-semibold text-[#F5F2E9]">{c.name}</h3>
                <p className="text-xs text-[#A9BDAA] leading-relaxed">{c.description || 'Core departmental course.'}</p>
                <div className="pt-3 border-t border-[#A9BDAA]/12 flex items-center justify-between text-xs font-mono text-[#C6D1CA]">
                  <span>{c.rubric_count} rubrics</span>
                  <span>{c.submission_count} submissions</span>
                  <span>{c.credits} cr</span>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#F5F2E9]">Assessment Rubrics ({rubrics.length})</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {rubrics.map((r) => (
                <div key={r.id} className="rounded-2xl bg-[#162330]/65 border border-[#A9BDAA]/14 p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-[11px] text-[#8EB8D8]">{r.course_code} · Max {r.max_marks} pts</span>
                      <h3 className="font-display text-base font-semibold text-[#F5F2E9] mt-0.5">{r.title}</h3>
                    </div>
                    <button
                      onClick={() => deleteRubric(r.id)}
                      className="p-1.5 text-[#A9BDAA]/60 hover:text-[#E08A7B] transition-colors"
                      title="Delete rubric"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-[#C6D1CA] leading-relaxed line-clamp-2">{r.question_prompt}</p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {r.criteria.map((cr) => (
                      <span key={cr.id} className="text-[11px] font-mono rounded-lg bg-[#101A24] border border-[#A9BDAA]/18 px-2.5 py-1 text-[#A9BDAA]">
                        {cr.name}: <strong className="text-[#D8B36A]">{cr.max_marks}</strong>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {showCourseModal && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#0E1822] border border-[#A9BDAA]/20 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-[#F5F2E9] flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#D8B36A]" /> Create Course
              </h3>
              <button onClick={() => setShowCourseModal(false)} className="text-[#A9BDAA]"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={createCourse} className="space-y-3">
              <input required placeholder="Course Code (e.g. CS-405)" value={courseForm.code} onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })} className="w-full rounded-xl border border-[#A9BDAA]/20 bg-[#162330]/75 px-3.5 py-2.5 text-sm text-[#F5F2E9]" />
              <input required placeholder="Course Title" value={courseForm.name} onChange={(e) => setCourseForm({ ...courseForm, name: e.target.value })} className="w-full rounded-xl border border-[#A9BDAA]/20 bg-[#162330]/75 px-3.5 py-2.5 text-sm text-[#F5F2E9]" />
              <div className="grid grid-cols-2 gap-3">
                <input placeholder="Semester" value={courseForm.semester} onChange={(e) => setCourseForm({ ...courseForm, semester: e.target.value })} className="w-full rounded-xl border border-[#A9BDAA]/20 bg-[#162330]/75 px-3.5 py-2.5 text-sm text-[#F5F2E9]" />
                <input type="number" min={1} max={6} placeholder="Credits" value={courseForm.credits} onChange={(e) => setCourseForm({ ...courseForm, credits: Number(e.target.value) })} className="w-full rounded-xl border border-[#A9BDAA]/20 bg-[#162330]/75 px-3.5 py-2.5 text-sm text-[#F5F2E9]" />
              </div>
              <textarea rows={3} placeholder="Short description" value={courseForm.description} onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })} className="w-full rounded-xl border border-[#A9BDAA]/20 bg-[#162330]/75 px-3.5 py-2.5 text-sm text-[#F5F2E9]" />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCourseModal(false)} className="px-4 py-2 text-xs text-[#A9BDAA]">Cancel</button>
                <button type="submit" className="rounded-full bg-[#D8B36A] px-5 py-2 text-xs font-semibold text-[#101A24]">Save Course</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showRubricModal && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#0E1822] border border-[#A9BDAA]/20 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-[#F5F2E9]">Create Evaluation Rubric</h3>
              <button onClick={() => setShowRubricModal(false)} className="text-[#A9BDAA]"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={createRubric} className="space-y-3">
              <select required value={rubricForm.course_id} onChange={(e) => setRubricForm({ ...rubricForm, course_id: e.target.value })} className="w-full rounded-xl border border-[#A9BDAA]/20 bg-[#162330]/75 px-3.5 py-2.5 text-sm text-[#F5F2E9]">
                {courses.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
              </select>
              <input required placeholder="Rubric Title" value={rubricForm.title} onChange={(e) => setRubricForm({ ...rubricForm, title: e.target.value })} className="w-full rounded-xl border border-[#A9BDAA]/20 bg-[#162330]/75 px-3.5 py-2.5 text-sm text-[#F5F2E9]" />
              <textarea required rows={2} placeholder="Question Prompt" value={rubricForm.question_prompt} onChange={(e) => setRubricForm({ ...rubricForm, question_prompt: e.target.value })} className="w-full rounded-xl border border-[#A9BDAA]/20 bg-[#162330]/75 px-3.5 py-2.5 text-sm text-[#F5F2E9]" />
              <textarea required rows={3} placeholder="Faculty Reference Answer (used for semantic comparison)" value={rubricForm.reference_answer} onChange={(e) => setRubricForm({ ...rubricForm, reference_answer: e.target.value })} className="w-full rounded-xl border border-[#A9BDAA]/20 bg-[#162330]/75 px-3.5 py-2.5 text-sm text-[#F5F2E9]" />
              <div className="grid grid-cols-3 gap-2">
                <input value={rubricForm.c1Name} onChange={(e) => setRubricForm({ ...rubricForm, c1Name: e.target.value })} className="col-span-2 rounded-xl border border-[#A9BDAA]/20 bg-[#162330]/75 px-3 py-2 text-xs text-[#F5F2E9]" />
                <input type="number" value={rubricForm.c1Marks} onChange={(e) => setRubricForm({ ...rubricForm, c1Marks: Number(e.target.value) })} className="rounded-xl border border-[#A9BDAA]/20 bg-[#162330]/75 px-3 py-2 text-xs font-mono text-[#F5F2E9]" />
                <input value={rubricForm.c2Name} onChange={(e) => setRubricForm({ ...rubricForm, c2Name: e.target.value })} className="col-span-2 rounded-xl border border-[#A9BDAA]/20 bg-[#162330]/75 px-3 py-2 text-xs text-[#F5F2E9]" />
                <input type="number" value={rubricForm.c2Marks} onChange={(e) => setRubricForm({ ...rubricForm, c2Marks: Number(e.target.value) })} className="rounded-xl border border-[#A9BDAA]/20 bg-[#162330]/75 px-3 py-2 text-xs font-mono text-[#F5F2E9]" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowRubricModal(false)} className="px-4 py-2 text-xs text-[#A9BDAA]">Cancel</button>
                <button type="submit" className="rounded-full bg-[#D8B36A] px-5 py-2 text-xs font-semibold text-[#101A24]">Save Rubric</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
