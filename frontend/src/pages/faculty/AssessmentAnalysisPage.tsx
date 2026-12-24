import React, { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileCheck2,
  History,
  Mic,
  RefreshCw,
  Save,
  Sparkles,
} from 'lucide-react'
import { DashboardLayout } from '../../components/DashboardLayout'
import { LoadingSkeleton } from '../../components/LoadingSkeleton'
import { StatusBadge, statusToBadge } from '../../components/StatusBadge'
import { apiRequest, buildAuthenticatedUrl } from '../../lib/api'
import { useToast } from '../../lib/toast'
import type { Assessment, CriterionScore, EvidenceSpan, Rubric, Submission } from '../../types'

export function AssessmentAnalysisPage() {
  const { submissionId } = useParams()
  const navigate = useNavigate()
  const { notify } = useToast()

  const [allSubs, setAllSubs] = useState<Submission[]>([])
  const [submission, setSubmission] = useState<Submission | null>(null)
  const [assessment, setAssessment] = useState<Assessment | null>(null)
  const [rubric, setRubric] = useState<Rubric | null>(null)
  const [loading, setLoading] = useState(true)

  const [editedCriteria, setEditedCriteria] = useState<CriterionScore[]>([])
  const [facultyComment, setFacultyComment] = useState('')
  const [reviewStatus, setReviewStatus] = useState<Assessment['review_status']>('ai_draft')
  const [releaseToStudent, setReleaseToStudent] = useState(false)
  const [activeSpanId, setActiveSpanId] = useState<string | null>(null)
  const [editingTranscript, setEditingTranscript] = useState(false)
  const [transcriptDraft, setTranscriptDraft] = useState('')
  const [saving, setSaving] = useState(false)
  const [rerunning, setRerunning] = useState(false)
  const [viewMode, setViewMode] = useState<'highlighted' | 'original'>('highlighted')

  const loadSubmission = async (targetId?: string) => {
    setLoading(true)
    try {
      const listRes = await apiRequest<{ submissions: Submission[] }>('/submissions')
      setAllSubs(listRes.submissions)
      const id = targetId || submissionId || String(listRes.submissions[0]?.id || '')
      if (!id) {
        setLoading(false)
        return
      }
      const res = await apiRequest<{
        submission: Submission
        assessment: Assessment | null
        rubric: Rubric | null
      }>(`/assessments/by-submission/${id}`)
      setSubmission(res.submission)
      setAssessment(res.assessment)
      setRubric(res.rubric)
      setTranscriptDraft(res.submission.extracted_text || '')
      if (res.assessment) {
        setEditedCriteria(res.assessment.criterion_scores.map((c) => ({ ...c })))
        setFacultyComment(res.assessment.faculty_comment || '')
        setReviewStatus(res.assessment.review_status)
        setReleaseToStudent(res.assessment.release_to_student)
      } else {
        setEditedCriteria([])
      }
    } catch (err: any) {
      notify(err.message || 'Failed to load assessment.', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSubmission(submissionId)
  }, [submissionId])

  const liveTotal = useMemo(
    () => editedCriteria.reduce((acc, c) => acc + Number(c.final_score || 0), 0),
    [editedCriteria]
  )

  const handleSave = async () => {
    if (!assessment) return
    setSaving(true)
    try {
      const res = await apiRequest<{ assessment: Assessment; submission: Submission }>(
        `/assessments/${assessment.id}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            criterion_scores: editedCriteria.map((c) => ({
              id: c.id,
              final_score: Number(c.final_score),
              feedback: c.feedback,
            })),
            faculty_comment: facultyComment,
            review_status: reviewStatus,
            release_to_student: releaseToStudent,
          }),
        }
      )
      setAssessment(res.assessment)
      setSubmission(res.submission)
      setEditedCriteria(res.assessment.criterion_scores.map((c) => ({ ...c })))
      notify('Faculty review and marks saved.', 'success')
    } catch (err: any) {
      notify(err.message || 'Save failed.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleSaveTranscript = async () => {
    if (!submission) return
    try {
      const res = await apiRequest<{ submission: Submission }>(
        `/submissions/${submission.id}/transcript`,
        { method: 'PUT', body: JSON.stringify({ extracted_text: transcriptDraft }) }
      )
      setSubmission(res.submission)
      setEditingTranscript(false)
      notify('Transcript updated. Re-run AI Evaluation to refresh marks.', 'success')
    } catch (err: any) {
      notify(err.message || 'Could not update transcript.', 'error')
    }
  }

  const handleRerunAI = async () => {
    if (!submission) return
    setRerunning(true)
    try {
      const res = await apiRequest<{ submission: Submission; assessment: Assessment }>(
        `/submissions/${submission.id}/assess`,
        { method: 'POST' }
      )
      setSubmission(res.submission)
      setAssessment(res.assessment)
      setEditedCriteria(res.assessment.criterion_scores.map((c) => ({ ...c })))
      notify('AI evaluation refreshed from latest transcript & rubric.', 'success')
    } catch (err: any) {
      notify(err.message || 'Evaluation failed.', 'error')
    } finally {
      setRerunning(false)
    }
  }

  const handleGeneratePassport = async () => {
    if (!submission) return
    try {
      const res = await apiRequest<{ passport: { id: number; passport_code: string } }>('/passport/generate', {
        method: 'POST',
        body: JSON.stringify({
          submission_id: submission.id,
          faculty_comments: facultyComment,
          visible_to_student: releaseToStudent,
        }),
      })
      notify(`Evidence Passport ${res.passport.passport_code} created!`, 'success')
      navigate('/faculty/passports')
    } catch (err: any) {
      notify(err.message || 'Could not generate passport.', 'error')
    }
  }

  // Build highlighted transcript segments using exact character offsets
  const renderHighlightedText = (text: string, spans: EvidenceSpan[]) => {
    if (!text) return <p className="text-sm text-[#A9BDAA] italic">No extracted text available.</p>
    const valid = [...spans]
      .filter((s) => s.start_idx >= 0 && s.end_idx > s.start_idx && s.end_idx <= text.length)
      .sort((a, b) => a.start_idx - b.start_idx)

    if (!valid.length) {
      return <pre className="whitespace-pre-wrap font-sans text-sm text-[#E5EAE6] leading-relaxed">{text}</pre>
    }

    const parts: React.ReactNode[] = []
    let cursor = 0
    valid.forEach((span) => {
      if (span.start_idx < cursor) return // skip overlapping span
      if (span.start_idx > cursor) {
        parts.push(<span key={`t-${cursor}`}>{text.slice(cursor, span.start_idx)}</span>)
      }
      const active = activeSpanId === span.id
      const colorCls =
        span.alignment === 'strong'
          ? 'bg-[#173C35]/85 border-b-2 border-[#A9BDAA] text-[#F5F2E9]'
          : span.alignment === 'partial'
            ? 'bg-[#D8B36A]/22 border-b-2 border-[#D8B36A] text-[#F5F2E9]'
            : 'bg-[#E08A7B]/20 border-b-2 border-[#E08A7B] text-[#F5F2E9]'

      parts.push(
        <mark
          key={span.id}
          onClick={() => setActiveSpanId(active ? null : span.id)}
          title={`${span.criterion}: ${span.note}`}
          className={`cursor-pointer rounded px-1 py-0.5 transition-all ${colorCls} ${
            active ? 'ring-2 ring-[#D8B36A]' : ''
          }`}
        >
          {text.slice(span.start_idx, span.end_idx)}
        </mark>
      )
      cursor = span.end_idx
    })
    if (cursor < text.length) {
      parts.push(<span key="t-end">{text.slice(cursor)}</span>)
    }
    return <div className="whitespace-pre-wrap text-sm text-[#DCE4DE] leading-[1.8]">{parts}</div>
  }

  return (
    <DashboardLayout
      role="faculty"
      title="AI Assessment Analysis"
      subtitle="Inspect OCR extraction, verify highlighted evidence, edit partial marks, and record faculty judgment."
    >
      {loading ? (
        <LoadingSkeleton rows={6} />
      ) : !submission ? (
        <div className="rounded-2xl border border-[#A9BDAA]/15 bg-[#162330]/60 p-8 text-center">
          <p className="text-sm text-[#A9BDAA]">Upload a submission first to begin assessment analysis.</p>
          <Link to="/faculty/submissions" className="inline-block mt-4 rounded-full bg-[#D8B36A] px-5 py-2 text-xs font-semibold text-[#101A24]">
            Go to Submissions
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Top Selector & Action Ribbon */}
          <div className="rounded-2xl bg-[#162330]/75 border border-[#A9BDAA]/15 p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={submission.id}
                onChange={(e) => navigate(`/faculty/assessments/${e.target.value}`)}
                className="rounded-xl border border-[#A9BDAA]/25 bg-[#101A24] px-3.5 py-2 text-sm text-[#F5F2E9] max-w-xs"
              >
                {allSubs.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.student_name} — {s.title}
                  </option>
                ))}
              </select>
              <StatusBadge {...statusToBadge(assessment?.review_status || submission.status)} dot />
              {assessment?.ai_mode === 'demo' && (
                <StatusBadge label="DEMO LOCAL AI" tone="blue" />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleRerunAI}
                disabled={rerunning}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#A9BDAA]/28 px-3.5 py-1.5 text-xs font-medium text-[#F5F2E9] hover:border-[#8EB8D8]"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${rerunning ? 'animate-spin' : ''}`} />
                Re-run AI
              </button>
              <Link
                to={`/faculty/viva?student=${submission.student_id}&submission=${submission.id}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#8EB8D8]/35 bg-[#8EB8D8]/10 px-3.5 py-1.5 text-xs font-medium text-[#8EB8D8] hover:bg-[#8EB8D8]/20"
              >
                <Mic className="w-3.5 h-3.5" />
                AI Viva
              </Link>
              <button
                onClick={handleGeneratePassport}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#173C35] border border-[#D8B36A]/40 px-3.5 py-1.5 text-xs font-medium text-[#F5F2E9] hover:bg-[#1F4E45]"
              >
                <FileCheck2 className="w-3.5 h-3.5 text-[#D8B36A]" />
                Issue Passport
              </button>
            </div>
          </div>

          {/* Split Workspace */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            {/* LEFT: OCR Document & Evidence Highlights */}
            <div className="xl:col-span-6 space-y-5">
              <div className="rounded-2xl bg-[#162330]/70 border border-[#A9BDAA]/15 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#A9BDAA]/12">
                  <div>
                    <h2 className="font-display text-base font-semibold text-[#F5F2E9]">{submission.title}</h2>
                    <p className="text-[11px] font-mono text-[#A9BDAA]">
                      {submission.ocr_provider} · OCR Confidence {Math.round(submission.ocr_confidence * 100)}%
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setViewMode('highlighted')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-mono ${viewMode === 'highlighted' ? 'bg-[#173C35] text-[#F5F2E9]' : 'text-[#A9BDAA]'}`}
                    >
                      Evidence
                    </button>
                    <button
                      onClick={() => setViewMode('original')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-mono flex items-center gap-1 ${viewMode === 'original' ? 'bg-[#173C35] text-[#F5F2E9]' : 'text-[#A9BDAA]'}`}
                    >
                      <Eye className="w-3 h-3" /> Original
                    </button>
                    <button
                      onClick={() => setEditingTranscript((v) => !v)}
                      className="p-1.5 rounded-lg text-[#A9BDAA] hover:text-[#D8B36A]"
                      title="Edit OCR transcript"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {viewMode === 'original' ? (
                  <div className="rounded-xl bg-[#101A24] border border-[#A9BDAA]/15 p-4 space-y-3">
                    {['png', 'jpg', 'jpeg'].includes(submission.file_type) ? (
                      <img
                        src={buildAuthenticatedUrl(submission.file_url)}
                        alt={submission.file_name}
                        className="w-full rounded-lg border border-[#A9BDAA]/20"
                      />
                    ) : (
                      <div className="text-center py-8 space-y-3">
                        <p className="text-sm text-[#C6D1CA] font-mono">{submission.file_name}</p>
                        <p className="text-xs text-[#A9BDAA]">Original file stored securely ({(submission.file_size / 1024).toFixed(1)} KB).</p>
                        <a
                          href={buildAuthenticatedUrl(`${submission.file_url}?download=true`)}
                          className="inline-flex items-center gap-2 rounded-full bg-[#D8B36A] px-4 py-2 text-xs font-semibold text-[#101A24]"
                        >
                          <Download className="w-3.5 h-3.5" /> Download Original File
                        </a>
                      </div>
                    )}
                  </div>
                ) : editingTranscript ? (
                  <div className="space-y-2.5">
                    <textarea
                      rows={12}
                      value={transcriptDraft}
                      onChange={(e) => setTranscriptDraft(e.target.value)}
                      className="w-full rounded-xl border border-[#D8B36A]/45 bg-[#101A24] p-3.5 text-sm font-mono text-[#F5F2E9]"
                    />
                    <div className="flex justify-end gap-2">
                      <button onClick={() => setEditingTranscript(false)} className="px-3 py-1.5 text-xs text-[#A9BDAA]">Cancel</button>
                      <button onClick={handleSaveTranscript} className="rounded-full bg-[#D8B36A] px-4 py-1.5 text-xs font-semibold text-[#101A24]">
                        Save Transcript
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl bg-[#101A24]/90 border border-[#A9BDAA]/12 p-4">
                    {renderHighlightedText(submission.extracted_text || '', assessment?.evidence_spans || [])}
                    <div className="mt-4 pt-3 border-t border-[#A9BDAA]/10 flex flex-wrap gap-3 text-[11px] font-mono text-[#A9BDAA]">
                      <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-[#173C35] border border-[#A9BDAA]" /> Strong Evidence</span>
                      <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-[#D8B36A]/35 border border-[#D8B36A]" /> Partial Credit</span>
                      <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-[#E08A7B]/30 border border-[#E08A7B]" /> Weak / Manual Review</span>
                    </div>
                  </div>
                )}

                {rubric && (
                  <div className="rounded-xl bg-[#101A24]/60 border border-[#A9BDAA]/12 p-3.5 space-y-1">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[#8EB8D8]">
                      Reference Prompt · {rubric.title}
                    </div>
                    <p className="text-xs text-[#C6D1CA] leading-relaxed">{rubric.question_prompt}</p>
                  </div>
                )}
              </div>

              {/* Consistency Indicators (Faculty Only) */}
              {assessment?.inconsistencies && assessment.inconsistencies.length > 0 && (
                <div className="rounded-2xl bg-[#162330]/70 border border-[#D8B36A]/35 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-[#E5C88B]">
                    <AlertTriangle className="w-4 h-4" />
                    <h3 className="font-display text-sm font-semibold">
                      Cross-Submission Consistency Indicators (Faculty Review Only)
                    </h3>
                  </div>
                  <p className="text-[11px] text-[#A9BDAA]">
                    These observations are diagnostic indicators for constructive review — never automatic misconduct findings.
                  </p>
                  {assessment.inconsistencies.map((inc) => (
                    <div key={inc.id} className="rounded-xl bg-[#101A24]/85 border border-[#D8B36A]/25 p-3.5 space-y-2 text-xs">
                      <div className="flex justify-between font-medium text-[#F5F2E9]">
                        <span>{inc.concept}</span>
                        <span className="font-mono text-[#D8B36A]">{inc.source_title}</span>
                      </div>
                      <p className="text-[#C6D1CA] leading-relaxed">{inc.indicator_note}</p>
                      {(inc.quote_current || inc.quote_prior) && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
                          <div className="rounded-lg bg-[#162330] p-2 text-[#8EB8D8]">Current: “{inc.quote_current}”</div>
                          <div className="rounded-lg bg-[#162330] p-2 text-[#E5C88B]">Prior: “{inc.quote_prior}”</div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* RIGHT: Rubric Criterion Scoring & Faculty Override */}
            <div className="xl:col-span-6 space-y-5">
              <div className="rounded-2xl bg-[#162330]/70 border border-[#A9BDAA]/15 p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#A9BDAA]/12">
                  <div>
                    <div className="text-xs font-mono uppercase tracking-wider text-[#A9BDAA] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#D8B36A]" />
                      {assessment?.engine_label || 'Rubric Evaluation'}
                    </div>
                    <div className="font-display text-3xl font-semibold text-[#F5F2E9] mt-1">
                      {liveTotal.toFixed(1)}{' '}
                      <span className="text-lg text-[#A9BDAA] font-normal">/ {assessment?.max_score.toFixed(1) || '20.0'}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-right">
                    <div className="rounded-xl bg-[#101A24] border border-[#A9BDAA]/15 px-3 py-2">
                      <div className="text-[10px] text-[#A9BDAA] font-mono">CONFIDENCE</div>
                      <div className="font-mono text-sm font-semibold text-[#8EB8D8]">
                        {Math.round((assessment?.confidence_score || 0) * 100)}%
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#101A24] border border-[#A9BDAA]/15 px-3 py-2">
                      <div className="text-[10px] text-[#A9BDAA] font-mono">SEMANTIC SIM</div>
                      <div className="font-mono text-sm font-semibold text-[#A9BDAA]">
                        {assessment?.semantic_similarity.toFixed(2) || '0.00'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Editable Criterion Cards */}
                <div className="space-y-3.5">
                  {editedCriteria.map((c, idx) => (
                    <div key={c.id} className="rounded-xl bg-[#101A24]/85 border border-[#A9BDAA]/15 p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-display text-sm font-semibold text-[#F5F2E9]">{c.criterion_name}</h4>
                            {c.overridden_by_faculty && (
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#D8B36A]/20 text-[#E5C88B]">
                                EDITED
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#A9BDAA] mt-0.5">{c.description}</p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <input
                            type="number"
                            step="0.5"
                            min={0}
                            max={c.max_marks}
                            value={c.final_score}
                            onChange={(e) => {
                              const val = Math.max(0, Math.min(c.max_marks, Number(e.target.value)))
                              setEditedCriteria((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, final_score: val } : item))
                              )
                            }}
                            className="w-16 rounded-lg border border-[#D8B36A]/40 bg-[#162330] px-2 py-1 text-center font-mono text-sm text-[#D8B36A]"
                          />
                          <span className="font-mono text-xs text-[#A9BDAA]">/ {c.max_marks}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-[11px] font-mono text-[#8EB8D8]">
                        <span>AI Draft: {c.ai_score}/{c.max_marks}</span>
                        <span>·</span>
                        <span>Confidence: {Math.round(c.confidence * 100)}%</span>
                      </div>

                      <textarea
                        rows={2}
                        value={c.feedback}
                        onChange={(e) => {
                          const v = e.target.value
                          setEditedCriteria((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, feedback: v } : item))
                          )
                        }}
                        className="w-full rounded-lg border border-[#A9BDAA]/18 bg-[#162330]/75 px-3 py-2 text-xs text-[#DCE4DE] focus:outline-none focus:border-[#D8B36A]"
                      />
                    </div>
                  ))}
                </div>

                {/* Faculty Comments & Release Controls */}
                <div className="space-y-3 pt-2 border-t border-[#A9BDAA]/12">
                  <label className="block text-xs font-medium text-[#D6DDD7]">Overall Faculty Comment (Visible to Student when released)</label>
                  <textarea
                    rows={3}
                    value={facultyComment}
                    onChange={(e) => setFacultyComment(e.target.value)}
                    placeholder="Add constructive, evidence-backed feedback for this student..."
                    className="w-full rounded-xl border border-[#A9BDAA]/20 bg-[#101A24] px-3.5 py-2.5 text-sm text-[#F5F2E9] focus:outline-none focus:border-[#D8B36A]"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <div className="flex flex-wrap items-center gap-3">
                      <select
                        value={reviewStatus}
                        onChange={(e) => setReviewStatus(e.target.value as any)}
                        className="rounded-xl border border-[#A9BDAA]/22 bg-[#101A24] px-3 py-2 text-xs font-mono text-[#F5F2E9]"
                      >
                        <option value="ai_draft">AI Draft</option>
                        <option value="faculty_reviewed">Faculty Reviewed</option>
                        <option value="approved">Approved</option>
                        <option value="released">Released to Student</option>
                      </select>

                      <label className="inline-flex items-center gap-2 text-xs text-[#C6D1CA] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={releaseToStudent}
                          onChange={(e) => setReleaseToStudent(e.target.checked)}
                          className="rounded accent-[#D8B36A]"
                        />
                        Release to Student Portal
                      </label>
                    </div>

                    <button
                      onClick={handleSave}
                      disabled={saving}
                      className="inline-flex items-center gap-2 rounded-full bg-[#D8B36A] px-5 py-2.5 text-xs font-semibold text-[#101A24] hover:bg-[#E5C88B] disabled:opacity-60"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {saving ? 'Saving...' : 'Save Faculty Review'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Audit History */}
              {assessment?.audit_logs && assessment.audit_logs.length > 0 && (
                <div className="rounded-2xl bg-[#162330]/60 border border-[#A9BDAA]/12 p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#A9BDAA]">
                    <History className="w-3.5 h-3.5 text-[#8EB8D8]" /> Assessment Review History
                  </div>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {assessment.audit_logs.map((log) => (
                      <div key={log.id} className="flex items-start justify-between gap-3 text-xs border-b border-[#A9BDAA]/8 pb-2 last:border-0">
                        <div>
                          <span className="font-medium text-[#F5F2E9]">{log.action}</span>
                          <span className="text-[#A9BDAA]"> — {log.detail}</span>
                          <div className="text-[10.5px] font-mono text-[#8EB8D8] mt-0.5">{log.actor_name}</div>
                        </div>
                        <span className="font-mono text-[10px] text-[#A9BDAA] shrink-0">
                          {log.created_at.slice(0, 16).replace('T', ' ')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {releaseToStudent && (
                <div className="rounded-xl bg-[#173C35]/45 border border-[#A9BDAA]/25 px-4 py-2.5 text-xs text-[#C8DFCA] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#A9BDAA]" />
                  Marks and feedback are visible in the Student Portal (internal indicators remain faculty-only).
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
