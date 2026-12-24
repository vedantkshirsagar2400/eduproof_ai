export type UserRole = 'faculty' | 'student'

export interface User {
  id: number
  email: string
  full_name: string
  role: UserRole
  department: string
  institution: string
  title: string
  student_id_code?: string | null
  cohort?: string
  avatar_initials: string
  created_at?: string | null
}

export interface AIStatus {
  ai_mode: string
  is_demo_mode: boolean
  ocr_provider: string
  engine_label: string
  models: {
    llm: string
    ocr: string
    embeddings: string
  }
  disclaimer: string
}

export interface Course {
  id: number
  code: string
  name: string
  semester: string
  description: string
  department: string
  faculty_id: number
  faculty_name: string
  credits: number
  rubric_count: number
  submission_count: number
  created_at?: string
}

export interface RubricCriterion {
  id: string
  name: string
  description: string
  max_marks: number
  keywords: string[]
}

export interface Rubric {
  id: number
  course_id: number
  course_code: string
  title: string
  question_prompt: string
  reference_answer: string
  max_marks: number
  criteria: RubricCriterion[]
  created_at?: string
}

export interface Submission {
  id: number
  student_id: number
  student_name: string
  student_code: string
  course_id: number
  course_code: string
  course_name: string
  rubric_id: number | null
  rubric_title: string | null
  title: string
  category: 'exam' | 'assignment' | 'lab' | 'project' | 'code'
  status: string
  file_name: string
  file_type: string
  file_size: number
  ocr_confidence: number
  ocr_provider: string
  is_demo_data: boolean
  has_assessment: boolean
  score: number | null
  max_score: number | null
  confidence_score: number | null
  inconsistency_count: number
  submitted_at: string
  updated_at: string
  file_url: string
  extracted_text?: string
}

export interface CriterionScore {
  id: number
  criterion_name: string
  description: string
  ai_score: number
  final_score: number
  max_marks: number
  confidence: number
  feedback: string
  evidence_quote: string
  overridden_by_faculty: boolean
}

export interface EvidenceSpan {
  id: string
  quote: string
  criterion: string
  alignment: 'strong' | 'partial' | 'gap'
  start_idx: number
  end_idx: number
  note: string
}

export interface Inconsistency {
  id: string
  concept: string
  severity: 'review' | 'info'
  indicator_note: string
  source_submission_id?: number
  source_title?: string
  quote_current?: string
  quote_prior?: string
}

export interface LearningGap {
  concept: string
  status: string
  priority: 'high' | 'medium' | 'low'
  recommendation: string
  course_code?: string
  submission_title?: string
}

export interface QuestionResult {
  id: string
  question: string
  extracted_answer: string
  score: number
  max_score: number
  confidence: number
  rationale: string
}

export interface AuditLog {
  id: number
  actor_name: string
  action: string
  detail: string
  created_at: string
}

export interface Assessment {
  id: number
  submission_id: number
  total_score: number
  max_score: number
  percentage: number
  semantic_similarity: number
  confidence_score: number
  ai_mode: string
  engine_label: string
  summary_feedback: string
  faculty_comment: string
  review_status: 'ai_draft' | 'faculty_reviewed' | 'approved' | 'released'
  release_to_student: boolean
  questions: QuestionResult[]
  evidence_spans: EvidenceSpan[]
  learning_gaps: LearningGap[]
  criterion_scores: CriterionScore[]
  inconsistencies?: Inconsistency[]
  audit_logs?: AuditLog[]
  created_at?: string
  updated_at?: string
}

export interface StudentSummaryRow extends User {
  submission_count: number
  average_score: number | null
  inconsistency_alerts: number
  courses: string[]
  viva_count: number
  passport_count: number
  status: string
}

export interface GraphNodeData {
  id: string
  db_id: number
  label: string
  node_type: 'student' | 'concept' | 'exam' | 'assignment' | 'lab' | 'project' | 'code' | 'reference' | 'viva'
  student_id: number | null
  course_id: number | null
  submission_id: number | null
  mastery_level: number
  description: string
  position?: { x: number; y: number }
}

export interface GraphEdgeData {
  id: string
  source: string
  target: string
  relation_type: string
  strength: number
  evidence_note: string
  evidence_quote: string
  is_inconsistency: boolean
}

export interface VivaMessage {
  id: number
  sequence: number
  role: 'question' | 'answer' | 'evaluation'
  content: string
  concept_tag: string
  reference_excerpt: string
  input_mode: 'text' | 'voice'
  alignment_score: number | null
  evaluation: {
    alignment_score?: number
    oral_score_10?: number
    written_overlap?: number
    excerpt_overlap?: number
    word_count?: number
    verdict?: string
    strengths?: string
    follow_up_prompt?: string
    ai_mode?: string
    disclaimer?: string
  }
  created_at: string
}

export interface VivaSession {
  id: number
  student_id: number
  student_name: string
  course_id: number | null
  course_code: string
  submission_id: number | null
  submission_title: string
  topic: string
  status: 'in_progress' | 'completed'
  ai_mode: string
  current_question_index: number
  overall_alignment: number
  oral_score: number
  summary_report: {
    summary_note?: string
    recommendation?: string
    questions_evaluated?: number
    planned_questions?: Array<{ question: string; concept_tag: string }>
  }
  faculty_notes: string
  created_at: string
  completed_at: string | null
  messages?: VivaMessage[]
}

export interface PassportReport {
  id: number
  passport_code: string
  student_id: number
  student_name: string
  student_code: string
  course_id: number | null
  course_code: string
  course_name: string
  submission_id: number | null
  viva_session_id: number | null
  title: string
  faculty_comments: string
  visible_to_student: boolean
  ai_mode: string
  snapshot: {
    student?: User
    course?: Course
    submission?: Submission
    assessment?: Assessment
    inconsistencies?: Inconsistency[]
    audit_logs?: AuditLog[]
    viva_summary?: {
      topic?: string
      status?: string
      overall_alignment?: number
      oral_score?: number
      summary_note?: string
      recommendation?: string
    }
  }
  generated_at: string
  download_url: string
}
