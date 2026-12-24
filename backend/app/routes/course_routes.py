from flask import Blueprint, g, jsonify, request

from ..auth import auth_required, faculty_required
from ..models import Course, Rubric, db

course_bp = Blueprint("courses", __name__, url_prefix="/api/courses")


@course_bp.get("")
@auth_required
def list_courses():
    courses = Course.query.order_by(Course.code.asc()).all()
    return jsonify({"courses": [c.to_dict() for c in courses]}), 200


@course_bp.post("")
@faculty_required
def create_course():
    data = request.get_json(silent=True) or {}
    code = (data.get("code") or "").strip().upper()
    name = (data.get("name") or "").strip()
    if not code or not name:
        return jsonify({"error": "Course code and name are required."}), 400
    if Course.query.filter_by(code=code).first():
        return jsonify({"error": f"Course code '{code}' already exists."}), 409

    course = Course(
        code=code,
        name=name,
        semester=(data.get("semester") or "Fall 2026").strip(),
        description=(data.get("description") or "").strip(),
        department=(data.get("department") or g.current_user.department).strip(),
        credits=int(data.get("credits") or 4),
        faculty_id=g.current_user.id,
    )
    db.session.add(course)
    db.session.commit()
    return jsonify({"course": course.to_dict()}), 201


@course_bp.delete("/<int:course_id>")
@faculty_required
def delete_course(course_id: int):
    course = Course.query.get_or_404(course_id)
    db.session.delete(course)
    db.session.commit()
    return jsonify({"message": "Course deleted."}), 200


@course_bp.get("/rubrics")
@auth_required
def list_all_rubrics():
    course_id = request.args.get("course_id", type=int)
    q = Rubric.query
    if course_id:
        q = q.filter_by(course_id=course_id)
    rubrics = q.order_by(Rubric.created_at.desc()).all()
    return jsonify({"rubrics": [r.to_dict() for r in rubrics]}), 200


@course_bp.get("/<int:course_id>/rubrics")
@auth_required
def list_course_rubrics(course_id: int):
    Course.query.get_or_404(course_id)
    rubrics = Rubric.query.filter_by(course_id=course_id).order_by(Rubric.created_at.desc()).all()
    return jsonify({"rubrics": [r.to_dict() for r in rubrics]}), 200


@course_bp.post("/<int:course_id>/rubrics")
@faculty_required
def create_rubric(course_id: int):
    course = Course.query.get_or_404(course_id)
    data = request.get_json(silent=True) or {}
    title = (data.get("title") or "").strip()
    question_prompt = (data.get("question_prompt") or "").strip()
    reference_answer = (data.get("reference_answer") or "").strip()
    criteria = data.get("criteria") or []

    if not title or not question_prompt or not reference_answer:
        return jsonify({"error": "Title, question prompt, and reference answer are required."}), 400

    max_marks = float(data.get("max_marks") or sum(float(c.get("max_marks", 0)) for c in criteria) or 20.0)
    rubric = Rubric(
        course_id=course.id,
        title=title,
        question_prompt=question_prompt,
        reference_answer=reference_answer,
        max_marks=max_marks,
        criteria_json=criteria,
    )
    db.session.add(rubric)
    db.session.commit()
    return jsonify({"rubric": rubric.to_dict()}), 201


@course_bp.delete("/rubrics/<int:rubric_id>")
@faculty_required
def delete_rubric(rubric_id: int):
    rubric = Rubric.query.get_or_404(rubric_id)
    db.session.delete(rubric)
    db.session.commit()
    return jsonify({"message": "Rubric deleted."}), 200
