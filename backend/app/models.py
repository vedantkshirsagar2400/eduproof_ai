from datetime import datetime, timezone
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def iso(dt: datetime | None) -> str | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.isoformat()


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(255), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    full_name = db.Column(db.String(160), nullable=False)
    role = db.Column(db.String(20), nullable=False, default="student", index=True)  # faculty | student
    department = db.Column(db.String(120), default="Computer Science & Engineering")
    institution = db.Column(db.String(160), default="Meridian University")
    title = db.Column(db.String(120), default="")
    student_id_code = db.Column(db.String(40), unique=True, nullable=True, index=True)
    cohort = db.Column(db.String(60), default="Fall 2026")
    avatar_initials = db.Column(db.String(6), default="EP")
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow)

    # Relationships
    taught_courses = db.relationship("Course", back_populates="faculty", lazy="dynamic")
    submissions = db.relationship(
        "Submission", back_populates="student", foreign_keys="Submission.student_id", lazy="dynamic"
    )

    def to_dict(self, include_private: bool = False) -> dict:
        data = {
            "id": self.id,
            "email": self.email,
            "full_name": self.full_name,
            "role": self.role,
            "department": self.department,
            "institution": self.institution,
            "title": self.title,
            "student_id_code": self.student_id_code,
            "cohort": self.cohort,
            "avatar_initials": self.avatar_initials,
            "created_at": iso(self.created_at),
        }
        if include_private:
            data["is_active"] = self.is_active
        return data


class PasswordResetToken(db.Model):
    __tablename__ = "password_reset_tokens"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    token = db.Column(db.String(128), unique=True, nullable=False, index=True)
    expires_at = db.Column(db.DateTime(timezone=True), nullable=False)
    used = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow)


class RevokedToken(db.Model):
    __tablename__ = "revoked_tokens"

    id = db.Column(db.Integer, primary_key=True)
    token_hash = db.Column(db.String(128), unique=True, nullable=False, index=True)
    revoked_at = db.Column(db.DateTime(timezone=True), default=utcnow)


class Course(db.Model):
    __tablename__ = "courses"

    id = db.Column(db.Integer, primary_key=True)
    code = db.Column(db.String(32), unique=True, nullable=False, index=True)
    name = db.Column(db.String(180), nullable=False)
    semester = db.Column(db.String(60), default="Fall 2026")
    description = db.Column(db.Text, default="")
    department = db.Column(db.String(120), default="Computer Science & Engineering")
    faculty_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    credits = db.Column(db.Integer, default=4)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow)

    faculty = db.relationship("User", back_populates="taught_courses")
    rubrics = db.relationship("Rubric", back_populates="course", cascade="all, delete-orphan")
    submissions = db.relationship("Submission", back_populates="course", cascade="all, delete-orphan")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "code": self.code,
            "name": self.name,
            "semester": self.semester,
            "description": self.description,
            "department": self.department,
            "faculty_id": self.faculty_id,
            "faculty_name": self.faculty.full_name if self.faculty else "Faculty",
            "credits": self.credits,
            "rubric_count": len(self.rubrics),
            "submission_count": len(self.submissions),
            "created_at": iso(self.created_at),
        }


class Enrollment(db.Model):
    __tablename__ = "enrollments"

    id = db.Column(db.Integer, primary_key=True)
    course_id = db.Column(db.Integer, db.ForeignKey("courses.id", ondelete="CASCADE"), nullable=False)
    student_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    enrolled_at = db.Column(db.DateTime(timezone=True), default=utcnow)

    __table_args__ = (db.UniqueConstraint("course_id", "student_id", name="uq_course_student"),)


class Rubric(db.Model):
    __tablename__ = "rubrics"

    id = db.Column(db.Integer, primary_key=True)
    course_id = db.Column(db.Integer, db.ForeignKey("courses.id", ondelete="CASCADE"), nullable=False)
    title = db.Column(db.String(200), nullable=False)
    question_prompt = db.Column(db.Text, nullable=False)
    reference_answer = db.Column(db.Text, nullable=False)
    max_marks = db.Column(db.Float, default=20.0)
    # JSON array of {id, name, description, weight, max_marks, keywords}
    criteria_json = db.Column(db.JSON, nullable=False, default=list)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow)

    course = db.relationship("Course", back_populates="rubrics")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "course_id": self.course_id,
            "course_code": self.course.code if self.course else "",
            "title": self.title,
            "question_prompt": self.question_prompt,
            "reference_answer": self.reference_answer,
            "max_marks": self.max_marks,
            "criteria": self.criteria_json or [],
            "created_at": iso(self.created_at),
        }


