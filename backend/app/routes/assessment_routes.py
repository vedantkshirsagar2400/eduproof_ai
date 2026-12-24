from flask import Blueprint, g, jsonify, request

from ..auth import auth_required, faculty_required
from ..models import Assessment, AuditLog, CriterionScore, Submission, db

assessment_bp = Blueprint("assessments", __name__, url_prefix="/api/assessments")


@assessment_bp.get("/by-submission/<int:submission_id>")
@auth_required
def get_by_submission(submission_id: int):
    sub = Submission.query.get_or_404(submission_id)
    if g.current_user.role == "student":
        if sub.student_id != g.current_user.id:
            return jsonify({"error": "Access denied."}), 403
        if not sub.assessment or not sub.assessment.release_to_student:
            return jsonify({"error": "This assessment has not been released to students yet."}), 404
        return jsonify({
            "submission": sub.to_dict(include_text=True),
            "assessment": sub.assessment.to_dict(student_safe=True),
            "rubric": sub.rubric.to_dict() if sub.rubric else None,
        }), 200

    return jsonify({
        "submission": sub.to_dict(include_text=True),
        "assessment": sub.assessment.to_dict(student_safe=False) if sub.assessment else None,
        "rubric": sub.rubric.to_dict() if sub.rubric else None,
    }), 200


@assessment_bp.get("")
@faculty_required
def list_assessments():
    items = Assessment.query.order_by(Assessment.updated_at.desc()).all()
    out = []
    for a in items:
        sub = a.submission
        d = a.to_dict(student_safe=False)
        if sub:
            d["submission_title"] = sub.title
            d["student_name"] = sub.student.full_name
            d["student_id"] = sub.student_id
            d["course_code"] = sub.course.code
            d["category"] = sub.category
        out.append(d)
    return jsonify({"assessments": out}), 200


@assessment_bp.put("/<int:assessment_id>")
@faculty_required
def update_assessment(assessment_id: int):
    assessment = Assessment.query.get_or_404(assessment_id)
    data = request.get_json(silent=True) or {}
    changes = []

    if "criterion_scores" in data and isinstance(data["criterion_scores"], list):
        total = 0.0
        for item in data["criterion_scores"]:
            cs = CriterionScore.query.filter_by(id=item.get("id"), assessment_id=assessment.id).first()
            if not cs:
                continue
            new_score = float(item.get("final_score", cs.final_score))
            new_score = max(0.0, min(cs.max_marks, new_score))
            if abs(new_score - cs.final_score) > 0.001:
                changes.append(f"{cs.criterion_name}: {cs.final_score:.1f} → {new_score:.1f}")
                cs.final_score = new_score
                cs.overridden_by_faculty = True
            if "feedback" in item:
                cs.feedback = str(item["feedback"]).strip()
            total += cs.final_score
        assessment.total_score = round(total, 2)

    if "faculty_comment" in data:
        assessment.faculty_comment = str(data["faculty_comment"]).strip()
        changes.append("Updated faculty comment")

    if "review_status" in data:
        status = str(data["review_status"]).strip()
        if status in {"ai_draft", "faculty_reviewed", "approved", "released"}:
            assessment.review_status = status
            changes.append(f"Status → {status}")
            if status in {"approved", "released"} and assessment.submission:
                assessment.submission.status = "reviewed"
            if status == "released":
                assessment.release_to_student = True

    if "release_to_student" in data:
        assessment.release_to_student = bool(data["release_to_student"])
        changes.append(
            "Released feedback to student" if assessment.release_to_student else "Hid feedback from student"
        )

    if changes:
        db.session.add(
            AuditLog(
                assessment_id=assessment.id,
                actor_id=g.current_user.id,
                actor_name=g.current_user.full_name,
                action="Faculty Review Update",
                detail="; ".join(changes),
            )
        )

    db.session.commit()
    return jsonify({
        "assessment": assessment.to_dict(student_safe=False),
        "submission": assessment.submission.to_dict(include_text=True) if assessment.submission else None,
        "message": "Assessment review saved.",
    }), 200
