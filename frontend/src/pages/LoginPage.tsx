import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Lock, Mail, Sparkles } from 'lucide-react'
import { Logo } from '../components/Logo'
import { useAuth } from '../lib/auth'
import { useToast } from '../lib/toast'

export function LoginPage() {
  const { login } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const user = await login(email, password)
      notify(`Welcome back, ${user.full_name}`, 'success')
      navigate(user.role === 'faculty' ? '/faculty' : '/student', { replace: true })
    } catch (err: any) {
      setError(err.message || 'Unable to sign in.')
    } finally {
      setLoading(false)
    }
  }

  const fillDemo = (role: 'faculty' | 'student') => {
    setError('')
    if (role === 'faculty') {
      setEmail('dr.elena.vance@meridian.edu')
      setPassword('EduProof2026!')
    } else {
      setEmail('aarav.mehta@meridian.edu')
      setPassword('Student2026!')
    }
  }

  return (
    <div className="min-h-screen bg-[#101A24] bg-academic-grid flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-[#A9BDAA]/18 shadow-soft">
        {/* Left editorial panel */}
        <div className="lg:col-span-5 bg-gradient-to-br from-[#173C35] via-[#132928] to-[#101A24] p-8 sm:p-10 flex flex-col justify-between">
          <div>
            <Link to="/">
              <Logo showSubtitle />
            </Link>
            <h1 className="font-display text-3xl font-semibold text-[#F5F2E9] mt-10 leading-tight">
              Explainable evidence for every classroom conversation.
            </h1>
            <p className="text-sm text-[#C6D5CA] mt-3 leading-relaxed">
              Sign in as Faculty to review OCR answer scripts, explore the Cross-Submission Knowledge
              Graph, and issue Evidence Passports — or as a Student to track feedback and learning gaps.
            </p>
          </div>

          <div className="mt-10 space-y-2.5 rounded-2xl bg-[#101A24]/60 border border-[#D8B36A]/25 p-4">
            <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-[#D8B36A]">
              <Sparkles className="w-3.5 h-3.5" />
              Local Demo Accounts
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => fillDemo('faculty')}
                className="rounded-xl border border-[#A9BDAA]/28 bg-[#173C35]/55 px-3 py-2 text-xs font-medium text-[#F5F2E9] hover:border-[#D8B36A] transition-colors"
              >
                Fill Faculty Demo
              </button>
              <button
                type="button"
                onClick={() => fillDemo('student')}
                className="rounded-xl border border-[#A9BDAA]/28 bg-[#162330]/75 px-3 py-2 text-xs font-medium text-[#F5F2E9] hover:border-[#8EB8D8] transition-colors"
              >
                Fill Student Demo
              </button>
            </div>
            <p className="text-[11px] text-[#A9BDAA] font-mono leading-relaxed pt-1">
              Click a role button above to pre-fill seeded Meridian University credentials.
            </p>
          </div>
        </div>

        {/* Right form panel */}
        <div className="lg:col-span-7 bg-[#0E1822] p-8 sm:p-12 flex flex-col justify-center">
          <h2 className="font-display text-2xl font-semibold text-[#F5F2E9]">Sign in to EduProof AI</h2>
          <p className="text-sm text-[#A9BDAA] mt-1">
            New here?{' '}
            <Link to="/signup" className="text-[#D8B36A] hover:underline font-medium">
              Create an account
            </Link>
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {error && (
              <div className="rounded-xl border border-[#E08A7B]/40 bg-[#E08A7B]/10 px-4 py-3 text-sm text-[#F4B3A8]">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#D6DDD7] mb-1.5">Institutional Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#A9BDAA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@university.edu"
                  className="w-full rounded-xl border border-[#A9BDAA]/22 bg-[#162330]/70 pl-10 pr-4 py-3 text-sm text-[#F5F2E9] placeholder-[#A9BDAA]/50 focus:outline-none focus:border-[#D8B36A]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-[#D6DDD7]">Password</label>
                <Link to="/forgot-password" className="text-xs text-[#8EB8D8] hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#A9BDAA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-[#A9BDAA]/22 bg-[#162330]/70 pl-10 pr-4 py-3 text-sm text-[#F5F2E9] placeholder-[#A9BDAA]/50 focus:outline-none focus:border-[#D8B36A]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#D8B36A] px-6 py-3 text-sm font-semibold text-[#101A24] hover:bg-[#E5C88B] transition-colors disabled:opacity-60"
            >
              {loading ? 'Signing in...' : 'Sign In'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-[#A9BDAA]/12 text-center">
            <Link to="/" className="text-xs text-[#A9BDAA] hover:text-[#F5F2E9]">
              ← Back to EduProof AI Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
