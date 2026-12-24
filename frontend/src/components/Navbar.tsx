import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Menu, X, ArrowRight } from 'lucide-react'
import { Logo } from './Logo'
import { useAuth } from '../lib/auth'

export function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const { user } = useAuth()
  const location = useLocation()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const isLanding = location.pathname === '/'
  const navLinks = [
    { label: 'Home', href: isLanding ? '#home' : '/' },
    { label: 'Features', href: isLanding ? '#features' : '/#features' },
    { label: 'How It Works', href: isLanding ? '#how-it-works' : '/#how-it-works' },
    { label: 'About', href: isLanding ? '#about' : '/#about' },
    { label: 'Contact', href: isLanding ? '#contact' : '/#contact' },
  ]

  const dashboardPath = user?.role === 'faculty' ? '/faculty' : '/student'

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-[#101A24]/88 backdrop-blur-xl border-b border-[#A9BDAA]/15 shadow-[0_8px_32px_rgba(0,0,0,0.28)]'
          : 'bg-[#101A24]/45 backdrop-blur-md border-b border-[#A9BDAA]/8'
      }`}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-[72px] flex items-center justify-between gap-6">
        <Link to="/" className="shrink-0">
          <Logo showSubtitle />
        </Link>

        <nav className="hidden lg:flex items-center gap-7" aria-label="Primary navigation">
          {navLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="type-nav text-[#D6DDD7] hover:text-[#D8B36A] transition-colors"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          {user ? (
            <Link
              to={dashboardPath}
              className="type-button inline-flex items-center gap-2 rounded-full bg-[#D8B36A] px-5 py-2.5 text-[#101A24] hover:bg-[#E5C88B] transition-colors"
            >
              Open Workspace
              <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="type-nav rounded-full px-4 py-2 text-[#F5F2E9] hover:text-[#D8B36A] transition-colors"
              >
                Login
              </Link>
              <Link
                to="/signup"
                className="type-button inline-flex items-center gap-2 rounded-full bg-[#D8B36A] px-5 py-2.5 text-[#101A24] hover:bg-[#E5C88B] transition-all shadow-sm"
              >
                Get Started
                <ArrowRight className="w-4 h-4" />
              </Link>
            </>
          )}
        </div>

        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="lg:hidden p-2 rounded-lg text-[#F5F2E9] hover:bg-[#252D32]/70 transition-colors"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#101A24]/98 backdrop-blur-xl border-t border-[#A9BDAA]/15 px-6 py-5 space-y-4">
          <div className="flex flex-col gap-3">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium text-[#F5F2E9] hover:text-[#D8B36A] py-1"
              >
                {link.label}
              </a>
            ))}
          </div>
          <div className="pt-3 border-t border-[#A9BDAA]/15 flex flex-col gap-2.5">
            {user ? (
              <Link
                to={dashboardPath}
                onClick={() => setMobileOpen(false)}
                className="text-center rounded-full bg-[#D8B36A] px-5 py-2.5 text-sm font-semibold text-[#101A24]"
              >
                Open Workspace
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="text-center rounded-full border border-[#A9BDAA]/30 px-5 py-2.5 text-sm font-medium text-[#F5F2E9]"
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setMobileOpen(false)}
                  className="text-center rounded-full bg-[#D8B36A] px-5 py-2.5 text-sm font-semibold text-[#101A24]"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
