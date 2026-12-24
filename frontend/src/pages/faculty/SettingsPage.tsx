import { useEffect, useState } from 'react'
import { Save, ShieldCheck, Sparkles } from 'lucide-react'
import { DashboardLayout } from '../../components/DashboardLayout'
import { apiRequest } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { useToast } from '../../lib/toast'
import type { AIStatus } from '../../types'

export function SettingsPage() {
  const { user, preferences, refreshUser } = useAuth()
  const { notify } = useToast()

  const [fullName, setFullName] = useState(user?.full_name || '')
  const [title, setTitle] = useState(user?.title || '')
  const [department, setDepartment] = useState(user?.department || '')
  const [institution, setInstitution] = useState(user?.institution || '')
  const [requireHumanReview, setRequireHumanReview] = useState(preferences?.require_human_review ?? true)
  const [emailAlerts, setEmailAlerts] = useState(preferences?.email_alerts ?? true)
  const [aiStatus, setAiStatus] = useState<AIStatus | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    apiRequest<AIStatus>('/dashboard/ai-status').then(setAiStatus).catch(() => {})
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await apiRequest('/auth/settings', {
        method: 'PUT',
        body: JSON.stringify({
          full_name: fullName,
          title,
          department,
          institution,
          preferences: {
            require_human_review: requireHumanReview,
            email_alerts: emailAlerts,
          },
        }),
      })
      await refreshUser()
      notify('Settings saved successfully.', 'success')
    } catch (err: any) {
      notify(err.message || 'Could not save settings.', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <DashboardLayout
      role="faculty"
      title="Settings & AI Configuration"
      subtitle="Manage your institutional profile, review policies, and inspect active OCR/LLM engine status."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form onSubmit={handleSave} className="lg:col-span-7 rounded-2xl bg-[#162330]/70 border border-[#A9BDAA]/15 p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#F5F2E9]">Faculty Profile</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#A9BDAA] mb-1">Full Name</label>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-xl border border-[#A9BDAA]/22 bg-[#101A24] px-3.5 py-2.5 text-sm text-[#F5F2E9]" />
            </div>
            <div>
              <label className="block text-xs text-[#A9BDAA] mb-1">Academic Title</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-xl border border-[#A9BDAA]/22 bg-[#101A24] px-3.5 py-2.5 text-sm text-[#F5F2E9]" />
            </div>
            <div>
              <label className="block text-xs text-[#A9BDAA] mb-1">Institution</label>
              <input value={institution} onChange={(e) => setInstitution(e.target.value)} className="w-full rounded-xl border border-[#A9BDAA]/22 bg-[#101A24] px-3.5 py-2.5 text-sm text-[#F5F2E9]" />
            </div>
            <div>
              <label className="block text-xs text-[#A9BDAA] mb-1">Department</label>
              <input value={department} onChange={(e) => setDepartment(e.target.value)} className="w-full rounded-xl border border-[#A9BDAA]/22 bg-[#101A24] px-3.5 py-2.5 text-sm text-[#F5F2E9]" />
            </div>
          </div>

          <div className="pt-4 border-t border-[#A9BDAA]/12 space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#F5F2E9] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#D8B36A]" /> Integrity &amp; Review Preferences
            </h3>
            <label className="flex items-start gap-3 text-sm text-[#C6D1CA] cursor-pointer">
              <input type="checkbox" checked={requireHumanReview} onChange={(e) => setRequireHumanReview(e.target.checked)} className="mt-1 accent-[#D8B36A]" />
              <span>Require explicit faculty approval before releasing AI draft marks or Evidence Passports to students.</span>
            </label>
            <label className="flex items-start gap-3 text-sm text-[#C6D1CA] cursor-pointer">
              <input type="checkbox" checked={emailAlerts} onChange={(e) => setEmailAlerts(e.target.checked)} className="mt-1 accent-[#D8B36A]" />
              <span>Highlight conceptual consistency indicators on the Overview queue.</span>
            </label>
          </div>

          <div className="pt-3">
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-[#D8B36A] px-6 py-2.5 text-sm font-semibold text-[#101A24] hover:bg-[#E5C88B]">
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>
        </form>

        <div className="lg:col-span-5 rounded-2xl bg-[#162330]/70 border border-[#8EB8D8]/25 p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#8EB8D8] font-mono text-xs uppercase tracking-wider">
            <Sparkles className="w-4 h-4 text-[#D8B36A]" /> AI Processing Engine Status
          </div>
          {aiStatus ? (
            <div className="space-y-3 text-sm">
              <div className="rounded-xl bg-[#101A24] border border-[#A9BDAA]/15 p-3.5">
                <div className="text-[11px] font-mono text-[#A9BDAA]">ACTIVE MODE</div>
                <div className="font-display font-semibold text-[#F5F2E9] mt-0.5">{aiStatus.engine_label}</div>
              </div>
              <div className="space-y-2 text-xs font-mono text-[#C6D1CA]">
                <div className="flex justify-between py-1.5 border-b border-[#A9BDAA]/10">
                  <span className="text-[#A9BDAA]">LLM Evaluator</span>
                  <span>{aiStatus.models.llm}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#A9BDAA]/10">
                  <span className="text-[#A9BDAA]">OCR Model Hook</span>
                  <span>{aiStatus.models.ocr}</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-[#A9BDAA]">Embeddings</span>
                  <span>{aiStatus.models.embeddings}</span>
                </div>
              </div>
              <p className="text-xs text-[#A9BDAA] leading-relaxed rounded-xl bg-[#173C35]/35 border border-[#A9BDAA]/20 p-3">
                {aiStatus.disclaimer}
              </p>
            </div>
          ) : (
            <p className="text-xs text-[#A9BDAA]">Loading engine diagnostics...</p>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
