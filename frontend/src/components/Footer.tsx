import { Link } from 'react-router-dom'
import { Mail, ShieldCheck, BookOpen, Globe } from 'lucide-react'
import { Logo } from './Logo'

export function Footer() {
  return (
    <footer className="bg-[#0B1219] border-t border-[#A9BDAA]/15 text-[#A9BDAA]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#A9BDAA]/12">
          <div className="md:col-span-4 space-y-4">
            <Logo showSubtitle />
            <p className="text-sm leading-relaxed text-[#A9BDAA]/85 max-w-sm">
              Explainable assessment and academic integrity review designed for modern universities.
              AI surfaces transparent evidence indicators — faculty retain full academic judgment.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#A9BDAA]/20 bg-[#173C35]/35 px-3 py-1.5 text-xs font-mono text-[#D8B36A]">
              <ShieldCheck className="w-3.5 h-3.5" />
              Human-in-the-Loop Assessment Standard
            </div>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h4 className="text-xs font-mono uppercase tracking-[0.14em] text-[#F5F2E9]">Product</h4>
            <ul className="space-y-2 text-sm">
              <li><a href="/#features" className="hover:text-[#D8B36A] transition-colors">Knowledge Graph</a></li>
              <li><a href="/#features" className="hover:text-[#D8B36A] transition-colors">AI Micro-Viva</a></li>
              <li><a href="/#features" className="hover:text-[#D8B36A] transition-colors">Evidence Passport</a></li>
              <li><a href="/#how-it-works" className="hover:text-[#D8B36A] transition-colors">How It Works</a></li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-mono uppercase tracking-[0.14em] text-[#F5F2E9]">Workspace</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/login" className="hover:text-[#D8B36A] transition-colors">Faculty Dashboard</Link></li>
              <li><Link to="/login" className="hover:text-[#D8B36A] transition-colors">Student Portal</Link></li>
              <li><Link to="/signup" className="hover:text-[#D8B36A] transition-colors">Create Institutional Account</Link></li>
              <li><a href="/#contact" className="hover:text-[#D8B36A] transition-colors">Request Pilot Access</a></li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-mono uppercase tracking-[0.14em] text-[#F5F2E9]">Resources & Contact</h4>
            <ul className="space-y-2.5 text-sm">
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#D8B36A]" />
                <a href="mailto:academic@eduproof.ai" className="hover:text-[#F5F2E9] transition-colors">academic@eduproof.ai</a>
              </li>
              <li className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#8EB8D8]" />
                <a href="/#how-it-works" className="hover:text-[#F5F2E9] transition-colors">Documentation & API Guide</a>
              </li>
              <li className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#A9BDAA]" />
                <span>Higher Ed · Global Privacy Ready</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#A9BDAA]/75">
          <p>© {new Date().getFullYear()} EduProof AI. Built for transparent, explainable academic assessment.</p>
          <div className="flex items-center gap-6">
            <a href="/#about" className="hover:text-[#F5F2E9] transition-colors">Privacy Policy</a>
            <a href="/#about" className="hover:text-[#F5F2E9] transition-colors">Academic Ethics Charter</a>
            <a href="/#contact" className="hover:text-[#F5F2E9] transition-colors">Support</a>
          </div>
        </div>
      </div>
    </footer>
  )
}
