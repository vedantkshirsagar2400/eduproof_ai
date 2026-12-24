import { useEffect, useState, useCallback } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import {
  AlertTriangle,
  BookOpen,
  ClipboardList,
  Code2,
  ExternalLink,
  FileText,
  FlaskConical,
  GitFork,
  Layers,
  Mic,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react'
import { DashboardLayout } from '../../components/DashboardLayout'
import { StatusBadge } from '../../components/StatusBadge'
import { apiRequest } from '../../lib/api'
import { useToast } from '../../lib/toast'
import type { Course, GraphEdgeData, GraphNodeData } from '../../types'

const NODE_STYLES: Record<string, { color: string; bg: string; icon: typeof Sparkles; label: string }> = {
  student: { color: '#D8B36A', bg: '#1E2A22', icon: UserIcon, label: 'Student' },
  concept: { color: '#D8B36A', bg: '#173C35', icon: Sparkles, label: 'Concept' },
  exam: { color: '#8EB8D8', bg: '#122233', icon: FileText, label: 'Exam' },
  assignment: { color: '#A9BDAA', bg: '#162826', icon: ClipboardList, label: 'Assignment' },
  lab: { color: '#A9BDAA', bg: '#142926', icon: FlaskConical, label: 'Lab Report' },
  project: { color: '#8EB8D8', bg: '#162436', icon: Layers, label: 'Project' },
  code: { color: '#E5C88B', bg: '#242318', icon: Code2, label: 'Source Code' },
  viva: { color: '#B8D4B9', bg: '#173C35', icon: Mic, label: 'AI Viva' },
  reference: { color: '#C6D1CA', bg: '#1E272E', icon: BookOpen, label: 'Reference' },
}

function AcademicNode({ data, selected }: NodeProps) {
  const nd = data as unknown as GraphNodeData
  const style = NODE_STYLES[nd.node_type] || NODE_STYLES.concept
  const Icon = style.icon
  return (
    <div
      className={`rounded-2xl px-3.5 py-2.5 min-w-[168px] max-w-[215px] border transition-all shadow-lg ${
        selected ? 'ring-2 ring-[#D8B36A] scale-[1.03]' : ''
      }`}
      style={{
        backgroundColor: style.bg,
        borderColor: selected ? '#D8B36A' : `${style.color}55`,
      }}
    >
      <Handle type="target" position={Position.Left} className="!bg-[#A9BDAA] !w-2 !h-2 !border-0" />
      <div className="flex items-center gap-2">
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border"
          style={{ backgroundColor: '#101A24', borderColor: `${style.color}40` }}
        >
          <Icon className="w-3.5 h-3.5" style={{ color: style.color }} />
        </div>
        <div className="min-w-0">
          <div className="text-[9.5px] font-mono uppercase tracking-wider" style={{ color: style.color }}>
            {style.label}
          </div>
          <div className="text-xs font-display font-semibold text-[#F5F2E9] truncate">{nd.label}</div>
        </div>
      </div>
      {nd.node_type !== 'reference' && (
        <div className="mt-2 flex items-center gap-2">
          <div className="flex-1 h-1.5 rounded-full bg-[#101A24] overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{ width: `${Math.round(nd.mastery_level * 100)}%`, backgroundColor: style.color }}
            />
          </div>
          <span className="text-[10px] font-mono text-[#A9BDAA]">{Math.round(nd.mastery_level * 100)}%</span>
        </div>
      )}
      <Handle type="source" position={Position.Right} className="!bg-[#D8B36A] !w-2 !h-2 !border-0" />
    </div>
  )
}

const nodeTypes = { academic: AcademicNode }

export function KnowledgeGraphPage() {
  const [searchParams] = useSearchParams()
  const { notify } = useToast()

  const [nodes, setNodes] = useState<Node[]>([])
  const [edges, setEdges] = useState<Edge[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [students, setStudents] = useState<Array<{ id: number; full_name: string }>>([])
  const [summary, setSummary] = useState({ total_nodes: 0, total_edges: 0, inconsistency_edges: 0 })
  const [loading, setLoading] = useState(true)

  const [studentFilter, setStudentFilter] = useState(searchParams.get('student') || '')
  const [courseFilter, setCourseFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [onlyIndicators, setOnlyIndicators] = useState(false)

  const [inspected, setInspected] = useState<{
    node: GraphNodeData
    connections: GraphEdgeData[]
    neighbors: GraphNodeData[]
    submission?: { id: number; title: string; extracted_text?: string; score?: number; max_score?: number } | null
  } | null>(null)

  const loadGraph = useCallback(async () => {
    setLoading(true)
    try {
      const qs = new URLSearchParams()
      if (studentFilter) qs.set('student_id', studentFilter)
      if (courseFilter) qs.set('course_id', courseFilter)
      if (categoryFilter && categoryFilter !== 'all') qs.set('category', categoryFilter)
      if (onlyIndicators) qs.set('only_inconsistencies', 'true')

      const res = await apiRequest<{
        nodes: GraphNodeData[]
        edges: GraphEdgeData[]
        summary: { total_nodes: number; total_edges: number; inconsistency_edges: number }
        courses: Course[]
        students: Array<{ id: number; full_name: string }>
      }>(`/graph?${qs.toString()}`)

      setCourses(res.courses)
      setStudents(res.students)
      setSummary(res.summary)

      const rfNodes: Node[] = res.nodes.map((n, i) => ({
        id: n.id,
        type: 'academic',
        position: n.position || { x: (i % 4) * 280, y: Math.floor(i / 4) * 140 },
        data: n as unknown as Record<string, unknown>,
      }))

      const rfEdges: Edge[] = res.edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        label: e.relation_type.replace('_', ' '),
        animated: e.is_inconsistency || e.relation_type === 'verified_by',
        style: {
          stroke: e.is_inconsistency ? '#D8B36A' : e.relation_type === 'verified_by' ? '#A9BDAA' : '#8EB8D8',
          strokeWidth: e.is_inconsistency ? 2.4 : 1.5,
          strokeDasharray: e.is_inconsistency ? '6 4' : undefined,
        },
        labelStyle: {
          fill: e.is_inconsistency ? '#E5C88B' : '#A9BDAA',
          fontSize: 11,
          fontWeight: 500,
          fontFamily: 'Inter, system-ui, sans-serif',
        },
        labelBgStyle: {
          fill: '#101A24',
          fillOpacity: 0.85,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: e.is_inconsistency ? '#D8B36A' : '#8EB8D8',
        },
      }))

      setNodes(rfNodes)
      setEdges(rfEdges)
    } catch (err: any) {
      notify(err.message || 'Failed to load knowledge graph.', 'error')
    } finally {
      setLoading(false)
    }
  }, [studentFilter, courseFilter, categoryFilter, onlyIndicators, notify])

  useEffect(() => {
    loadGraph()
  }, [loadGraph])

  const onNodeClick = async (_evt: React.MouseEvent, node: Node) => {
    try {
      const detail = await apiRequest<any>(`/graph/node/${node.id}`)
      setInspected(detail)
    } catch (err: any) {
      notify(err.message || 'Could not inspect node.', 'error')
    }
  }

  return (
    <DashboardLayout
      role="faculty"
      title="Cross-Submission Knowledge Graph"
      subtitle="Click any node to explore linked exams, labs, source code, concepts, evidence quotes, and review indicators."
    >
      <div className="space-y-4">
        {/* Filter Bar */}
        <div className="rounded-2xl bg-[#162330]/75 border border-[#A9BDAA]/15 p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={studentFilter}
              onChange={(e) => setStudentFilter(e.target.value)}
              className="rounded-xl border border-[#A9BDAA]/22 bg-[#101A24] px-3 py-2 text-xs text-[#F5F2E9]"
            >
              <option value="">All Students</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>{s.full_name}</option>
              ))}
            </select>
            <select
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              className="rounded-xl border border-[#A9BDAA]/22 bg-[#101A24] px-3 py-2 text-xs text-[#F5F2E9]"
            >
              <option value="">All Courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.code} — {c.name}</option>
              ))}
            </select>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-[#A9BDAA]/22 bg-[#101A24] px-3 py-2 text-xs text-[#F5F2E9]"
            >
              <option value="all">All Artifact Types</option>
              <option value="exam">Exams</option>
              <option value="assignment">Assignments</option>
              <option value="lab">Lab Reports</option>
              <option value="project">Projects</option>
              <option value="code">Source Code</option>
            </select>
            <button
              type="button"
              onClick={() => setOnlyIndicators((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-mono transition-colors ${
                onlyIndicators
                  ? 'border-[#D8B36A] bg-[#D8B36A]/20 text-[#E5C88B]'
                  : 'border-[#A9BDAA]/22 bg-[#101A24] text-[#A9BDAA]'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Indicators Only ({summary.inconsistency_edges})
            </button>
          </div>

          <div className="flex items-center gap-3 text-[11px] font-mono text-[#A9BDAA]">
            <span>{summary.total_nodes} nodes</span>
            <span>·</span>
            <span>{summary.total_edges} edges</span>
          </div>
        </div>

        {/* Interactive Canvas + Inspector */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div
            className={`${
              inspected ? 'xl:col-span-8' : 'xl:col-span-12'
            } h-[600px] rounded-2xl border border-[#A9BDAA]/18 bg-[#0B1219] overflow-hidden relative shadow-soft`}
          >
            {loading ? (
              <div className="h-full flex items-center justify-center">
                <div className="text-xs font-mono text-[#A9BDAA] animate-pulse">Building Knowledge Graph...</div>
              </div>
            ) : nodes.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6">
                <GitFork className="w-8 h-8 text-[#D8B36A] mb-2" />
                <p className="text-sm text-[#F5F2E9]">No graph nodes match the selected filter.</p>
              </div>
            ) : (
              <ReactFlow
                nodes={nodes}
                edges={edges}
                nodeTypes={nodeTypes}
                onNodeClick={onNodeClick}
                fitView
                fitViewOptions={{ padding: 0.18 }}
                minZoom={0.35}
                maxZoom={1.6}
              >
                <Background color="rgba(169,189,170,0.12)" gap={28} />
                <Controls />
                <MiniMap
                  nodeColor={(n) => {
                    const t = (n.data as unknown as GraphNodeData)?.node_type
                    return NODE_STYLES[t]?.color || '#A9BDAA'
                  }}
                  maskColor="rgba(11,18,25,0.72)"
                />
              </ReactFlow>
            )}

            {/* Legend */}
            <div className="absolute bottom-3 left-14 hidden md:flex items-center gap-3 rounded-xl bg-[#101A24]/90 border border-[#A9BDAA]/18 px-3 py-1.5 text-[10.5px] font-mono text-[#C6D1CA]">
              <span className="flex items-center gap-1.5"><span className="w-4 h-0.5 bg-[#8EB8D8]" /> Linked Concept</span>
              <span className="flex items-center gap-1.5"><span className="w-4 border-t-2 border-dashed border-[#D8B36A]" /> Review Indicator</span>
              <span className="flex items-center gap-1.5"><span className="w-4 h-0.5 bg-[#A9BDAA]" /> Verified by Viva</span>
            </div>
          </div>

          {/* Node Inspector Panel */}
          {inspected && (
            <div className="xl:col-span-4 rounded-2xl bg-[#162330]/82 border border-[#A9BDAA]/20 p-5 space-y-4 max-h-[600px] overflow-y-auto">
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#A9BDAA]/12">
                <div>
                  <StatusBadge label={inspected.node.node_type.toUpperCase()} tone="gold" />
                  <h3 className="font-display text-lg font-semibold text-[#F5F2E9] mt-2">
                    {inspected.node.label}
                  </h3>
                  <p className="text-xs text-[#A9BDAA] mt-1 leading-relaxed">{inspected.node.description}</p>
                </div>
                <button onClick={() => setInspected(null)} className="text-[#A9BDAA] hover:text-[#F5F2E9]">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {inspected.submission && (
                <div className="rounded-xl bg-[#101A24] border border-[#A9BDAA]/15 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-[#8EB8D8]">Linked Submission</span>
                    <Link
                      to={`/faculty/assessments/${inspected.submission.id}`}
                      className="inline-flex items-center gap-1 text-[#D8B36A] hover:underline"
                    >
                      Open Analysis <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                  <p className="text-xs text-[#C6D1CA] line-clamp-4 leading-relaxed">
                    {inspected.submission.extracted_text}
                  </p>
                </div>
              )}

              <div className="space-y-2.5">
                <div className="font-mono text-[11px] uppercase tracking-wider text-[#A9BDAA]">
                  Evidence Connections ({inspected.connections.length})
                </div>
                {inspected.connections.map((edge) => {
                  const otherKey = edge.source === inspected.node.id ? edge.target : edge.source
                  const otherNode = inspected.neighbors.find((n) => n.id === otherKey)
                  return (
                    <div
                      key={edge.id}
                      className={`rounded-xl p-3 border text-xs space-y-1.5 ${
                        edge.is_inconsistency
                          ? 'bg-[#D8B36A]/10 border-[#D8B36A]/40'
                          : 'bg-[#101A24]/80 border-[#A9BDAA]/14'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-[#F5F2E9]">{otherNode?.label || otherKey}</span>
                        <span className="font-mono text-[10px] uppercase text-[#D8B36A]">
                          {edge.relation_type.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-[#C6D1CA] leading-relaxed">{edge.evidence_note}</p>
                      {edge.evidence_quote && (
                        <blockquote className="border-l-2 border-[#D8B36A]/50 pl-2 italic text-[11px] text-[#A9BDAA]">
                          “{edge.evidence_quote}”
                        </blockquote>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
