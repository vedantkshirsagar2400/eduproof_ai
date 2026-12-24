import uuid
from pathlib import Path

from flask import Blueprint, current_app, g, jsonify, request, send_file
from werkzeug.utils import secure_filename

from ..auth import auth_required, faculty_required
from ..models import (
    Assessment,
    AuditLog,
    ConceptNode,
    Course,
    CriterionScore,
    KnowledgeEdge,
    Rubric,
    Submission,
    User,
    db,
)
from ..services.ai_providers import evaluate_submission
from ..services.doc_processor import extract_document_text

submission_bp = Blueprint("submissions", __name__, url_prefix="/api/submissions")


def _allowed_file(filename: str) -> bool:
    if "." not in filename:
        return False
    ext = filename.rsplit(".", 1)[1].lower()
    return ext in current_app.config["ALLOWED_EXTENSIONS"]


def run_assessment_pipeline(sub: Submission, actor_name: str = "EduProof AI") -> Assessment:
    """Run (or re-run) explainable rubric evaluation and update knowledge graph nodes."""
    rubric = sub.rubric or Rubric.query.filter_by(course_id=sub.course_id).first()
    prior_subs = (
        Submission.query.filter(
            Submission.student_id == sub.student_id,
            Submission.id != sub.id,
        )
        .order_by(Submission.submitted_at.desc())
        .limit(6)
        .all()
    )
    prior_payload = [
        {"id": p.id, "title": p.title, "category": p.category, "extracted_text": p.extracted_text}
        for p in prior_subs
    ]

    result = evaluate_submission(
        extracted_text=sub.extracted_text or "",
        rubric_title=rubric.title if rubric else f"{sub.course.code} Evaluation Rubric",
        question_prompt=rubric.question_prompt if rubric else sub.title,
        reference_answer=rubric.reference_answer if rubric else sub.title,
        criteria=(rubric.criteria_json if rubric else []),
        max_marks=(rubric.max_marks if rubric else 20.0),
        prior_submissions=prior_payload,
    )

    assessment = sub.assessment
    if not assessment:
        assessment = Assessment(submission_id=sub.id)
        db.session.add(assessment)
        db.session.flush()
    else:
        CriterionScore.query.filter_by(assessment_id=assessment.id).delete()

    assessment.total_score = result["total_score"]
    assessment.max_score = result["max_score"]
    assessment.semantic_similarity = result["semantic_similarity"]
    assessment.confidence_score = result["confidence_score"]
    assessment.ai_mode = result["ai_mode"]
    assessment.engine_label = result["engine_label"]
    assessment.summary_feedback = result["summary_feedback"]
    assessment.questions_json = result["questions"]
    assessment.evidence_spans_json = result["evidence_spans"]
    assessment.inconsistencies_json = result["inconsistencies"]
    assessment.learning_gaps_json = result["learning_gaps"]
    assessment.embedding_json = result["embedding"]
    if assessment.review_status not in {"faculty_reviewed", "approved", "released"}:
        assessment.review_status = "ai_draft"

    for c in result["criterion_scores"]:
        db.session.add(
            CriterionScore(
                assessment_id=assessment.id,
                criterion_name=c["criterion_name"],
                description=c["description"],
                ai_score=c["ai_score"],
                final_score=c["final_score"],
                max_marks=c["max_marks"],
                confidence=c["confidence"],
                feedback=c["feedback"],
                evidence_quote=c["evidence_quote"],
            )
        )

    sub.status = "flagged_indicator" if result["inconsistencies"] else "pending_review"
    db.session.add(
        AuditLog(
            assessment_id=assessment.id,
            actor_name=actor_name,
            action="AI Assessment Generated",
            detail=(
                f"Mode={result['ai_mode']}, score={result['total_score']}/{result['max_score']}, "
                f"confidence={int(result['confidence_score'] * 100)}%, "
                f"indicators={len(result['inconsistencies'])}."
            ),
        )
    )

    # Ensure submission node exists on the cross-submission knowledge graph
    student_key = f"student-{sub.student_id}"
    if not ConceptNode.query.filter_by(node_key=student_key).first():
        db.session.add(
            ConceptNode(
                node_key=student_key,
                label=sub.student.full_name,
                node_type="student",
                student_id=sub.student_id,
                mastery_level=0.8,
                description=f"Learner profile ({sub.student.student_id_code or 'MU'}).",
            )
        )
    sub_key = f"sub-{sub.id}"
    if not ConceptNode.query.filter_by(node_key=sub_key).first():
        db.session.add(
            ConceptNode(
                node_key=sub_key,
                label=sub.title[:48],
                node_type=sub.category,
                student_id=sub.student_id,
                course_id=sub.course_id,
                submission_id=sub.id,
                mastery_level=min(1.0, (result["total_score"] / max(1.0, result["max_score"]))),
                description=f"{sub.category.title()} submission for {sub.course.code}.",
            )
        )
        db.session.flush()
        db.session.add(
            KnowledgeEdge(
                source_key=student_key,
                target_key=sub_key,
                relation_type="submitted",
                strength=0.95,
                evidence_note=f"Uploaded as {sub.category} in {sub.course.code}.",
            )
        )

    # Connect inconsistency edges if referencing a prior submission node
    for inc in result["inconsistencies"]:
        prior_id = inc.get("source_submission_id")
        if prior_id:
            prior_key = f"sub-{prior_id}"
            if ConceptNode.query.filter_by(node_key=prior_key).first():
                exists = KnowledgeEdge.query.filter_by(
                    source_key=sub_key, target_key=prior_key, relation_type="contradicts"
                ).first()
                if not exists:
                    db.session.add(
                        KnowledgeEdge(
                            source_key=sub_key,
                            target_key=prior_key,
                            relation_type="contradicts",
                            strength=0.58,
                            evidence_note=inc.get("indicator_note", ""),
                            evidence_quote=inc.get("quote_current", "")[:200],
                            is_inconsistency=True,
                        )
                    )

    db.session.commit()
    return assessment