class Submission(db.Model):
    __tablename__ = "submissions"

    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    course_id = db.Column(db.Integer, db.ForeignKey("courses.id", ondelete="CASCADE"), nullable=False, index=True)
    rubric_id = db.Column(db.Integer, db.ForeignKey("rubrics.id", ondelete="SET NULL"), nullable=True)
    title = db.Column(db.String(220), nullable=False)
    category = db.Column(db.String(40), nullable=False, index=True)  # exam | assignment | lab | project | code
    status = db.Column(db.String(40), default="uploaded", index=True)  # uploaded | processing | reviewed | pending_review | flagged_indicator
    file_name = db.Column(db.String(255), nullable=False)
    stored_path = db.Column(db.String(500), nullable=False)
    file_type = db.Column(db.String(32), default="txt")
    file_size = db.Column(db.Integer, default=0)
    extracted_text = db.Column(db.Text, default="")
    ocr_confidence = db.Column(db.Float, default=0.0)
    ocr_provider = db.Column(db.String(80), default="demo-ocr-pipeline")
    is_demo_data = db.Column(db.Boolean, default=False)
    submitted_at = db.Column(db.DateTime(timezone=True), default=utcnow)
    updated_at = db.Column(db.DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    student = db.relationship("User", back_populates="submissions", foreign_keys=[student_id])
    course = db.relationship("Course", back_populates="submissions")
    rubric = db.relationship("Rubric")
    assessment = db.relationship("Assessment", back_populates="submission", uselist=False, cascade="all, delete-orphan")

    def to_dict(self, include_text: bool = False) -> dict:
        data = {
            "id": self.id,
            "student_id": self.student_id,
            "student_name": self.student.full_name if self.student else "",
            "student_code": self.student.student_id_code if self.student else "",
            "course_id": self.course_id,
            "course_code": self.course.code if self.course else "",
            "course_name": self.course.name if self.course else "",
            "rubric_id": self.rubric_id,
            "rubric_title": self.rubric.title if self.rubric else None,
            "title": self.title,
            "category": self.category,
            "status": self.status,
            "file_name": self.file_name,
            "file_type": self.file_type,
            "file_size": self.file_size,
            "ocr_confidence": round(self.ocr_confidence or 0.0, 2),
            "ocr_provider": self.ocr_provider,
            "is_demo_data": self.is_demo_data,
            "has_assessment": self.assessment is not None,
            "score": round(self.assessment.total_score, 2) if self.assessment else None,
            "max_score": round(self.assessment.max_score, 2) if self.assessment else None,
            "confidence_score": round(self.assessment.confidence_score, 2) if self.assessment else None,
            "inconsistency_count": len(self.assessment.inconsistencies_json or []) if self.assessment else 0,
            "submitted_at": iso(self.submitted_at),
            "updated_at": iso(self.updated_at),
            "file_url": f"/api/submissions/{self.id}/file",
        }
        if include_text:
            data["extracted_text"] = self.extracted_text or ""
        return data


class Assessment(db.Model):
    __tablename__ = "assessments"

    id = db.Column(db.Integer, primary_key=True)
    submission_id = db.Column(db.Integer, db.ForeignKey("submissions.id", ondelete="CASCADE"), unique=True, nullable=False)
    total_score = db.Column(db.Float, default=0.0)
    max_score = db.Column(db.Float, default=20.0)
    semantic_similarity = db.Column(db.Float, default=0.0)
    confidence_score = db.Column(db.Float, default=0.0)
    ai_mode = db.Column(db.String(40), default="demo")  # demo | openai | huggingface
    engine_label = db.Column(db.String(120), default="Demo Local Semantic Evaluator (TF-IDF + Rubric)")
    summary_feedback = db.Column(db.Text, default="")
    faculty_comment = db.Column(db.Text, default="")
    review_status = db.Column(db.String(40), default="ai_draft")  # ai_draft | faculty_reviewed | approved | released
    release_to_student = db.Column(db.Boolean, default=False)
    # JSON arrays for rich structured explainability
    questions_json = db.Column(db.JSON, default=list)        # [{id, question, extracted_answer, score, max_score, rationale, confidence}]
    evidence_spans_json = db.Column(db.JSON, default=list)   # [{id, quote, criterion, alignment, start_idx, end_idx, note}]
    inconsistencies_json = db.Column(db.JSON, default=list)  # [{id, concept, severity, indicator_note, source_submission_id, source_title, quote_current, quote_prior}]
    learning_gaps_json = db.Column(db.JSON, default=list)    # [{concept, status, recommendation, priority}]
    # Optional serialized embedding vector (mirrors pgvector column in PostgreSQL schema)
    embedding_json = db.Column(db.JSON, default=list)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow)
    updated_at = db.Column(db.DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    submission = db.relationship("Submission", back_populates="assessment")
    criterion_scores = db.relationship("CriterionScore", back_populates="assessment", cascade="all, delete-orphan")
    audit_logs = db.relationship("AuditLog", back_populates="assessment", cascade="all, delete-orphan", order_by="AuditLog.created_at.desc()")

    def to_dict(self, student_safe: bool = False) -> dict:
        data = {
            "id": self.id,
            "submission_id": self.submission_id,
            "total_score": round(self.total_score, 2),
            "max_score": round(self.max_score, 2),
            "percentage": round((self.total_score / self.max_score * 100) if self.max_score else 0, 1),
            "semantic_similarity": round(self.semantic_similarity, 3),
            "confidence_score": round(self.confidence_score, 2),
            "ai_mode": self.ai_mode,
            "engine_label": self.engine_label,
            "summary_feedback": self.summary_feedback,
            "faculty_comment": self.faculty_comment,
            "review_status": self.review_status,
            "release_to_student": self.release_to_student,
            "questions": self.questions_json or [],
            "evidence_spans": self.evidence_spans_json or [],
            "learning_gaps": self.learning_gaps_json or [],
            "criterion_scores": [c.to_dict() for c in self.criterion_scores],
            "created_at": iso(self.created_at),
            "updated_at": iso(self.updated_at),
        }
        if not student_safe:
            data["inconsistencies"] = self.inconsistencies_json or []
            data["audit_logs"] = [a.to_dict() for a in self.audit_logs]
        return data


class CriterionScore(db.Model):
    __tablename__ = "criterion_scores"

    id = db.Column(db.Integer, primary_key=True)
    assessment_id = db.Column(db.Integer, db.ForeignKey("assessments.id", ondelete="CASCADE"), nullable=False)
    criterion_name = db.Column(db.String(160), nullable=False)
    description = db.Column(db.Text, default="")
    ai_score = db.Column(db.Float, default=0.0)
    final_score = db.Column(db.Float, default=0.0)
    max_marks = db.Column(db.Float, default=5.0)
    confidence = db.Column(db.Float, default=0.0)
    feedback = db.Column(db.Text, default="")
    evidence_quote = db.Column(db.Text, default="")
    overridden_by_faculty = db.Column(db.Boolean, default=False)

    assessment = db.relationship("Assessment", back_populates="criterion_scores")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "criterion_name": self.criterion_name,
            "description": self.description,
            "ai_score": round(self.ai_score, 2),
            "final_score": round(self.final_score, 2),
            "max_marks": round(self.max_marks, 2),
            "confidence": round(self.confidence, 2),
            "feedback": self.feedback,
            "evidence_quote": self.evidence_quote,
            "overridden_by_faculty": self.overridden_by_faculty,
        }


