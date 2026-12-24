import { useState } from 'react'
import { motion } from 'framer-motion'
import { FileText, ClipboardList, FlaskConical, Layers, Code2, Mic, Sparkles } from 'lucide-react'

interface HeroNode {
  id: string
  label: string
  shortLabel: string
  x: number
  y: number
  color: string
  icon: typeof FileText
  detail: string
  metric: string
}

const NODES: HeroNode[] = [
  {
    id: 'core',
    label: 'Concept Core: Algorithms',
    shortLabel: 'Knowledge Core',
    x: 280,
    y: 230,
    color: '#D8B36A',
    icon: Sparkles,
    detail: 'Unified student mastery map linking written, coded, and oral evidence.',
    metric: '92% linked concepts',
  },
  {
    id: 'exam',
    label: 'Examination Answers',
    shortLabel: 'Exams',
    x: 112,
    y: 92,
    color: '#8EB8D8',
    icon: FileText,
    detail: 'Handwritten script OCR + rubric-aligned semantic scoring.',
    metric: 'OCR 94% confidence',
  },
  {
    id: 'assign',
    label: 'Assignments',
    shortLabel: 'Assignments',
    x: 446,
    y: 88,
    color: '#A9BDAA',
    icon: ClipboardList,
    detail: 'Tracks reasoning growth across weekly problem sets.',
    metric: 'Partial credit aware',
  },
  {
    id: 'lab',
    label: 'Lab Reports',
    shortLabel: 'Lab Reports',
    x: 78,
    y: 282,
    color: '#A9BDAA',
    icon: FlaskConical,
    detail: 'Cross-checks empirical results with theoretical claims.',
    metric: '1 indicator flagged',
  },
  {
    id: 'project',
    label: 'Projects',
    shortLabel: 'Projects',
    x: 474,
    y: 274,
    color: '#8EB8D8',
    icon: Layers,
    detail: 'Architecture docs connected to core course invariants.',
    metric: '3 linked citations',
  },
  {
    id: 'code',
    label: 'Source Code',
    shortLabel: 'Source Code',
    x: 158,
    y: 392,
    color: '#D8B36A',
    icon: Code2,
    detail: 'Verifies implementation matches exam complexity claims.',
    metric: 'Randomized pivot',
  },
  {
    id: 'viva',
    label: 'AI Viva',
    shortLabel: 'AI Viva',
    x: 400,
    y: 392,
    color: '#A9BDAA',
    icon: Mic,
    detail: 'Adaptive oral micro-viva validating written reasoning.',
    metric: '86% oral alignment',
  },
]

const EDGES = [
  { from: 'exam', to: 'core', accent: '#8EB8D8' },
  { from: 'assign', to: 'core', accent: '#A9BDAA' },
  { from: 'lab', to: 'core', accent: '#D8B36A', dashed: true },
  { from: 'project', to: 'core', accent: '#8EB8D8' },
  { from: 'code', to: 'core', accent: '#D8B36A' },
  { from: 'viva', to: 'core', accent: '#A9BDAA' },
  { from: 'exam', to: 'lab', accent: '#D8B36A', dashed: true },
  { from: 'code', to: 'exam', accent: '#8EB8D8' },
  { from: 'project', to: 'viva', accent: '#A9BDAA' },
  { from: 'assign', to: 'project', accent: '#8EB8D8' },
]