@submission_bp.get("")
@auth_required
def list_submissions():
    q = Submission.query
    if g.current_user.role == "student":
        q = q.filter_by(student_id=g.current_user.id)
    else:
        student_id = request.args.get("student_id", type=int)
        course_id = request.args.get("course_id", type=int)
        category = (request.args.get("category") or "").strip().lower()
        status = (request.args.get("status") or "").strip().lower()
        search = (request.args.get("search") or "").strip().lower()
        if student_id:
            q = q.filter_by(student_id=student_id)
        if course_id:
            q = q.filter_by(course_id=course_id)
        if category and category != "all":
            q = q.filter_by(category=category)
        if status and status != "all":
            q = q.filter_by(status=status)
        if search:
            all_subs = q.order_by(Submission.submitted_at.desc()).all()
            filtered = [
                s for s in all_subs
                if search in f"{s.title} {s.student.full_name} {s.course.code} {s.file_name}".lower()
            ]
            return jsonify({"submissions": [s.to_dict() for s in filtered]}), 200

    subs = q.order_by(Submission.submitted_at.desc()).all()
    return jsonify({"submissions": [s.to_dict() for s in subs]}), 200


@submission_bp.post("/upload")
@faculty_required
def upload_submission():
    if "file" not in request.files:
        return jsonify({"error": "No file attached to the upload request."}), 400
    f = request.files["file"]
    if not f or not f.filename:
        return jsonify({"error": "Please select a valid file to upload."}), 400
    if not _allowed_file(f.filename):
        return jsonify({"error": "Unsupported file type. Allowed: PDF, JPG, PNG, DOCX, TXT, MD, PY, JS, TS, JAVA, C/CPP, CSV, JSON."}), 400

    student_id = request.form.get("student_id", type=int)
    course_id = request.form.get("course_id", type=int)
    rubric_id = request.form.get("rubric_id", type=int)
    title = (request.form.get("title") or "").strip()
    category = (request.form.get("category") or "assignment").strip().lower()
    run_ai = request.form.get("auto_assess", "true").lower() == "true"

    if category not in {"exam", "assignment", "lab", "project", "code"}:
        category = "assignment"
    if not student_id or not User.query.filter_by(id=student_id, role="student").first():
        return jsonify({"error": "Please select a valid student."}), 400
    if not course_id or not Course.query.get(course_id):
        return jsonify({"error": "Please select a valid course."}), 400

    orig_name = secure_filename(f.filename)
    ext = orig_name.rsplit(".", 1)[1].lower() if "." in orig_name else "txt"
    stored_name = f"{uuid.uuid4().hex}.{ext}"
    upload_dir: Path = current_app.config["UPLOAD_FOLDER"]
    upload_dir.mkdir(parents=True, exist_ok=True)
    save_path = (upload_dir / stored_name).resolve()

    # Prevent path traversal
    if upload_dir not in save_path.parents:
        return jsonify({"error": "Invalid file path."}), 400

    f.save(str(save_path))
    file_size = save_path.stat().st_size

    extracted_text, ocr_conf, ocr_provider = extract_document_text(
        save_path, ext, ocr_provider=current_app.config["OCR_PROVIDER"]
    )
    # Allow faculty to optionally supply a manual transcript / handwritten note on upload
    manual_text = (request.form.get("transcript_override") or "").strip()
    if manual_text:
        extracted_text = manual_text
        ocr_conf = 0.99
        ocr_provider = "Faculty Verified Transcript"

    sub = Submission(
        student_id=student_id,
        course_id=course_id,
        rubric_id=rubric_id,
        title=title or orig_name,
        category=category,
        status="uploaded",
        file_name=orig_name,
        stored_path=str(save_path),
        file_type=ext,
        file_size=file_size,
        extracted_text=extracted_text,
        ocr_confidence=ocr_conf,
        ocr_provider=ocr_provider,
        is_demo_data=False,
    )
    db.session.add(sub)
    db.session.commit()

    assessment = None
    if run_ai:
        assessment = run_assessment_pipeline(sub, actor_name=f"{g.current_user.full_name} (Auto-Run)")

    return jsonify({
        "submission": sub.to_dict(include_text=True),
        "assessment": assessment.to_dict() if assessment else None,
        "message": "Submission uploaded and processed successfully.",
    }), 201


