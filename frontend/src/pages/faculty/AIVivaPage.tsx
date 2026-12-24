import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CheckCircle2, Mic, MicOff, Play, Send, Sparkles } from 'lucide-react'
import { DashboardLayout } from '../../components/DashboardLayout'
import { StatusBadge } from '../../components/StatusBadge'
import { apiRequest } from '../../lib/api'
import { useToast } from '../../lib/toast'
import type { StudentSummaryRow, Submission, VivaSession } from '../../types'

export function AIVivaPage() {
  const [searchParams] = useSearchParams()
  const { notify } = useToast()

  const [students, setStudents] = useState<StudentSummaryRow[]>([])
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [sessions, setSessions] = useState<VivaSession[]>([])
  const [activeSession, setActiveSession] = useState<VivaSession | null>(null)

  const [studentId, setStudentId] = useState(searchParams.get('student') || '')
  const [submissionId, setSubmissionId] = useState(searchParams.get('submission') || '')
  const [topic, setTopic] = useState('')
  const [answer, setAnswer] = useState('')
  const [inputMode, setInputMode] = useState<'text' | 'voice'>('text')
  const [listening, setListening] = useState(false)
  const [starting, setStarting] = useState(false)
  const [sending, setSending] = useState(false)

  const recRef = useRef<any>(null)

  const loadMeta = async () => {
    try {
      const [stRes, subRes, vRes] = await Promise.all([
        apiRequest<{ students: StudentSummaryRow[] }>('/dashboard/students'),
        apiRequest<{ submissions: Submission[] }>('/submissions'),
        apiRequest<{ sessions: VivaSession[] }>('/viva'),
      ])
      setStudents(stRes.students)
      setSubmissions(subRes.submissions)
      setSessions(vRes.sessions)
      if (!studentId && stRes.students[0]) setStudentId(String(stRes.students[0].id))
    } catch (err: any) {
      notify(err.message || 'Failed to load viva workspace.', 'error')
    }
  }

  useEffect(() => {
    loadMeta()
  }, [])

  const openSession = async (id: number) => {
    try {
      const res = await apiRequest<{ session: VivaSession }>(`/viva/${id}`)
      setActiveSession(res.session)
    } catch (err: any) {
      notify(err.message || 'Failed to open session.', 'error')
    }
  }

  const handleStart = async () => {
    if (!studentId) {
      notify('Please select a student first.', 'error')
      return
    }
    setStarting(true)
    try {
      const res = await apiRequest<{ session: VivaSession }>('/viva/start', {
        method: 'POST',
        body: JSON.stringify({
          student_id: Number(studentId),
          submission_id: submissionId ? Number(submissionId) : undefined,
          topic: topic || undefined,
        }),
      })
      setActiveSession(res.session)
      setSessions((prev) => [res.session, ...prev])
      notify('Adaptive micro-viva session started!', 'success')
    } catch (err: any) {
      notify(err.message || 'Could not start viva.', 'error')
    } finally {
      setStarting(false)
    }
  }

  const handleSendAnswer = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeSession || !answer.trim()) return
    setSending(true)
    try {
      const res = await apiRequest<{ session: VivaSession }>(`/viva/${activeSession.id}/answer`, {
        method: 'POST',
        body: JSON.stringify({ answer: answer.trim(), input_mode: inputMode }),
      })
      setActiveSession(res.session)
      setAnswer('')
      setInputMode('text')
      setSessions((prev) => prev.map((s) => (s.id === res.session.id ? res.session : s)))
      if (res.session.status === 'completed') {
        notify('Micro-viva completed and review report generated!', 'success')
      }
    } catch (err: any) {
      notify(err.message || 'Failed to evaluate answer.', 'error')
    } finally {
      setSending(false)
    }
  }

  const toggleVoice = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRec) {
      notify('Speech recognition is not supported in this browser. Please type your response.', 'info')
      return
    }
    if (listening && recRef.current) {
      recRef.current.stop()
      setListening(false)
      return
    }
    const rec = new SpeechRec()
    rec.lang = 'en-US'
    rec.interimResults = true
    rec.continuous = true
    rec.onresult = (event: any) => {
      let transcript = ''
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript + ' '
      }
      setAnswer(transcript.trim())
      setInputMode('voice')
    }
    rec.onerror = () => setListening(false)
    rec.onend = () => setListening(false)
    recRef.current = rec
    rec.start()
    setListening(true)
  }

  const studentSubs = submissions.filter((s) => String(s.student_id) === studentId)

  return (
    <DashboardLayout
      role="faculty"
      title="Adaptive AI Micro-Viva"
      subtitle="Generate personalized oral questions from written answers and compare oral vs. written reasoning."
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left Setup & History */}
        <div className="xl:col-span-4 space-y-5">
          <div className="rounded-2xl bg-[#162330]/75 border border-[#A9BDAA]/15 p-5 space-y-3.5">
            <h2 className="font-display text-base font-semibold text-[#F5F2E9] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#D8B36A]" />
              Start New Micro-Viva
            </h2>
            <div>
              <label className="block text-xs text-[#A9BDAA] mb-1">1. Select Student</label>
              <select
                value={studentId}
                onChange={(e) => {
                  setStudentId(e.target.value)
                  setSubmissionId('')
                }}
                className="w-full rounded-xl border border-[#A9BDAA]/22 bg-[#101A24] px-3 py-2 text-sm text-[#F5F2E9]"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>{s.full_name} ({s.student_id_code})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#A9BDAA] mb-1">2. Ground in Submission (Optional)</label>
              <select
                value={submissionId}
                onChange={(e) => setSubmissionId(e.target.value)}
                className="w-full rounded-xl border border-[#A9BDAA]/22 bg-[#101A24] px-3 py-2 text-sm text-[#F5F2E9]"
              >
                <option value="">General Concept Check</option>
                {studentSubs.map((s) => (
                  <option key={s.id} value={s.id}>{s.title}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#A9BDAA] mb-1">3. Focus Topic (Optional)</label>
              <input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Quicksort Worst-Case Complexity"
                className="w-full rounded-xl border border-[#A9BDAA]/22 bg-[#101A24] px-3 py-2 text-sm text-[#F5F2E9]"
              />
            </div>
            <button
              onClick={handleStart}
              disabled={starting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#D8B36A] px-5 py-2.5 text-sm font-semibold text-[#101A24] hover:bg-[#E5C88B] disabled:opacity-60"
            >
              <Play className="w-4 h-4" />
              {starting ? 'Generating Prompts...' : 'Launch Adaptive Viva'}
            </button>
          </div>

          <div className="rounded-2xl bg-[#162330]/65 border border-[#A9BDAA]/14 p-4 space-y-2.5">
            <h3 className="font-display text-sm font-semibold text-[#F5F2E9]">Recent Sessions ({sessions.length})</h3>
            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {sessions.map((s) => (
                <button
                  key={s.id}
                  onClick={() => openSession(s.id)}
                  className={`w-full text-left rounded-xl p-3 border transition-colors ${
                    activeSession?.id === s.id
                      ? 'bg-[#173C35]/55 border-[#D8B36A]/50'
                      : 'bg-[#101A24]/75 border-[#A9BDAA]/12 hover:border-[#A9BDAA]/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#F5F2E9] truncate">{s.student_name}</span>
                    <StatusBadge
                      label={s.status === 'completed' ? 'DONE' : 'LIVE'}
                      tone={s.status === 'completed' ? 'green' : 'blue'}
                    />
                  </div>
                  <div className="text-[11px] text-[#A9BDAA] truncate mt-1">{s.topic}</div>
                  {s.overall_alignment > 0 && (
                    <div className="text-[10.5px] font-mono text-[#D8B36A] mt-1">
                      Alignment: {Math.round(s.overall_alignment * 100)}% · {s.oral_score.toFixed(1)}/10
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Interactive Dialogue */}
        <div className="xl:col-span-8 rounded-2xl bg-[#162330]/70 border border-[#A9BDAA]/15 p-5 sm:p-6 flex flex-col min-h-[600px]">
          {!activeSession ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center max-w-md mx-auto">
              <div className="w-14 h-14 rounded-2xl bg-[#173C35]/60 border border-[#D8B36A]/35 flex items-center justify-center text-[#D8B36A] mb-4">
                <Mic className="w-6 h-6" />
              </div>
              <h3 className="font-display text-xl font-semibold text-[#F5F2E9]">Ready for Adaptive Oral Review</h3>
              <p className="text-sm text-[#A9BDAA] mt-2 leading-relaxed">
                Select a student and submission on the left to generate personalized viva questions, or
                click any previous session to inspect the oral–written comparison report.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#A9BDAA]/12">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-[#8EB8D8]">{activeSession.student_name}</span>
                    <StatusBadge
                      label={activeSession.status.toUpperCase()}
                      tone={activeSession.status === 'completed' ? 'green' : 'blue'}
                    />
                    <StatusBadge label="DEMO AI" tone="gold" />
                  </div>
                  <h2 className="font-display text-lg font-semibold text-[#F5F2E9] mt-1">{activeSession.topic}</h2>
                </div>
                <div className="text-right">
                  <div className="text-[10px] font-mono text-[#A9BDAA]">ORAL–WRITTEN ALIGN</div>
                  <div className="font-mono text-xl font-semibold text-[#D8B36A]">
                    {Math.round((activeSession.overall_alignment || 0) * 100)}%
                  </div>
                </div>
              </div>

              {/* Conversation Thread */}
              <div className="flex-1 overflow-y-auto py-5 space-y-4">
                {(activeSession.messages || []).map((msg) => {
                  if (msg.role === 'question') {
                    return (
                      <div key={msg.id} className="rounded-2xl bg-[#101A24] border border-[#8EB8D8]/30 p-4 max-w-2xl space-y-2">
                        <div className="flex items-center justify-between text-[10.5px] font-mono text-[#8EB8D8]">
                          <span>EDUPROOF AI PROMPT</span>
                          <span>{msg.concept_tag}</span>
                        </div>
                        <p className="text-sm text-[#F5F2E9] leading-relaxed">{msg.content}</p>
                        {msg.reference_excerpt && (
                          <div className="text-[11px] font-mono text-[#A9BDAA] border-l-2 border-[#D8B36A]/50 pl-2.5">
                            Grounded in: “{msg.reference_excerpt}”
                          </div>
                        )}
                      </div>
                    )
                  }
                  if (msg.role === 'answer') {
                    return (
                      <div key={msg.id} className="rounded-2xl bg-[#173C35]/55 border border-[#A9BDAA]/30 p-4 max-w-2xl ml-auto space-y-1.5">
                        <div className="flex items-center justify-between text-[10.5px] font-mono text-[#A9BDAA]">
                          <span className="flex items-center gap-1">
                            {msg.input_mode === 'voice' && <Mic className="w-3 h-3 text-[#D8B36A]" />}
                            STUDENT RESPONSE ({msg.input_mode.toUpperCase()})
                          </span>
                        </div>
                        <p className="text-sm text-[#F5F2E9] leading-relaxed">{msg.content}</p>
                      </div>
                    )
                  }
                  return (
                    <div key={msg.id} className="rounded-xl bg-[#D8B36A]/10 border border-[#D8B36A]/35 px-4 py-3 text-xs space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-[#E5C88B]">{msg.content}</span>
                        <span className="font-mono font-semibold text-[#D8B36A]">
                          {Math.round((msg.alignment_score || 0) * 100)}% align · {msg.evaluation?.oral_score_10 ?? '—'}/10
                        </span>
                      </div>
                      {msg.evaluation?.strengths && (
                        <p className="text-[#C6D1CA]">{msg.evaluation.strengths}</p>
                      )}
                    </div>
                  )
                })}

                {activeSession.status === 'completed' && activeSession.summary_report?.summary_note && (
                  <div className="rounded-2xl bg-[#173C35]/40 border border-[#A9BDAA]/35 p-5 space-y-2 mt-4">
                    <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#B8D4B9]">
                      <CheckCircle2 className="w-4 h-4" />
                      Faculty Review Summary Report
                    </div>
                    <p className="text-sm text-[#F5F2E9] leading-relaxed">{activeSession.summary_report.summary_note}</p>
                    {activeSession.summary_report.recommendation && (
                      <p className="text-xs text-[#D8B36A]">Recommendation: {activeSession.summary_report.recommendation}</p>
                    )}
                  </div>
                )}
              </div>

              {/* Response Composer */}
              {activeSession.status === 'in_progress' && (
                <form onSubmit={handleSendAnswer} className="pt-4 border-t border-[#A9BDAA]/12 space-y-3">
                  <div className="relative">
                    <textarea
                      rows={3}
                      value={answer}
                      onChange={(e) => setAnswer(e.target.value)}
                      placeholder="Type the student's oral explanation or click Voice Input to dictate..."
                      className="w-full rounded-xl border border-[#A9BDAA]/22 bg-[#101A24] px-4 py-3 text-sm text-[#F5F2E9] focus:outline-none focus:border-[#D8B36A]"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={toggleVoice}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium transition-colors ${
                        listening
                          ? 'border-[#E08A7B] bg-[#E08A7B]/20 text-[#F4B3A8]'
                          : 'border-[#A9BDAA]/28 bg-[#101A24] text-[#C6D1CA] hover:border-[#D8B36A]'
                      }`}
                    >
                      {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                      {listening ? 'Stop Listening' : 'Voice Input'}
                    </button>
                    <button
                      type="submit"
                      disabled={sending || answer.trim().length < 5}
                      className="inline-flex items-center gap-2 rounded-full bg-[#D8B36A] px-5 py-2 text-xs font-semibold text-[#101A24] hover:bg-[#E5C88B] disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {sending ? 'Evaluating...' : 'Evaluate & Continue'}
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