class ConceptNode(db.Model):
    __tablename__ = "concept_nodes"

    id = db.Column(db.Integer, primary_key=True)
    node_key = db.Column(db.String(120), unique=True, nullable=False, index=True)
    label = db.Column(db.String(180), nullable=False)
    node_type = db.Column(db.String(40), nullable=False, index=True)  # student | concept | exam | assignment | lab | project | code | reference | viva
    student_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True)
    course_id = db.Column(db.Integer, db.ForeignKey("courses.id", ondelete="SET NULL"), nullable=True, index=True)
    submission_id = db.Column(db.Integer, db.ForeignKey("submissions.id", ondelete="SET NULL"), nullable=True)
    mastery_level = db.Column(db.Float, default=0.75)  # 0.0 - 1.0
    description = db.Column(db.Text, default="")
    metadata_json = db.Column(db.JSON, default=dict)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow)

    def to_dict(self) -> dict:
        return {
            "id": self.node_key,
            "db_id": self.id,
            "label": self.label,
            "node_type": self.node_type,
            "student_id": self.student_id,
            "course_id": self.course_id,
            "submission_id": self.submission_id,
            "mastery_level": round(self.mastery_level or 0.0, 2),
            "description": self.description,
            "metadata": self.metadata_json or {},
        }


class KnowledgeEdge(db.Model):
    __tablename__ = "knowledge_edges"

    id = db.Column(db.Integer, primary_key=True)
    source_key = db.Column(db.String(120), db.ForeignKey("concept_nodes.node_key", ondelete="CASCADE"), nullable=False, index=True)
    target_key = db.Column(db.String(120), db.ForeignKey("concept_nodes.node_key", ondelete="CASCADE"), nullable=False, index=True)
    relation_type = db.Column(db.String(40), nullable=False)  # demonstrates | applies | reinforces | contradicts | grounded_by | verified_by | submitted
    strength = db.Column(db.Float, default=0.75)
    evidence_note = db.Column(db.Text, default="")
    evidence_quote = db.Column(db.Text, default="")
    is_inconsistency = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow)

    def to_dict(self) -> dict:
        return {
            "id": f"e-{self.id}",
            "source": self.source_key,
            "target": self.target_key,
            "relation_type": self.relation_type,
            "strength": round(self.strength or 0.0, 2),
            "evidence_note": self.evidence_note,
            "evidence_quote": self.evidence_quote,
            "is_inconsistency": self.is_inconsistency,
        }