export function HeroKnowledgeGraph() {
  const [activeId, setActiveId] = useState<string>('core')
  const activeNode = NODES.find((n) => n.id === activeId) || NODES[0]

  const isEdgeActive = (from: string, to: string) =>
    activeId === 'core' ? from === 'core' || to === 'core' : from === activeId || to === activeId

  return (
    <div className="relative w-full max-w-[560px] mx-auto select-none">
      {/* Subtle ambient backlight — calm navy/green/gold */}
      <div
        className="absolute -inset-6 rounded-[40px] opacity-50 blur-3xl pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(23, 60, 53, 0.72), rgba(142, 184, 216, 0.14) 55%, transparent 75%)',
        }}
      />

      <div className="relative rounded-3xl border border-[#A9BDAA]/18 bg-[#0E1822]/85 backdrop-blur-xl shadow-soft p-4 sm:p-5 overflow-hidden">
        {/* Top chrome header */}
        <div className="flex items-center justify-between pb-3 mb-1 border-b border-[#A9BDAA]/12">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#D8B36A]" />
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#A9BDAA]">
              Cross-Submission Knowledge Graph
            </span>
          </div>
          <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-[#173C35]/70 text-[#B8D4B9] border border-[#A9BDAA]/25">
            LIVE MODEL
          </span>
        </div>

        {/* SVG Graph Layer */}
        <div className="relative aspect-[560/460] w-full">
          <svg viewBox="0 0 560 460" className="w-full h-full">
            <defs>
              <radialGradient id="nodeGlowGold" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#D8B36A" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#D8B36A" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="nodeGlowSage" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#A9BDAA" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#A9BDAA" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Subtle orbital guide rings */}
            <circle cx="280" cy="230" r="118" fill="none" stroke="rgba(169,189,170,0.08)" strokeDasharray="3 7" />
            <circle cx="280" cy="230" r="192" fill="none" stroke="rgba(142,184,216,0.07)" strokeDasharray="2 9" />

            {/* Edges */}
            {EDGES.map((e, i) => {
              const a = NODES.find((n) => n.id === e.from)!
              const b = NODES.find((n) => n.id === e.to)!
              const active = isEdgeActive(e.from, e.to)
              return (
                <g key={i}>
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={active ? e.accent : 'rgba(169,189,170,0.18)'}
                    strokeWidth={active ? (e.dashed ? 2 : 1.75) : 1}
                    strokeDasharray={e.dashed ? '6 5' : undefined}
                    className={e.dashed && active ? 'animate-dash-flow' : undefined}
                    opacity={active ? 0.85 : 0.4}
                    style={{ transition: 'stroke 0.25s, opacity 0.25s' }}
                  />
                  {/* Traveling subtle light pulse */}
                  {active && (
                    <circle r="3" fill={e.accent} opacity="0.9">
                      <animateMotion
                        dur={`${3.4 + (i % 3) * 0.8}s`}
                        repeatCount="indefinite"
                        path={`M${a.x},${a.y} L${b.x},${b.y}`}
                      />
                    </circle>
                  )}
                </g>
              )
            })}

            {/* Core ambient halo */}
            <circle cx="280" cy="230" r="64" fill="url(#nodeGlowGold)" />
          </svg>

          {/* Interactive HTML Nodes layered cleanly over SVG */}
          {NODES.map((node, idx) => {
            const Icon = node.icon
            const isCore = node.id === 'core'
            const isSelected = activeId === node.id
            const leftPct = (node.x / 560) * 100
            const topPct = (node.y / 460) * 100

            return (
              <motion.button
                key={node.id}
                type="button"
                onClick={() => setActiveId(node.id)}
                onMouseEnter={() => setActiveId(node.id)}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  y: isCore ? [0, -3, 0] : [0, idx % 2 === 0 ? -5 : 5, 0],
                }}
                transition={{
                  opacity: { duration: 0.4, delay: idx * 0.06 },
                  scale: { duration: 0.4, delay: idx * 0.06 },
                  y: { duration: 4.5 + idx * 0.45, repeat: Infinity, ease: 'easeInOut' },
                }}
                style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 group focus:outline-none`}
                aria-label={node.label}
              >
                <div
                  className={`flex flex-col items-center gap-1.5 transition-transform duration-200 ${
                    isSelected ? 'scale-105' : 'hover:scale-105'
                  }`}
                >
                  <div
                    className={`rounded-2xl flex items-center justify-center border transition-all duration-200 ${
                      isCore
                        ? 'w-16 h-16 bg-gradient-to-br from-[#173C35] to-[#101A24] border-[#D8B36A]/70 shadow-[0_0_28px_rgba(216,179,106,0.22)]'
                        : isSelected
                          ? 'w-12 h-12 bg-[#173C35]/90 border-[#D8B36A]/70 shadow-[0_8px_24px_rgba(0,0,0,0.4)]'
                          : 'w-11 h-11 bg-[#162330]/92 border-[#A9BDAA]/28 group-hover:border-[#D8B36A]/55'
                    }`}
                  >
                    <Icon
                      className={isCore ? 'w-6 h-6' : 'w-4.5 h-4.5'}
                      style={{ color: node.color }}
                    />
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10.5px] font-medium whitespace-nowrap border backdrop-blur-sm transition-colors ${
                      isSelected
                        ? 'bg-[#101A24]/95 text-[#F5F2E9] border-[#D8B36A]/45'
                        : 'bg-[#101A24]/82 text-[#C8D4CE] border-[#A9BDAA]/16'
                    }`}
                  >
                    {node.shortLabel}
                  </span>
                </div>
              </motion.button>
            )
          })}
        </div>

        {/* Selected Node Detail Footer */}
        <div className="mt-2 rounded-2xl border border-[#A9BDAA]/15 bg-[#162330]/75 px-4 py-3 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: activeNode.color }} />
              <p className="font-display text-sm font-medium text-[#F5F2E9] truncate">
                {activeNode.label}
              </p>
            </div>
            <p className="text-xs text-[#A9BDAA] mt-0.5 leading-relaxed">{activeNode.detail}</p>
          </div>
          <span className="font-mono text-[10.5px] text-[#D8B36A] bg-[#D8B36A]/12 border border-[#D8B36A]/28 rounded-lg px-2.5 py-1 whitespace-nowrap shrink-0">
            {activeNode.metric}
          </span>
        </div>
      </div>
    </div>
  )
}
