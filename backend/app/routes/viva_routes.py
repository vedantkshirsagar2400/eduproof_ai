from flask import Blueprint, g, jsonify, request

from ..auth import faculty_required
from ..models import ConceptNode, KnowledgeEdge, Submission, User, VivaMessage, VivaSession, db, utcnow
from ..services.ai_providers import evaluate_viva_response, generate_viva_questions, get_ai_status

viva_bp = Blueprint("viva", __name__, url_prefix="/api/viva")


@viva_bp.get("")
@faculty_required
def list_sessions():
    student_id = request.args.get("student_id", type=int)
    q = VivaSession.query
    if student_id:
        q = q.filter_by(student_id=student_id)
    sessions = q.order_by(VivaSession.created_at.desc()).all()
    return jsonify({"sessions": [s.to_dict(include_messages=False) for s in sessions]}), 200


@viva_bp.get("/<int:session_id>")
@faculty_required
def get_session(session_id: int):
    session = VivaSession.query.get_or_404(session_id)
    return jsonify({"session": session.to_dict(include_messages=True)}), 200


@viva_bp.post("/start")
@faculty_required
def start_session():
    data = request.get_json(silent=True) or {}
    student_id = data.get("student_id")
    submission_id = data.get("submission_id")
    topic = (data.get("topic") or "").strip()

    student = User.query.filter_by(id=student_id, role="student").first()
    if not student:
        return jsonify({"error": "Please select a valid student."}), 400

    sub = Submission.query.get(submission_id) if submission_id else None
    if sub and sub.student_id != student.id:
        sub = None
    if not topic:
        topic = sub.title if sub else "Core Course Concepts"

    extracted = sub.extracted_text if sub else ""
    inconsistencies = sub.assessment.inconsistencies_json if (sub and sub.assessment) else []
    questions = generate_viva_questions(topic, extracted, inconsistencies)

    session = VivaSession(
        student_id=student.id,
        course_id=sub.course_id if sub else None,
        submission_id=sub.id if sub else None,
        topic=topic,
        status="in_progress",
        ai_mode=get_ai_status()["ai_mode"],
        current_question_index=0,
        created_by=g.current_user.id,
        summary_report_json={"planned_questions": questions},
    )
    db.session.add(session)
    db.session.flush()

    first_q = questions[0]
    db.session.add(
        VivaMessage(
            session_id=session.id,
            sequence=1,
            role="question",
            content=first_q["question"],
            concept_tag=first_q["concept_tag"],
            reference_excerpt=first_q["reference_excerpt"],
        )
    )
    db.session.commit()
    return jsonify({"session": session.to_dict(include_messages=True)}), 201