@submission_bp.get("/<int:submission_id>")
@auth_required
def get_submission(submission_id: int):
    sub = Submission.query.get_or_404(submission_id)
    if g.current_user.role == "student" and sub.student_id != g.current_user.id:
        return jsonify({"error": "Access denied."}), 403
    return jsonify({
        "submission": sub.to_dict(include_text=True),
        "rubric": sub.rubric.to_dict() if sub.rubric else None,
    }), 200


@submission_bp.get("/<int:submission_id>/file")
@auth_required
def download_submission_file(submission_id: int):
    sub = Submission.query.get_or_404(submission_id)
    if g.current_user.role == "student" and sub.student_id != g.current_user.id:
        return jsonify({"error": "Access denied."}), 403
    file_path = Path(sub.stored_path).resolve()
    if not file_path.exists():
        return jsonify({"error": "Stored file not found on disk."}), 404
    as_attachment = request.args.get("download", "false").lower() == "true"
    return send_file(str(file_path), as_attachment=as_attachment, download_name=sub.file_name)


@submission_bp.put("/<int:submission_id>/transcript")
@faculty_required
def update_transcript(submission_id: int):
    sub = Submission.query.get_or_404(submission_id)
    data = request.get_json(silent=True) or {}
    new_text = (data.get("extracted_text") or "").strip()
    if not new_text:
        return jsonify({"error": "Transcript text cannot be empty."}), 400
    sub.extracted_text = new_text
    sub.ocr_confidence = 0.99
    sub.ocr_provider = "Faculty Corrected Transcript"
    db.session.commit()
    return jsonify({"submission": sub.to_dict(include_text=True)}), 200


@submission_bp.post("/<int:submission_id>/assess")
@faculty_required
def trigger_assessment(submission_id: int):
    sub = Submission.query.get_or_404(submission_id)
    assessment = run_assessment_pipeline(sub, actor_name=g.current_user.full_name)
    return jsonify({
        "submission": sub.to_dict(include_text=True),
        "assessment": assessment.to_dict(),
    }), 200


@submission_bp.delete("/<int:submission_id>")
@faculty_required
def delete_submission(submission_id: int):
    sub = Submission.query.get_or_404(submission_id)
    try:
        p = Path(sub.stored_path)
        if p.exists() and current_app.config["UPLOAD_FOLDER"] in p.resolve().parents:
            p.unlink()
    except OSError:
        pass
    db.session.delete(sub)
    db.session.commit()
    return jsonify({"message": "Submission deleted."}), 200
