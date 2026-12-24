import { useEffect, useState } from 'react'
import { Download, Eye, EyeOff, FileCheck2, Plus, ShieldCheck } from 'lucide-react'
import { DashboardLayout } from '../../components/DashboardLayout'
import { LoadingSkeleton } from '../../components/LoadingSkeleton'
import { StatusBadge } from '../../components/StatusBadge'
import { apiRequest, buildAuthenticatedUrl } from '../../lib/api'
import { useToast } from '../../lib/toast'
import type { PassportReport, Submission } from '../../types'

export function EvidencePassportPage() {
  const { notify } = useToast()
  const [passports, setPassports] = useState<PassportReport[]>([])
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [selected, setSelected] = useState<PassportReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [genSubId, setGenSubId] = useState('')
  const [genComment, setGenComment] = useState('')
  const [genVisible, setGenVisible] = useState(true)
  const [generating, setGenerating] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const [pRes, sRes] = await Promise.all([
        apiRequest<{ passports: PassportReport[] }>('/passport'),
        apiRequest<{ submissions: Submission[] }>('/submissions'),
      ])
      setPassports(pRes.passports)
      setSubmissions(sRes.submissions)
      setSelected((prev) => prev ? pRes.passports.find((p) => p.id === prev.id) || pRes.passports[0] : pRes.passports[0] || null)
      if (!genSubId && sRes.submissions[0]) setGenSubId(String(sRes.submissions[0].id))
    } catch (err: any) {
      notify(err.message || 'Failed to load Evidence Passports.', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!genSubId) return
    setGenerating(true)
    try {
      const res = await apiRequest<{ passport: PassportReport }>('/passport/generate', {
        method: 'POST',
        body: JSON.stringify({
          submission_id: Number(genSubId),
          faculty_comments: genComment,
          visible_to_student: genVisible,
        }),
      })
      notify(`Generated Passport ${res.passport.passport_code}`, 'success')
      setGenComment('')
      await load()
      setSelected(res.passport)
    } catch (err: any) {
      notify(err.message || 'Generation failed.', 'error')
    } finally {
      setGenerating(false)
    }
  }

  const toggleVisibility = async (p: PassportReport) => {
    try {
      const res = await apiRequest<{ passport: PassportReport }>(`/passport/${p.id}`, {
        method: 'PUT',
        body: JSON.stringify({ visible_to_student: !p.visible_to_student }),
      })
      setPassports((prev) => prev.map((item) => (item.id === p.id ? res.passport : item)))
      setSelected(res.passport)
      notify(res.passport.visible_to_student ? 'Passport shared with student.' : 'Passport hidden from student.', 'info')
    } catch (err: any) {
      notify(err.message || 'Update failed.', 'error')
    }
  }

  return (
    <DashboardLayout
      role="faculty"
      title="Academic Evidence Passport"
      subtitle="Generate, review, share, and download audit-ready PDF assessment dossiers."
    >
      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Left List + Generator */}
          <div className="xl:col-span-4 space-y-5">
            <form onSubmit={handleGenerate} className="rounded-2xl bg-[#162330]/75 border border-[#A9BDAA]/15 p-5 space-y-3">
              <h2 className="font-display text-base font-semibold text-[#F5F2E9] flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#D8B36A]" /> Generate New Passport
              </h2>
              <select
                value={genSubId}
                onChange={(e) => setGenSubId(e.target.value)}
                className="w-full rounded-xl border border-[#A9BDAA]/22 bg-[#101A24] px-3 py-2 text-xs text-[#F5F2E9]"
              >
                {submissions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.student_name} — {s.title}
                  </option>
                ))}
              </select>
              <textarea
                rows={2}
                value={genComment}
                onChange={(e) => setGenComment(e.target.value)}
                placeholder="Optional faculty summary comment..."
                className="w-full rounded-xl border border-[#A9BDAA]/22 bg-[#101A24] px-3 py-2 text-xs text-[#F5F2E9]"
              />
              <label className="flex items-center gap-2 text-xs text-[#C6D1CA] cursor-pointer">
                <input
                  type="checkbox"
                  checked={genVisible}
                  onChange={(e) => setGenVisible(e.target.checked)}
                  className="accent-[#D8B36A]"
                />
                Visible in Student Portal
              </label>
              <button
                type="submit"
                disabled={generating}
                className="w-full rounded-full bg-[#D8B36A] px-4 py-2 text-xs font-semibold text-[#101A24] hover:bg-[#E5C88B]"
              >
                {generating ? 'Building PDF Snapshot...' : 'Generate Evidence Passport'}
              </button>
            </form>

            <div className="space-y-2.5">
              <h3 className="font-display text-sm font-semibold text-[#F5F2E9] px-1">
                Issued Passports ({passports.length})
              </h3>
              {passports.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setSelected(p)}
                  className={`w-full text-left rounded-xl p-4 border transition-all ${
                    selected?.id === p.id
                      ? 'bg-[#173C35]/55 border-[#D8B36A]/55'
                      : 'bg-[#162330]/65 border-[#A9BDAA]/14 hover:border-[#A9BDAA]/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-[#D8B36A]">{p.passport_code}</span>
                    <StatusBadge
                      label={p.visible_to_student ? 'SHARED' : 'FACULTY ONLY'}
                      tone={p.visible_to_student ? 'green' : 'neutral'}
                    />
                  </div>
                  <div className="font-display text-sm font-semibold text-[#F5F2E9] mt-1">{p.student_name}</div>
                  <div className="text-xs text-[#A9BDAA] truncate">{p.title}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Right Paper-Style Dossier Preview */}
          <div className="xl:col-span-8">
            {!selected ? (
              <div className="rounded-2xl border border-[#A9BDAA]/15 bg-[#162330]/50 p-12 text-center text-sm text-[#A9BDAA]">
                Select or generate an Evidence Passport to preview.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleVisibility(selected)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#A9BDAA]/28 bg-[#162330] px-4 py-2 text-xs font-medium text-[#F5F2E9] hover:border-[#D8B36A]"
                    >
                      {selected.visible_to_student ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      {selected.visible_to_student ? 'Hide from Student' : 'Share with Student'}
                    </button>
                  </div>
                  <a
                    href={buildAuthenticatedUrl(selected.download_url)}
                    className="inline-flex items-center gap-2 rounded-full bg-[#D8B36A] px-5 py-2 text-xs font-semibold text-[#101A24] hover:bg-[#E5C88B]"
                  >
                    <Download className="w-4 h-4" />
                    Download PDF Report
                  </a>
                </div>

                {/* Warm Ivory Printable Dossier Card */}
                <div className="rounded-3xl bg-[#F5F2E9] text-[#101A24] overflow-hidden shadow-soft border border-[#D8B36A]/35">
                  <div className="bg-[#101A24] text-[#F5F2E9] px-7 py-6 border-b-2 border-[#D8B36A] flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A9BDAA] flex items-center gap-1.5">
                        <FileCheck2 className="w-3.5 h-3.5 text-[#D8B36A]" />
                        EduProof AI · Academic Evidence Passport
                      </div>
                      <h2 className="font-display text-2xl font-semibold mt-1">{selected.title}</h2>
                    </div>
                    <div className="text-right font-mono text-xs">
                      <div className="text-[#D8B36A] font-semibold">{selected.passport_code}</div>
                      <div className="text-[#A9BDAA] mt-0.5">Mode: {selected.ai_mode.toUpperCase()}</div>
                    </div>
                  </div>

                  <div className="p-7 space-y-6">
                    {/* Metadata */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="rounded-xl bg-white border border-[#101A24]/10 p-3">
                        <div className="text-[10px] font-mono text-[#252D32]/60 uppercase">Student</div>
                        <div className="font-semibold text-sm mt-0.5">{selected.student_name}</div>
                        <div className="font-mono text-[11px] text-[#173C35]">{selected.student_code}</div>
                      </div>
                      <div className="rounded-xl bg-white border border-[#101A24]/10 p-3">
                        <div className="text-[10px] font-mono text-[#252D32]/60 uppercase">Course</div>
                        <div className="font-semibold text-sm mt-0.5">{selected.course_code || '—'}</div>
                        <div className="text-[11px] text-[#252D32]/70 truncate">{selected.course_name}</div>
                      </div>
                      <div className="rounded-xl bg-white border border-[#101A24]/10 p-3">
                        <div className="text-[10px] font-mono text-[#252D32]/60 uppercase">Score</div>
                        <div className="font-mono font-semibold text-lg text-[#101A24] mt-0.5">
                          {selected.snapshot.assessment?.total_score?.toFixed(1) ?? '—'} / {selected.snapshot.assessment?.max_score?.toFixed(0) ?? '20'}
                        </div>
                      </div>
                      <div className="rounded-xl bg-white border border-[#101A24]/10 p-3">
                        <div className="text-[10px] font-mono text-[#252D32]/60 uppercase">Confidence</div>
                        <div className="font-mono font-semibold text-lg text-[#173C35] mt-0.5">
                          {Math.round((selected.snapshot.assessment?.confidence_score || 0) * 100)}%
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#173C35]/8 border-l-4 border-[#173C35] px-4 py-3 text-xs text-[#252D32] flex items-start gap-2.5">
                      <ShieldCheck className="w-4 h-4 text-[#173C35] shrink-0 mt-0.5" />
                      <span>
                        <strong>Explainable Review Standard:</strong> AI findings and consistency indicators
                        support fair educator review and do not represent automatic misconduct findings.
                      </span>
                    </div>

                    {/* Criterion Table */}
                    <div>
                      <h3 className="font-display text-sm font-semibold text-[#101A24] mb-2">Rubric-Wise Evaluation</h3>
                      <div className="rounded-xl border border-[#101A24]/12 overflow-hidden bg-white">
                        <table className="w-full text-xs">
                          <thead className="bg-[#EAE4D5] text-[#252D32] font-mono">
                            <tr>
                              <th className="text-left px-3.5 py-2">Criterion</th>
                              <th className="text-left px-3 py-2">Marks</th>
                              <th className="text-left px-3 py-2">Feedback</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#101A24]/8">
                            {(selected.snapshot.assessment?.criterion_scores || []).map((c) => (
                              <tr key={c.id}>
                                <td className="px-3.5 py-2.5 font-medium">{c.criterion_name}</td>
                                <td className="px-3 py-2.5 font-mono">{c.final_score.toFixed(1)}/{c.max_marks}</td>
                                <td className="px-3 py-2.5 text-[#252D32]/80">{c.feedback}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Supporting Evidence */}
                    {(selected.snapshot.assessment?.evidence_spans || []).length > 0 && (
                      <div>
                        <h3 className="font-display text-sm font-semibold text-[#101A24] mb-2">Supporting Answer Evidence</h3>
                        <div className="space-y-2">
                          {selected.snapshot.assessment?.evidence_spans.slice(0, 3).map((ev) => (
                            <div key={ev.id} className="rounded-xl bg-white border border-[#101A24]/10 p-3 text-xs">
                              <div className="font-mono text-[10px] text-[#173C35] uppercase font-semibold">{ev.criterion}</div>
                              <p className="italic text-[#252D32] mt-1">“{ev.quote}”</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Viva Summary */}
                    {selected.snapshot.viva_summary?.topic && (
                      <div className="rounded-xl bg-white border border-[#101A24]/10 p-4 space-y-1">
                        <div className="font-mono text-[10px] text-[#173C35] uppercase font-semibold">Adaptive AI Micro-Viva Summary</div>
                        <div className="text-sm font-semibold">{selected.snapshot.viva_summary.topic}</div>
                        <div className="text-xs text-[#252D32]/80">{selected.snapshot.viva_summary.summary_note}</div>
                        <div className="font-mono text-xs text-[#173C35] pt-1">
                          Oral–Written Alignment: {Math.round((selected.snapshot.viva_summary.overall_alignment || 0) * 100)}% ({selected.snapshot.viva_summary.oral_score?.toFixed(1)}/10)
                        </div>
                      </div>
                    )}

                    {/* Faculty Comments */}
                    <div className="border-t border-[#101A24]/10 pt-4">
                      <div className="font-mono text-[10px] uppercase text-[#252D32]/60 mb-1">Faculty Comments</div>
                      <p className="text-sm text-[#101A24] leading-relaxed">
                        {selected.faculty_comments || 'No additional comments recorded.'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
