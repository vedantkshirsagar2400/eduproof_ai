from flask import Blueprint, g, jsonify

from ..auth import auth_required
from ..models import ConceptNode, PassportReport, Submission

student_bp = Blueprint("student", __name__, url_prefix="/api/student")


@student_bp.get("/portal")
@auth_required
def student_portal_overview():
    """Privacy-scoped student view — never exposes faculty-only integrity indicators or audit notes."""
    user = g.current_user
    subs = Submission.query.filter_by(student_id=user.id).order_by(Submission.submitted_at.desc()).all()

    released_results = []
    learning_gaps = []
    score_trend = []
    for s in subs:
        a = s.assessment
        if a and a.release_to_student:
            pct = round((a.total_score / a.max_score * 100) if a.max_score else 0, 1)
            released_results.append({
                "submission_id": s.id,
                "title": s.title,
                "category": s.category,
                "course_code": s.course.code if s.course else "",
                "course_name": s.course.name if s.course else "",
                "submitted_at": s.to_dict()["submitted_at"],
                "total_score": round(a.total_score, 2),
                "max_score": round(a.max_score, 2),
                "percentage": pct,
                "summary_feedback": a.summary_feedback,
                "faculty_comment": a.faculty_comment,
                "criterion_scores": [c.to_dict() for c in a.criterion_scores],
                "questions": a.questions_json or [],
            })
            score_trend.append({
                "assessment": s.title[:16],
                "score": pct,
                "course": s.course.code if s.course else "",
            })
            for gap in (a.learning_gaps_json or []):
                learning_gaps.append({
                    **gap,
                    "course_code": s.course.code if s.course else "",
                    "submission_title": s.title,
                })

    passports = (
        PassportReport.query.filter_by(student_id=user.id, visible_to_student=True)
        .order_by(PassportReport.generated_at.desc())
        .all()
    )

    concept_nodes = ConceptNode.query.filter(
        ConceptNode.student_id == user.id,
        ConceptNode.node_type == "concept",
    ).all()
    mastery = [
        {"concept": n.label, "mastery": round((n.mastery_level or 0) * 100, 1), "description": n.description}
        for n in concept_nodes
    ]

    avg = round(sum(r["percentage"] for r in released_results) / len(released_results), 1) if released_results else 0.0

    return jsonify({
        "student": user.to_dict(),
        "summary": {
            "total_submissions": len(subs),
            "released_assessments": len(released_results),
            "average_score": avg,
            "learning_gaps_count": len(learning_gaps),
            "available_passports": len(passports),
        },
        "results": released_results,
        "pending_submissions": [
            {
                "id": s.id,
                "title": s.title,
                "course_code": s.course.code if s.course else "",
                "category": s.category,
                "submitted_at": s.to_dict()["submitted_at"],
                "status": "In Faculty Review",
            }
            for s in subs
            if not (s.assessment and s.assessment.release_to_student)
        ],
        "learning_gaps": learning_gaps,
        "mastery": mastery,
        "score_trend": list(reversed(score_trend)),
        "passports": [p.to_dict(student_safe=True) for p in passports],
    }), 200