class VivaSession(db.Model):
    __tablename__ = "viva_sessions"

    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    course_id = db.Column(db.Integer, db.ForeignKey("courses.id", ondelete="SET NULL"), nullable=True)
    submission_id = db.Column(db.Integer, db.ForeignKey("submissions.id", ondelete="SET NULL"), nullable=True)
    topic = db.Column(db.String(200), nullable=False)
    status = db.Column(db.String(30), default="in_progress")  # in_progress | completed
    ai_mode = db.Column(db.String(40), default="demo")
    current_question_index = db.Column(db.Integer, default=0)
    overall_alignment = db.Column(db.Float, default=0.0)
    oral_score = db.Column(db.Float, default=0.0)
    summary_report_json = db.Column(db.JSON, default=dict)
    faculty_notes = db.Column(db.Text, default="")
    created_by = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow)
    completed_at = db.Column(db.DateTime(timezone=True), nullable=True)

    student = db.relationship("User", foreign_keys=[student_id])
    course = db.relationship("Course")
    submission = db.relationship("Submission")
    messages = db.relationship("VivaMessage", back_populates="session", cascade="all, delete-orphan", order_by="VivaMessage.sequence.asc()")

    def to_dict(self, include_messages: bool = True) -> dict:
        data = {
            "id": self.id,
            "student_id": self.student_id,
            "student_name": self.student.full_name if self.student else "",
            "course_id": self.course_id,
            "course_code": self.course.code if self.course else "",
            "submission_id": self.submission_id,
            "submission_title": self.submission.title if self.submission else "",
            "topic": self.topic,
            "status": self.status,
            "ai_mode": self.ai_mode,
            "current_question_index": self.current_question_index,
            "overall_alignment": round(self.overall_alignment or 0.0, 2),
            "oral_score": round(self.oral_score or 0.0, 2),
            "summary_report": self.summary_report_json or {},
            "faculty_notes": self.faculty_notes,
            "created_at": iso(self.created_at),
            "completed_at": iso(self.completed_at),
        }
        if include_messages:
            data["messages"] = [m.to_dict() for m in self.messages]
        return data


