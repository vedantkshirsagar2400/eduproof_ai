import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { KeyRound, CheckCircle2 } from 'lucide-react'
import { Logo } from '../components/Logo'
import { apiRequest } from '../lib/api'
import { useToast } from '../lib/toast'

export function ForgotPasswordPage() {
  const { notify } = useToast()
  const navigate = useNavigate()
  const [step, setStep] = useState<'request' | 'reset' | 'done'>('request')
  const [email, setEmail] = useState('')
  const [token, setToken] = useState('')
  const [demoToken, setDemoToken] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await apiRequest<{ message: string; demo_reset_token?: string }>(
        '/auth/forgot-password',
        { method: 'POST', body: JSON.stringify({ email }) }
      )
      if (res.demo_reset_token) {
        setDemoToken(res.demo_reset_token)
        setToken(res.demo_reset_token)
      }
      setStep('reset')
      notify('Reset instructions generated.', 'info')
    } catch (err: any) {
      setError(err.message || 'Unable to process request.')
    } finally {
      setLoading(false)
    }
  }

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, new_password: newPassword }),
      })
      setStep('done')
      notify('Password updated successfully.', 'success')
    } catch (err: any) {
      setError(err.message || 'Invalid or expired reset token.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#101A24] bg-academic-grid flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-[#A9BDAA]/18 bg-[#0E1822] p-8 shadow-soft">
        <Link to="/" className="inline-block mb-6"><Logo size="sm" /></Link>

        {step === 'done' ? (
          <div className="text-center space-y-4 py-4">
            <CheckCircle2 className="w-10 h-10 text-[#A9BDAA] mx-auto" />
            <h1 className="font-display text-2xl font-semibold text-[#F5F2E9]">Password Reset Complete</h1>
            <p className="text-sm text-[#A9BDAA]">Your password has been updated securely.</p>
            <button
              onClick={() => navigate('/login')}
              className="w-full rounded-full bg-[#D8B36A] px-6 py-3 text-sm font-semibold text-[#101A24]"
            >
              Return to Sign In
            </button>
          </div>
        ) : step === 'request' ? (
          <>
            <div className="w-10 h-10 rounded-xl bg-[#173C35]/60 border border-[#D8B36A]/30 flex items-center justify-center text-[#D8B36A] mb-4">
              <KeyRound className="w-5 h-5" />
            </div>
            <h1 className="font-display text-2xl font-semibold text-[#F5F2E9]">Reset your password</h1>
            <p className="text-sm text-[#A9BDAA] mt-1">
              Enter your institutional email and we’ll generate a one-time reset token.
            </p>
            <form onSubmit={handleRequest} className="mt-6 space-y-4">
              {error && <div className="rounded-xl border border-[#E08A7B]/40 bg-[#E08A7B]/10 px-4 py-2.5 text-sm text-[#F4B3A8]">{error}</div>}
              <div>
                <label className="block text-xs font-medium text-[#D6DDD7] mb-1">Email Address</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="dr.elena.vance@meridian.edu"
                  className="w-full rounded-xl border border-[#A9BDAA]/22 bg-[#162330]/70 px-4 py-2.5 text-sm text-[#F5F2E9] focus:outline-none focus:border-[#D8B36A]"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-[#D8B36A] px-6 py-3 text-sm font-semibold text-[#101A24] hover:bg-[#E5C88B] disabled:opacity-60"
              >
                {loading ? 'Generating...' : 'Send Reset Instructions'}
              </button>
            </form>
          </>
        ) : (
          <>
            <h1 className="font-display text-2xl font-semibold text-[#F5F2E9]">Set a new password</h1>
            {demoToken && (
              <div className="mt-3 rounded-xl border border-[#D8B36A]/35 bg-[#D8B36A]/10 p-3 text-xs text-[#E5C88B]">
                <span className="font-mono uppercase tracking-wider">Demo Mode Token:</span>
                <div className="font-mono break-all mt-1 text-[#F5F2E9]">{demoToken}</div>
              </div>
            )}
            <form onSubmit={handleReset} className="mt-5 space-y-4">
              {error && <div className="rounded-xl border border-[#E08A7B]/40 bg-[#E08A7B]/10 px-4 py-2.5 text-sm text-[#F4B3A8]">{error}</div>}
              <div>
                <label className="block text-xs font-medium text-[#D6DDD7] mb-1">Reset Token</label>
                <input
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="w-full rounded-xl border border-[#A9BDAA]/22 bg-[#162330]/70 px-4 py-2.5 text-xs font-mono text-[#F5F2E9] focus:outline-none focus:border-[#D8B36A]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D6DDD7] mb-1">New Password (min 8 characters)</label>
                <input
                  required
                  type="password"
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#A9BDAA]/22 bg-[#162330]/70 px-4 py-2.5 text-sm text-[#F5F2E9] focus:outline-none focus:border-[#D8B36A]"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-[#D8B36A] px-6 py-3 text-sm font-semibold text-[#101A24] hover:bg-[#E5C88B] disabled:opacity-60"
              >
                {loading ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </>
        )}

        <div className="mt-6 text-center">
          <Link to="/login" className="text-xs text-[#A9BDAA] hover:text-[#F5F2E9]">
            ← Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  )
}
