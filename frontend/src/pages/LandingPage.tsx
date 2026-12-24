import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileSearch,
  GitFork,
  Layers,
  Mic,
  ScanText,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from 'lucide-react'
import { Navbar } from '../components/Navbar'
import { Footer } from '../components/Footer'
import { HeroKnowledgeGraph } from '../components/HeroKnowledgeGraph'
import { apiRequest } from '../lib/api'
import { useToast } from '../lib/toast'

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } },
}

export function LandingPage() {
  const { notify } = useToast()
  const [contact, setContact] = useState({ name: '', email: '', institution: '', role: 'Faculty', message: '' })
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const handleContact = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await apiRequest('/contact', { method: 'POST', body: JSON.stringify(contact) })
      setSubmitted(true)
      notify('Inquiry received. Our academic team will contact you shortly.', 'success')
      setContact({ name: '', email: '', institution: '', role: 'Faculty', message: '' })
    } catch (err: any) {
      notify(err.message || 'Could not submit inquiry.', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const challenges = [
    {
      icon: Layers,
      problem: 'Fragmented Academic Evaluation',
      detail: 'Examinations, assignments, lab reports, and projects sit in disconnected folders without a shared view of mastery.',
      solution: 'Unified cross-submission timeline linking every artifact to the underlying concept.',
    },
    {
      icon: GitFork,
      problem: 'Tracking Conceptual Understanding',
      detail: 'Traditional totals hide whether a student truly grasps a mechanism or merely memorized a phrase for one exam.',
      solution: 'Semantic rubric mapping reveals concept strength and gentle shifts across terms.',
    },
    {
      icon: Clock,
      problem: 'Time-Consuming Manual Assessment',
      detail: 'Reviewing handwritten answer sheets and writing consistent partial-credit rationale drains faculty hours.',
      solution: 'OCR-assisted drafts award transparent partial marks with direct answer evidence highlights.',
    },
    {
      icon: ShieldAlert,
      problem: 'Limited Evidence for Academic Review',
      detail: 'Binary plagiarism scores create distrust without offering constructive, verifiable context for educators.',
      solution: 'Evidence Passports pair citations, viva reflections, and review history for fair human judgment.',
    },
  ]

  const workflow = [
    { step: '01', title: 'Upload', desc: 'PDFs, handwritten scans, lab reports, projects & code.', icon: UploadCloud },
    { step: '02', title: 'OCR', desc: 'Structured text extraction with readability confidence.', icon: ScanText },
    { step: '03', title: 'AI Evaluation', desc: 'Rubric-guided semantic partial marking & highlights.', icon: BrainCircuit },
    { step: '04', title: 'Knowledge Graph', desc: 'Cross-links concepts and flags review indicators.', icon: GitFork },
    { step: '05', title: 'AI Viva', desc: 'Adaptive oral prompts grounded in student writing.', icon: Mic },
    { step: '06', title: 'Evidence Passport', desc: 'Downloadable, audit-ready PDF assessment report.', icon: FileCheck2 },
  ]

  return (
    <div className="min-h-screen bg-[#101A24] text-[#F5F2E9] overflow-x-clip">
      <Navbar />

      {/* B. HERO SECTION */}
      <section id="home" className="relative pt-32 pb-20 lg:pt-36 lg:pb-28 bg-academic-grid">
        <div
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[960px] h-[540px] pointer-events-none opacity-45 blur-3xl"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(23, 60, 53, 0.72), rgba(16, 26, 36, 0) 72%)',
          }}
        />
        <div className="relative max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={{ visible: { transition: { staggerChildren: 0.08 } } }}
            className="lg:col-span-6 space-y-6"
          >
            <motion.div variants={fadeUp} className="inline-flex items-center gap-2 rounded-full border border-[#D8B36A]/35 bg-[#173C35]/45 px-3.5 py-1.5 type-label text-[#E5C88B]">
              <Sparkles className="w-3.5 h-3.5" />
              Explainable Assessment &amp; Academic Integrity Review
            </motion.div>

            <motion.h1
              variants={fadeUp}
              className="type-hero text-[#F5F2E9]"
            >
              Beyond Grading.{' '}
              <span className="text-[#D8B36A]">Understand Learning.</span>
            </motion.h1>

            <motion.p
              variants={fadeUp}
              className="type-body text-[#C6D1CA] max-w-xl"
            >
              An intelligent academic assessment platform that connects student knowledge across
              examinations, assignments, laboratory reports and projects.
            </motion.p>

            <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                to="/signup"
                className="type-button inline-flex items-center gap-2 rounded-full bg-[#D8B36A] px-6 py-3.5 text-[#101A24] hover:bg-[#E5C88B] transition-all shadow-soft"
              >
                Explore EduProof
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#how-it-works"
                className="type-button inline-flex items-center gap-2 rounded-full border border-[#A9BDAA]/30 bg-[#252D32]/50 px-6 py-3.5 text-[#F5F2E9] hover:border-[#D8B36A]/55 hover:bg-[#252D32]/80 transition-all"
              >
                See How It Works
              </a>
            </motion.div>

            <motion.div
              variants={fadeUp}
              className="pt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#A9BDAA] border-t border-[#A9BDAA]/15"
            >
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#D8B36A]" />
                Explainable Criterion Marks
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#8EB8D8]" />
                Faculty-First Judgment
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#A9BDAA]" />
                Audit-Ready PDF Passports
              </span>
            </motion.div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.12 }}
            className="lg:col-span-6"
          >
            <HeroKnowledgeGraph />
          </motion.div>
        </div>
      </section>

      {/* C. PROBLEM & SOLUTION — Warm Ivory Editorial Contrast */}
      <section className="bg-[#F5F2E9] text-[#252D32] py-24 bg-ivory-grid">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={fadeUp}
            className="max-w-3xl mb-14"
          >
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#173C35] font-medium mb-3">
              Problem &amp; Approach
            </p>
            <h2 className="type-section text-[#101A24]">
              Single scores rarely tell the whole story of student understanding.
            </h2>
            <p className="mt-4 text-base text-[#252D32]/80 leading-relaxed">
              EduProof AI treats assessment findings as constructive indicators for faculty review —
              never automatic accusations of misconduct.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {challenges.map((c, idx) => {
              const Icon = c.icon
              return (
                <motion.div
                  key={c.problem}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.15 }}
                  variants={{
                    hidden: { opacity: 0, y: 20 },
                    visible: { opacity: 1, y: 0, transition: { duration: 0.45, delay: idx * 0.08 } },
                  }}
                  className="group rounded-2xl bg-white/85 border border-[#101A24]/10 p-7 shadow-ivory hover:-translate-y-1 transition-all duration-300"
                >
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div className="w-11 h-11 rounded-xl bg-[#173C35]/10 border border-[#173C35]/20 flex items-center justify-center text-[#173C35]">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="font-mono text-xs text-[#252D32]/45">0{idx + 1}</span>
                  </div>
                  <h3 className="type-card text-[#101A24]">{c.problem}</h3>
                  <p className="mt-2 text-sm text-[#252D32]/75 leading-relaxed">{c.detail}</p>
                  <div className="mt-5 pt-4 border-t border-[#101A24]/10 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#173C35] shrink-0 mt-0.5" />
                    <p className="text-sm font-medium text-[#173C35]">{c.solution}</p>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>
      </section>

      {/* D. CORE INNOVATIONS */}
      <section id="features" className="bg-[#101A24] py-24 relative">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-20">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={fadeUp}
            className="text-center max-w-2xl mx-auto"
          >
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#D8B36A] mb-3">
              Core Innovations
            </p>
            <h2 className="type-section text-[#F5F2E9]">
              Three pillars built for academic trust.
            </h2>
          </motion.div>

          {/* Innovation 1 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              variants={fadeUp}
              className="lg:col-span-5 space-y-4"
            >
              <span className="font-mono text-xs text-[#8EB8D8] uppercase tracking-[0.14em]">01 · Signature Identity</span>
              <h3 className="type-card text-[24px] text-[#F5F2E9]">
                Cross-Submission Knowledge Graph
              </h3>
              <p className="text-sm sm:text-base text-[#C0CCC4] leading-relaxed">
                Every exam answer, assignment, lab report, code file, and reference text becomes an
                explorable node. Educators click any concept to inspect supporting excerpts, growth
                over time, and gentle terminology divergences flagged for review.
              </p>
              <ul className="space-y-2 pt-2 text-sm text-[#A9BDAA]">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#D8B36A]" /> Filter by student, course, or assessment type</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#D8B36A]" /> Highlight evidence quotes directly on connecting edges</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#D8B36A]" /> Interactive React Flow canvas with pan, zoom &amp; inspector</li>
              </ul>
            </motion.div>

            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              variants={fadeUp}
              className="lg:col-span-7"
            >
              <div className="rounded-3xl border border-[#A9BDAA]/18 bg-[#14222F] p-6 sm:p-8 shadow-soft hover:border-[#D8B36A]/40 transition-colors">
                <div className="grid grid-cols-3 gap-4 items-center">
                  <div className="space-y-3">
                    {['Midterm Exam', 'Lab 3 Report', 'quicksort.py'].map((t, i) => (
                      <div key={t} className="rounded-xl bg-[#101A24] border border-[#8EB8D8]/30 px-3.5 py-2.5 text-xs font-mono text-[#F5F2E9] flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${i === 1 ? 'bg-[#D8B36A]' : 'bg-[#8EB8D8]'}`} />
                        {t}
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-full h-px bg-gradient-to-r from-[#8EB8D8]/50 to-[#D8B36A]" />
                    <div className="rounded-2xl bg-[#173C35] border border-[#D8B36A]/50 px-4 py-4 text-center shadow-sm">
                      <GitFork className="w-5 h-5 text-[#D8B36A] mx-auto mb-1" />
                      <div className="text-xs font-display font-semibold text-[#F5F2E9]">Quicksort</div>
                      <div className="text-[10px] font-mono text-[#A9BDAA]">Mastery 80%</div>
                    </div>
                    <div className="w-full h-px bg-gradient-to-r from-[#D8B36A] to-[#A9BDAA]/50" />
                  </div>
                  <div className="space-y-3">
                    <div className="rounded-xl bg-[#101A24] border border-[#A9BDAA]/30 px-3.5 py-2.5 text-xs font-mono text-[#A9BDAA]">
                      CLRS Ch. 7 Ref
                    </div>
                    <div className="rounded-xl bg-[#D8B36A]/12 border border-[#D8B36A]/45 px-3.5 py-2.5 text-[11px] font-mono text-[#E5C88B]">
                      Review Indicator: O(n²) vs O(n log n)
                    </div>
                    <div className="rounded-xl bg-[#173C35]/55 border border-[#A9BDAA]/35 px-3.5 py-2.5 text-xs font-mono text-[#B8D4B9]">
                      Viva Confirmed · 86%
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Innovation 2 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              variants={fadeUp}
              className="lg:col-span-7 order-2 lg:order-1"
            >
              <div className="rounded-3xl border border-[#A9BDAA]/18 bg-[#14222F] p-6 sm:p-8 shadow-soft hover:border-[#A9BDAA]/40 transition-colors space-y-4">
                <div className="rounded-2xl bg-[#101A24] border border-[#8EB8D8]/25 p-4">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-[#8EB8D8] mb-1">Adaptive Prompt · Q1</div>
                  <p className="text-sm text-[#F5F2E9] leading-relaxed">
                    “In your Midterm you noted poor pivots trigger O(n²), while Lab 3 listed O(n log n). How would you reconcile both under different input distributions?”
                  </p>
                </div>
                <div className="rounded-2xl bg-[#173C35]/45 border border-[#A9BDAA]/30 p-4 ml-6">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-[#A9BDAA] mb-1 flex items-center gap-1.5">
                    <Mic className="w-3 h-3 text-[#D8B36A]" /> Student Voice Response
                  </div>
                  <p className="text-sm text-[#E5EAE6] leading-relaxed">
                    “Lab 3 summarized randomized expected inputs; sorted arrays with naive pivots cause unbalanced 0 / n−1 partitions, so I used random.choice in code.”
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#D8B36A]/10 border border-[#D8B36A]/35 px-4 py-2.5">
                  <span className="text-xs text-[#E5C88B] font-medium">Oral–Written Concept Alignment</span>
                  <span className="font-mono text-sm font-semibold text-[#D8B36A]">86% · 8.6 / 10</span>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              variants={fadeUp}
              className="lg:col-span-5 order-1 lg:order-2 space-y-4"
            >
              <span className="font-mono text-xs text-[#A9BDAA] uppercase tracking-[0.14em]">02 · Grounded Dialogue</span>
              <h3 className="type-card text-[24px] text-[#F5F2E9]">
                Adaptive AI Micro-Viva
              </h3>
              <p className="text-sm sm:text-base text-[#C0CCC4] leading-relaxed">
                Generate focused, one-question-at-a-time oral checks directly from a student’s own
                written work. Accept typed or spoken answers via browser speech recognition, compare
                oral clarity against written claims, and attach a concise review note for faculty.
              </p>
            </motion.div>
          </div>

          {/* Innovation 3 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              variants={fadeUp}
              className="lg:col-span-5 space-y-4"
            >
              <span className="font-mono text-xs text-[#D8B36A] uppercase tracking-[0.14em]">03 · Transparent Record</span>
              <h3 className="type-card text-[24px] text-[#F5F2E9]">
                Academic Evidence Passport
              </h3>
              <p className="text-sm sm:text-base text-[#C0CCC4] leading-relaxed">
                Bundle rubric-wise marks, original answer excerpts, conceptual consistency notes,
                micro-viva alignment, faculty commentary, and a full timestamped review history into
                a professionally formatted, downloadable PDF dossier.
              </p>
              <div className="pt-2">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 text-sm font-medium text-[#D8B36A] hover:text-[#E5C88B] transition-colors"
                >
                  Preview a Live Evidence Passport
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </motion.div>

            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              variants={fadeUp}
              className="lg:col-span-7"
            >
              <div className="rounded-3xl bg-[#F5F2E9] text-[#101A24] p-6 sm:p-8 shadow-soft border border-[#D8B36A]/35 hover:-translate-y-1 transition-transform">
                <div className="flex items-start justify-between border-b border-[#101A24]/12 pb-4 mb-5">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#173C35] font-semibold">
                      Academic Evidence Passport
                    </div>
                    <h4 className="font-display text-xl font-semibold mt-0.5">CS-301 Midterm Portfolio</h4>
                  </div>
                  <span className="font-mono text-xs px-2.5 py-1 rounded bg-[#101A24] text-[#D8B36A]">
                    EP-2026-40812
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-4 mb-5">
                  {[
                    ['Rubric Total', '17.0 / 20'],
                    ['Confidence', '89%'],
                    ['Viva Align', '86%'],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded-xl bg-white/80 border border-[#101A24]/10 p-3">
                      <div className="text-[11px] text-[#252D32]/65">{k}</div>
                      <div className="font-mono text-base font-semibold text-[#101A24] mt-0.5">{v}</div>
                    </div>
                  ))}
                </div>
                <div className="space-y-2 text-xs text-[#252D32]/80">
                  <div className="flex items-center justify-between py-1.5 border-b border-[#101A24]/8">
                    <span>Asymptotic Complexity Rigor</span>
                    <span className="font-mono font-medium">7.0 / 8.0</span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-[#101A24]/8">
                    <span>Pivot &amp; Partition Reasoning</span>
                    <span className="font-mono font-medium">5.0 / 6.0</span>
                  </div>
                  <div className="flex items-center justify-between py-1.5">
                    <span>Graph Invariant &amp; Edge Cases</span>
                    <span className="font-mono font-medium">5.0 / 6.0</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* E. HOW IT WORKS */}
      <section id="how-it-works" className="bg-[#F5F2E9] text-[#101A24] py-24 bg-ivory-grid">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={fadeUp}
            className="text-center max-w-2xl mx-auto mb-16"
          >
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#173C35] font-medium mb-3">
              How It Works
            </p>
            <h2 className="type-section text-[#101A24]">
              Six connected stages from submission to insight.
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 relative">
            {workflow.map((w, idx) => {
              const Icon = w.icon
              return (
                <motion.div
                  key={w.step}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.15 }}
                  variants={{
                    hidden: { opacity: 0, y: 20 },
                    visible: { opacity: 1, y: 0, transition: { duration: 0.45, delay: idx * 0.07 } },
                  }}
                  className="relative rounded-2xl bg-white/90 border border-[#101A24]/10 p-5 shadow-ivory flex flex-col hover:border-[#173C35]/40 transition-colors"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-10 h-10 rounded-xl bg-[#101A24] text-[#D8B36A] flex items-center justify-center">
                      <Icon className="w-4.5 h-4.5" />
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#173C35]/60">{w.step}</span>
                  </div>
                  <h3 className="font-display text-base font-semibold text-[#101A24]">{w.title}</h3>
                  <p className="text-xs text-[#252D32]/72 mt-1.5 leading-relaxed">{w.desc}</p>
                  {idx < workflow.length - 1 && (
                    <ArrowRight className="hidden lg:block w-4 h-4 text-[#173C35]/40 absolute -right-3 top-1/2 -translate-y-1/2 z-10 bg-[#F5F2E9] rounded-full" />
                  )}
                </motion.div>
              )
            })}
          </div>
        </div>
      </section>

      {/* F. PRODUCT PREVIEW */}
      <section className="bg-[#101A24] py-24 border-y border-[#A9BDAA]/12">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={fadeUp}
            className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12"
          >
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#D8B36A] mb-3">
                Faculty Workspace Preview
              </p>
              <h2 className="type-section text-[#F5F2E9]">
                Designed for calm, rigorous academic oversight.
              </h2>
            </div>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-full border border-[#D8B36A]/45 px-5 py-2.5 text-sm font-medium text-[#D8B36A] hover:bg-[#D8B36A]/10 transition-colors shrink-0"
            >
              Launch Live Dashboard
              <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            variants={fadeUp}
            className="rounded-3xl border border-[#A9BDAA]/20 bg-[#0D161F] p-5 sm:p-7 shadow-soft"
          >
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              {[
                ['Active Cohort', '5 Scholars', '+100% linked'],
                ['Submissions', '8 Artifacts', 'Exams · Labs · Code'],
                ['Mean Score', '83.4%', 'Rubric calibrated'],
                ['Review Indicators', '2 Open', 'Non-accusatory flags'],
              ].map(([label, val, sub]) => (
                <div key={label} className="rounded-2xl bg-[#162330]/80 border border-[#A9BDAA]/14 p-4">
                  <div className="text-xs text-[#A9BDAA]">{label}</div>
                  <div className="font-display text-2xl font-semibold text-[#F5F2E9] mt-1">{val}</div>
                  <div className="font-mono text-[11px] text-[#D8B36A] mt-1">{sub}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 rounded-2xl bg-[#162330]/65 border border-[#A9BDAA]/14 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-medium text-[#F5F2E9]">Recent Assessment Queue</span>
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-[#173C35] text-[#B8D4B9]">DEMO DATASET</span>
                </div>
                {[
                  ['Aarav Mehta', 'CS-301 Midterm Exam', '85%', 'Review Indicator'],
                  ['Maya Lin', 'CS-342 Midterm Script', '82%', 'Pending Review'],
                  ['Sora Takahashi', 'AI-410 Assignment 2', '91%', 'Released'],
                ].map(([student, work, score, status]) => (
                  <div key={work} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#101A24]/85 border border-[#A9BDAA]/12 px-4 py-3 text-xs">
                    <div>
                      <span className="font-medium text-[#F5F2E9]">{student}</span>
                      <span className="text-[#A9BDAA] ml-2">· {work}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-[#D8B36A]">{score}</span>
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-[#252D32] text-[#C6D1CA]">{status}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="rounded-2xl bg-[#162330]/65 border border-[#A9BDAA]/14 p-5 flex flex-col justify-between">
                <div>
                  <span className="font-display text-sm font-medium text-[#F5F2E9]">Concept Consistency</span>
                  <p className="text-xs text-[#A9BDAA] mt-1">Cross-submission coherence index</p>
                </div>
                <div className="space-y-3 my-4">
                  {[
                    ['Algorithms (CS-301)', 86, '#D8B36A'],
                    ['Distributed Systems', 81, '#8EB8D8'],
                    ['Explainable ML', 92, '#A9BDAA'],
                  ].map(([label, pct, color]) => (
                    <div key={label as string} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-[#D6DDD7]">{label}</span>
                        <span className="font-mono text-[#F5F2E9]">{pct}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-[#101A24] overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color as string }} />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="text-[11px] text-[#A9BDAA] flex items-center gap-1.5">
                  <FileSearch className="w-3.5 h-3.5 text-[#D8B36A]" />
                  All findings traceable to source excerpts
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ABOUT & ACADEMIC ETHICS + CONTACT */}
      <section id="about" className="bg-[#F5F2E9] text-[#101A24] py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-6 space-y-5">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#173C35] font-medium">
              About EduProof AI
            </p>
            <h2 className="type-section text-[#101A24]">
              Built for fairness, pedagogy, and transparent evidence.
            </h2>
            <p className="text-sm sm:text-base text-[#252D32]/80 leading-relaxed">
              Higher education deserves assessment tools that illuminate how students reason rather
              than reducing scholarship to opaque detector percentages. EduProof AI keeps educators
              firmly in command: every rubric suggestion, OCR transcript, knowledge graph edge, and
              viva summary is editable, auditable, and clearly labeled.
            </p>
            <div className="rounded-2xl bg-[#173C35] text-[#F5F2E9] p-6 space-y-2 shadow-ivory">
              <div className="flex items-center gap-2 text-[#D8B36A] font-mono text-xs uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4" />
                Integrity Charter
              </div>
              <p className="text-sm leading-relaxed text-[#E2EAE3]">
                AI-generated alerts are always framed as <strong>indicators for faculty review</strong> —
                never automated verdicts of academic misconduct. When external AI credentials are
                absent, the platform clearly identifies local Demo Mode processing.
              </p>
            </div>
          </div>

          <div id="contact" className="lg:col-span-6 rounded-3xl bg-white border border-[#101A24]/10 p-7 sm:p-8 shadow-ivory">
            <h3 className="type-card text-[#101A24]">Contact Our Academic Team</h3>
            <p className="text-sm text-[#252D32]/72 mt-1 mb-6">
              Schedule a departmental walkthrough or inquire about university pilots.
            </p>
            {submitted ? (
              <div className="rounded-2xl bg-[#173C35]/10 border border-[#173C35]/25 p-6 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-[#173C35] mx-auto" />
                <p className="font-display font-semibold text-[#101A24]">Message Received</p>
                <p className="text-sm text-[#252D32]/75">
                  Thank you for reaching out. We have recorded your inquiry.
                </p>
                <button
                  onClick={() => setSubmitted(false)}
                  className="mt-3 text-xs font-medium text-[#173C35] underline"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleContact} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#252D32] mb-1">Full Name</label>
                    <input
                      required
                      value={contact.name}
                      onChange={(e) => setContact({ ...contact, name: e.target.value })}
                      placeholder="Dr. Sarah Chen"
                      className="w-full rounded-xl border border-[#101A24]/15 bg-[#F5F2E9]/50 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#173C35]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#252D32] mb-1">Institutional Email</label>
                    <input
                      required
                      type="email"
                      value={contact.email}
                      onChange={(e) => setContact({ ...contact, email: e.target.value })}
                      placeholder="s.chen@university.edu"
                      className="w-full rounded-xl border border-[#101A24]/15 bg-[#F5F2E9]/50 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#173C35]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#252D32] mb-1">Institution</label>
                    <input
                      value={contact.institution}
                      onChange={(e) => setContact({ ...contact, institution: e.target.value })}
                      placeholder="Meridian University"
                      className="w-full rounded-xl border border-[#101A24]/15 bg-[#F5F2E9]/50 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#173C35]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#252D32] mb-1">Role</label>
                    <select
                      value={contact.role}
                      onChange={(e) => setContact({ ...contact, role: e.target.value })}
                      className="w-full rounded-xl border border-[#101A24]/15 bg-[#F5F2E9]/50 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#173C35]"
                    >
                      <option>Faculty</option>
                      <option>Department Chair</option>
                      <option>Academic Integrity Officer</option>
                      <option>IT / LMS Administrator</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#252D32] mb-1">Message</label>
                  <textarea
                    required
                    minLength={10}
                    rows={3}
                    value={contact.message}
                    onChange={(e) => setContact({ ...contact, message: e.target.value })}
                    placeholder="Tell us about your courses, assessment volume, or integration needs..."
                    className="w-full rounded-xl border border-[#101A24]/15 bg-[#F5F2E9]/50 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#173C35]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="type-button inline-flex items-center justify-center gap-2 w-full rounded-full bg-[#101A24] px-6 py-3 text-[#F5F2E9] hover:bg-[#173C35] transition-colors disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Sending...' : 'Send Inquiry'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* G. FINAL CTA */}
      <section className="bg-gradient-to-br from-[#101A24] via-[#132928] to-[#101A24] py-24 text-center relative overflow-hidden">
        <div className="max-w-3xl mx-auto px-5 sm:px-8 space-y-6 relative z-10">
          <h2 className="type-section text-[#F5F2E9]">
            Make Every Assessment More Meaningful.
          </h2>
          <p className="text-base text-[#C0CCC4] max-w-xl mx-auto">
            Explore the full faculty assessment suite, interactive knowledge graph, adaptive micro-viva,
            and downloadable Evidence Passports today.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
            <Link
              to="/signup"
              className="type-button inline-flex items-center gap-2 rounded-full bg-[#D8B36A] px-7 py-3.5 text-[#101A24] hover:bg-[#E5C88B] transition-colors shadow-soft"
            >
              Get Started
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/login"
              className="type-button inline-flex items-center gap-2 rounded-full border border-[#A9BDAA]/30 px-7 py-3.5 text-[#F5F2E9] hover:border-[#D8B36A]/55 transition-colors"
            >
              Sign In to Demo
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
