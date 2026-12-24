import secrets

from flask import Blueprint, g, jsonify, request, send_file

from ..auth import auth_required, faculty_required
from ..models import Course, PassportReport, Submission, User, VivaSession, db
from ..services.ai_providers import get_ai_status
from ..services.pdf_report import build_passport_pdf

passport_bp = Blueprint("passport", __name__, url_prefix="/api/passport")


@passport_bp.get("")
@auth_required
def list_passports():
    q = PassportReport.query
    if g.current_user.role == "student":
        q = q.filter_by(student_id=g.current_user.id, visible_to_student=True)
        items = q.order_by(PassportReport.generated_at.desc()).all()
        return jsonify({"passports": [p.to_dict(student_safe=True) for p in items]}), 200

    student_id = request.args.get("student_id", type=int)
    if student_id:
        q = q.filter_by(student_id=student_id)
    items = q.order_by(PassportReport.generated_at.desc()).all()
    return jsonify({"passports": [p.to_dict(student_safe=False) for p in items]}), 200


@passport_bp.get("/<int:passport_id>")
@auth_required
def get_passport(passport_id: int):
    p = PassportReport.query.get_or_404(passport_id)
    if g.current_user.role == "student":
        if p.student_id != g.current_user.id or not p.visible_to_student:
            return jsonify({"error": "Access denied."}), 403
        return jsonify({"passport": p.to_dict(student_safe=True)}), 200
    return jsonify({"passport": p.to_dict(student_safe=False)}), 200


@passport_bp.post("/generate")
@faculty_required
def generate_passport():
    data = request.get_json(silent=True) or {}
    submission_id = data.get("submission_id")
    student_id = data.get("student_id")
    viva_session_id = data.get("viva_session_id")
    faculty_comments = (data.get("faculty_comments") or "").strip()
    visible_to_student = bool(data.get("visible_to_student", False))

    sub = Submission.query.get(submission_id) if submission_id else None
    if sub:
        student = sub.student
        course = sub.course
    else:
        student = User.query.filter_by(id=student_id, role="student").first()
        course = None
    if not student:
        return jsonify({"error": "Please select a valid submission or student."}), 400

    viva = None
    if viva_session_id:
        viva = VivaSession.query.get(viva_session_id)
    if not viva and sub:
        viva = (
            VivaSession.query.filter_by(submission_id=sub.id)
            .order_by(VivaSession.created_at.desc())
            .first()
        )
    if not viva:
        viva = (
            VivaSession.query.filter_by(student_id=student.id)
            .order_by(VivaSession.created_at.desc())
            .first()
        )

    assessment_dict = sub.assessment.to_dict(student_safe=False) if (sub and sub.assessment) else {}
    inconsistencies = assessment_dict.pop("inconsistencies", []) if assessment_dict else []
    audit_logs = assessment_dict.pop("audit_logs", []) if assessment_dict else []

    code = f"EP-2026-{secrets.randbelow(90000) + 10000}"
    title = (data.get("title") or "").strip() or (
        f"Evidence Passport — {sub.title}" if sub else f"Academic Evidence Passport — {student.full_name}"
    )

    snapshot = {
        "student": student.to_dict(),
        "course": course.to_dict() if course else {},
        "submission": sub.to_dict(include_text=False) if sub else {},
        "assessment": assessment_dict,
        "inconsistencies": inconsistencies,
        "audit_logs": audit_logs,
        "viva_summary": (
            {
                "id": viva.id,
                "topic": viva.topic,
                "status": viva.status,
                "overall_alignment": viva.overall_alignment,
                "oral_score": viva.oral_score,
                "summary_note": (viva.summary_report_json or {}).get("summary_note", ""),
                "recommendation": (viva.summary_report_json or {}).get("recommendation", ""),
            }
            if viva
            else {}
        ),
    }

    report = PassportReport(
        passport_code=code,
        student_id=student.id,
        course_id=course.id if course else None,
        submission_id=sub.id if sub else None,
        viva_session_id=viva.id if viva else None,
        title=title,
        faculty_comments=faculty_comments or (assessment_dict.get("faculty_comment") if assessment_dict else ""),
        visible_to_student=visible_to_student,
        ai_mode=get_ai_status()["ai_mode"],
        snapshot_json=snapshot,
        generated_by=g.current_user.id,
    )
    db.session.add(report)
    db.session.commit()
    return jsonify({"passport": report.to_dict(student_safe=False), "message": "Evidence Passport generated."}), 201


@passport_bp.put("/<int:passport_id>")
@faculty_required
def update_passport(passport_id: int):
    report = PassportReport.query.get_or_404(passport_id)
    data = request.get_json(silent=True) or {}
    if "visible_to_student" in data:
        report.visible_to_student = bool(data["visible_to_student"])
    if "faculty_comments" in data:
        report.faculty_comments = str(data["faculty_comments"]).strip()
    db.session.commit()
    return jsonify({"passport": report.to_dict(student_safe=False)}), 200


@passport_bp.get("/<int:passport_id>/pdf")
@auth_required
def download_passport_pdf(passport_id: int):
    report = PassportReport.query.get_or_404(passport_id)
    student_safe = g.current_user.role == "student"
    if student_safe and (report.student_id != g.current_user.id or not report.visible_to_student):
        return jsonify({"error": "Access denied."}), 403

    payload = report.to_dict(student_safe=student_safe)
    pdf_buf = build_passport_pdf(payload)
    return send_file(
        pdf_buf,
        mimetype="application/pdf",
        as_attachment=True,
        download_name=f"EduProof_{report.passport_code}.pdf",
    )