@viva_bp.post("/<int:session_id>/answer")
@faculty_required
def submit_answer(session_id: int):
    session = VivaSession.query.get_or_404(session_id)
    if session.status == "completed":
        return jsonify({"error": "This micro-viva session has already been completed."}), 400

    data = request.get_json(silent=True) or {}
    response_text = (data.get("answer") or "").strip()
    input_mode = (data.get("input_mode") or "text").strip().lower()
    if input_mode not in {"text", "voice"}:
        input_mode = "text"
    if len(response_text) < 5:
        return jsonify({"error": "Please provide a substantive response before evaluating."}), 400

    last_q = (
        VivaMessage.query.filter_by(session_id=session.id, role="question")
        .order_by(VivaMessage.sequence.desc())
        .first()
    )
    next_seq = (session.messages[-1].sequence + 1) if session.messages else 1

    # Save student response
    db.session.add(
        VivaMessage(
            session_id=session.id,
            sequence=next_seq,
            role="answer",
            content=response_text,
            concept_tag=last_q.concept_tag if last_q else session.topic,
            input_mode=input_mode,
        )
    )

    written_text = session.submission.extracted_text if session.submission else ""
    eval_result = evaluate_viva_response(
        question_text=last_q.content if last_q else session.topic,
        student_response=response_text,
        reference_excerpt=last_q.reference_excerpt if last_q else "",
        written_text=written_text or "",
        concept_tag=last_q.concept_tag if last_q else session.topic,
    )

    db.session.add(
        VivaMessage(
            session_id=session.id,
            sequence=next_seq + 1,
            role="evaluation",
            content=eval_result["verdict"],
            concept_tag=last_q.concept_tag if last_q else session.topic,
            alignment_score=eval_result["alignment_score"],
            evaluation_json=eval_result,
        )
    )

    # Recompute rolling average
    db.session.flush()
    eval_msgs = VivaMessage.query.filter_by(session_id=session.id, role="evaluation").all()
    if eval_msgs:
        avg_align = sum((m.alignment_score or 0.0) for m in eval_msgs) / len(eval_msgs)
        session.overall_alignment = round(avg_align, 2)
        session.oral_score = round(avg_align * 10, 1)

    planned = (session.summary_report_json or {}).get("planned_questions", [])
    next_idx = session.current_question_index + 1

    if next_idx < len(planned):
        nq = planned[next_idx]
        # Blend adaptive follow-up cue with planned question for natural coaching flow
        q_text = f"{eval_result['follow_up_prompt']} — Next: {nq['question']}"
        db.session.add(
            VivaMessage(
                session_id=session.id,
                sequence=next_seq + 2,
                role="question",
                content=q_text,
                concept_tag=nq["concept_tag"],
                reference_excerpt=nq["reference_excerpt"],
            )
        )
        session.current_question_index = next_idx
    else:
        # Finalize automatically after the planned set completes
        session.status = "completed"
        session.completed_at = utcnow()
        session.summary_report_json = {
            **dict(session.summary_report_json or {}),
            "summary_note": (
                f"Micro-viva completed across {len(eval_msgs)} prompts on '{session.topic}'. "
                f"Average oral-written alignment: {int(round(session.overall_alignment * 100))}% "
                f"({session.oral_score:.1f}/10). Findings are indicators supporting faculty feedback."
            ),
            "questions_evaluated": len(eval_msgs),
            "recommendation": (
                "Understanding appears well-grounded."
                if session.overall_alignment >= 0.72
                else "Consider a brief 5-minute office-hours check-in to reinforce nuances."
            ),
        }
        # Add Viva node to Knowledge Graph
        viva_key = f"viva-{session.id}"
        if not ConceptNode.query.filter_by(node_key=viva_key).first():
            db.session.add(
                ConceptNode(
                    node_key=viva_key,
                    label=f"Viva: {session.topic[:32]}",
                    node_type="viva",
                    student_id=session.student_id,
                    course_id=session.course_id,
                    submission_id=session.submission_id,
                    mastery_level=session.overall_alignment,
                    description=f"Oral micro-viva alignment: {int(round(session.overall_alignment * 100))}%.",
                )
            )
            db.session.flush()
            if session.submission_id:
                sub_key = f"sub-{session.submission_id}"
                if ConceptNode.query.filter_by(node_key=sub_key).first():
                    db.session.add(
                        KnowledgeEdge(
                            source_key=sub_key,
                            target_key=viva_key,
                            relation_type="verified_by",
                            strength=session.overall_alignment,
                            evidence_note=f"Oral-written alignment {int(round(session.overall_alignment * 100))}%.",
                        )
                    )

    db.session.commit()
    return jsonify({"session": session.to_dict(include_messages=True), "evaluation": eval_result}), 200


@viva_bp.post("/<int:session_id>/complete")
@faculty_required
def complete_session(session_id: int):
    session = VivaSession.query.get_or_404(session_id)
    data = request.get_json(silent=True) or {}
    if "faculty_notes" in data:
        session.faculty_notes = str(data["faculty_notes"]).strip()
    session.status = "completed"
    session.completed_at = session.completed_at or utcnow()
    eval_msgs = VivaMessage.query.filter_by(session_id=session.id, role="evaluation").all()
    summary = dict(session.summary_report_json or {})
    summary["summary_note"] = summary.get("summary_note") or (
        f"Faculty concluded micro-viva with {len(eval_msgs)} evaluated prompts "
        f"(alignment {int(round((session.overall_alignment or 0) * 100))}%)."
    )
    summary["recommendation"] = summary.get("recommendation") or "Reviewed by faculty."
    session.summary_report_json = summary
    db.session.commit()
    return jsonify({"session": session.to_dict(include_messages=True)}), 200
