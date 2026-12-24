import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, GraduationCap, ShieldCheck } from 'lucide-react'
import { Logo } from '../components/Logo'
import { useAuth } from '../lib/auth'
import { useToast } from '../lib/toast'
import type { UserRole } from '../types'

export function SignupPage() {
  const { signup } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()

  const [role, setRole] = useState<UserRole>('faculty')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [department, setDepartment] = useState('Computer Science & Engineering')
  const [institution, setInstitution] = useState('Meridian University')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }
    setLoading(true)
    try {
      const user = await signup({ full_name: fullName, email, password, role, department, institution })
      notify('Account created successfully!', 'success')
      navigate(user.role === 'faculty' ? '/faculty' : '/student', { replace: true })
    } catch (err: any) {
      setError(err.message || 'Could not create account.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#101A24] bg-academic-grid flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-xl rounded-3xl border border-[#A9BDAA]/18 bg-[#0E1822] p-8 sm:p-10 shadow-soft">
        <div className="flex items-center justify-between mb-8">
          <Link to="/"><Logo showSubtitle size="sm" /></Link>
          <Link to="/login" className="text-xs text-[#D8B36A] hover:underline font-medium">
            Already have an account?
          </Link>
        </div>

        <h1 className="font-display text-2xl font-semibold text-[#F5F2E9]">Create Your Workspace Account</h1>
        <p className="text-sm text-[#A9BDAA] mt-1">Select your institutional role to get started.</p>

        <div className="grid grid-cols-2 gap-3 mt-6">
          {([
            { id: 'faculty', title: 'Faculty / Educator', desc: 'Assess, review & issue passports', icon: ShieldCheck },
            { id: 'student', title: 'Student Scholar', desc: 'View feedback & learning gaps', icon: GraduationCap },
          ] as const).map((opt) => {
            const Icon = opt.icon
            const active = role === opt.id
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRole(opt.id)}
                className={`text-left rounded-2xl border p-4 transition-all ${
                  active
                    ? 'border-[#D8B36A] bg-[#173C35]/45'
                    : 'border-[#A9BDAA]/18 bg-[#162330]/45 hover:border-[#A9BDAA]/35'
                }`}
              >
                <Icon className={`w-5 h-5 mb-2 ${active ? 'text-[#D8B36A]' : 'text-[#A9BDAA]'}`} />
                <div className="text-sm font-display font-semibold text-[#F5F2E9]">{opt.title}</div>
                <div className="text-[11px] text-[#A9BDAA] mt-0.5">{opt.desc}</div>
              </button>
            )
          })}
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div className="rounded-xl border border-[#E08A7B]/40 bg-[#E08A7B]/10 px-4 py-3 text-sm text-[#F4B3A8]">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#D6DDD7] mb-1">Full Name</label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Dr. Jordan Patel"
              className="w-full rounded-xl border border-[#A9BDAA]/22 bg-[#162330]/70 px-4 py-2.5 text-sm text-[#F5F2E9] focus:outline-none focus:border-[#D8B36A]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#D6DDD7] mb-1">Institutional Email</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@university.edu"
              className="w-full rounded-xl border border-[#A9BDAA]/22 bg-[#162330]/70 px-4 py-2.5 text-sm text-[#F5F2E9] focus:outline-none focus:border-[#D8B36A]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#D6DDD7] mb-1">Institution</label>
              <input
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                className="w-full rounded-xl border border-[#A9BDAA]/22 bg-[#162330]/70 px-4 py-2.5 text-sm text-[#F5F2E9] focus:outline-none focus:border-[#D8B36A]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D6DDD7] mb-1">Department</label>
              <input
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full rounded-xl border border-[#A9BDAA]/22 bg-[#162330]/70 px-4 py-2.5 text-sm text-[#F5F2E9] focus:outline-none focus:border-[#D8B36A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#D6DDD7] mb-1">Password (min 8 characters)</label>
            <input
              required
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a strong password"
              className="w-full rounded-xl border border-[#A9BDAA]/22 bg-[#162330]/70 px-4 py-2.5 text-sm text-[#F5F2E9] focus:outline-none focus:border-[#D8B36A]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#D8B36A] px-6 py-3 text-sm font-semibold text-[#101A24] hover:bg-[#E5C88B] transition-colors disabled:opacity-60 mt-2"
          >
            {loading ? 'Creating account...' : 'Create Account'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  )
}