class VivaMessage(db.Model):
    __tablename__ = "viva_messages"

    id = db.Column(db.Integer, primary_key=True)
    session_id = db.Column(db.Integer, db.ForeignKey("viva_sessions.id", ondelete="CASCADE"), nullable=False)
    sequence = db.Column(db.Integer, nullable=False, default=1)
    role = db.Column(db.String(20), nullable=False)  # question | answer | evaluation
    content = db.Column(db.Text, nullable=False)
    concept_tag = db.Column(db.String(120), default="")
    reference_excerpt = db.Column(db.Text, default="")
    input_mode = db.Column(db.String(20), default="text")  # text | voice
    alignment_score = db.Column(db.Float, nullable=True)
    evaluation_json = db.Column(db.JSON, default=dict)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow)

    session = db.relationship("VivaSession", back_populates="messages")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "sequence": self.sequence,
            "role": self.role,
            "content": self.content,
            "concept_tag": self.concept_tag,
            "reference_excerpt": self.reference_excerpt,
            "input_mode": self.input_mode,
            "alignment_score": round(self.alignment_score, 2) if self.alignment_score is not None else None,
            "evaluation": self.evaluation_json or {},
            "created_at": iso(self.created_at),
        }


class PassportReport(db.Model):
    __tablename__ = "passport_reports"

    id = db.Column(db.Integer, primary_key=True)
    passport_code = db.Column(db.String(40), unique=True, nullable=False, index=True)
    student_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    course_id = db.Column(db.Integer, db.ForeignKey("courses.id", ondelete="SET NULL"), nullable=True)
    submission_id = db.Column(db.Integer, db.ForeignKey("submissions.id", ondelete="SET NULL"), nullable=True)
    viva_session_id = db.Column(db.Integer, db.ForeignKey("viva_sessions.id", ondelete="SET NULL"), nullable=True)
    title = db.Column(db.String(220), nullable=False)
    faculty_comments = db.Column(db.Text, default="")
    visible_to_student = db.Column(db.Boolean, default=False)
    ai_mode = db.Column(db.String(40), default="demo")
    snapshot_json = db.Column(db.JSON, default=dict)
    generated_by = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    generated_at = db.Column(db.DateTime(timezone=True), default=utcnow)

    student = db.relationship("User", foreign_keys=[student_id])
    course = db.relationship("Course")
    submission = db.relationship("Submission")

    def to_dict(self, student_safe: bool = False) -> dict:
        snapshot = dict(self.snapshot_json or {})
        if student_safe:
            snapshot.pop("inconsistencies", None)
            snapshot.pop("internal_audit_notes", None)
        return {
            "id": self.id,
            "passport_code": self.passport_code,
            "student_id": self.student_id,
            "student_name": self.student.full_name if self.student else "",
            "student_code": self.student.student_id_code if self.student else "",
            "course_id": self.course_id,
            "course_code": self.course.code if self.course else "",
            "course_name": self.course.name if self.course else "",
            "submission_id": self.submission_id,
            "viva_session_id": self.viva_session_id,
            "title": self.title,
            "faculty_comments": self.faculty_comments,
            "visible_to_student": self.visible_to_student,
            "ai_mode": self.ai_mode,
            "snapshot": snapshot,
            "generated_at": iso(self.generated_at),
            "download_url": f"/api/passport/{self.id}/pdf",
        }


class AuditLog(db.Model):
    __tablename__ = "audit_logs"

    id = db.Column(db.Integer, primary_key=True)
    assessment_id = db.Column(db.Integer, db.ForeignKey("assessments.id", ondelete="CASCADE"), nullable=True)
    actor_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    actor_name = db.Column(db.String(160), default="System")
    action = db.Column(db.String(120), nullable=False)
    detail = db.Column(db.Text, default="")
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow)

    assessment = db.relationship("Assessment", back_populates="audit_logs")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "actor_name": self.actor_name,
            "action": self.action,
            "detail": self.detail,
            "created_at": iso(self.created_at),
        }


class ContactInquiry(db.Model):
    __tablename__ = "contact_inquiries"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(160), nullable=False)
    email = db.Column(db.String(255), nullable=False)
    institution = db.Column(db.String(200), default="")
    role = db.Column(db.String(80), default="Faculty")
    message = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), default=utcnow)


class SystemSetting(db.Model):
    __tablename__ = "system_settings"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    preferences_json = db.Column(db.JSON, default=dict)
    updated_at = db.Column(db.DateTime(timezone=True), default=utcnow, onupdate=utcnow)
