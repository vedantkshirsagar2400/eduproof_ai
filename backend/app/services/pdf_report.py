"""Publication-grade PDF generator for the Academic Evidence Passport using ReportLab."""

from __future__ import annotations

import io
from datetime import datetime, timezone
from typing import Any, Dict

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    HRFlowable,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

# EduProof brand palette
NAVY = colors.HexColor("#101A24")
GREEN_MID = colors.HexColor("#173C35")
IVORY = colors.HexColor("#F5F2E9")
SAGE = colors.HexColor("#A9BDAA")
GOLD = colors.HexColor("#D8B36A")
SOFT_BLUE = colors.HexColor("#8EB8D8")
CHARCOAL = colors.HexColor("#252D32")
MUTED = colors.HexColor("#5B6872")
BORDER = colors.HexColor("#D8D3C6")


def _safe(val: Any) -> str:
    s = str(val if val is not None else "—")
    return (
        s.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )


def build_passport_pdf(passport: Dict[str, Any]) -> io.BytesIO:
    """Render an Academic Evidence Passport JSON snapshot to downloadable PDF bytes."""
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=16 * mm,
        rightMargin=16 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
        title=f"Academic Evidence Passport — {passport.get('passport_code', 'EP')}",
        author="EduProof AI",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "EPTitle",
        parent=styles["Heading1"],
        fontName="Helvetica-Bold",
        fontSize=19,
        textColor=IVORY,
        leading=23,
    )
    subtitle_style = ParagraphStyle(
        "EPSub",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9,
        textColor=SAGE,
        leading=12,
    )
    h2_style = ParagraphStyle(
        "EPH2",
        parent=styles["Heading2"],
        fontName="Helvetica-Bold",
        fontSize=11,
        textColor=NAVY,
        spaceBefore=12,
        spaceAfter=5,
    )
    body_style = ParagraphStyle(
        "EPBody",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8.8,
        textColor=CHARCOAL,
        leading=12.5,
    )
    small_style = ParagraphStyle(
        "EPSmall",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=7.5,
        textColor=MUTED,
        leading=10.5,
    )
    mono_style = ParagraphStyle(
        "EPMono",
        parent=styles["Normal"],
        fontName="Courier",
        fontSize=7.8,
        textColor=NAVY,
        leading=10.5,
    )

    snapshot = passport.get("snapshot", {}) or {}
    student = snapshot.get("student", {}) or {}
    course = snapshot.get("course", {}) or {}
    assessment = snapshot.get("assessment", {}) or {}
    criteria = assessment.get("criterion_scores", []) or []
    questions = assessment.get("questions", []) or []
    evidence = assessment.get("evidence_spans", []) or []
    inconsistencies = snapshot.get("inconsistencies", []) or []
    viva = snapshot.get("viva_summary", {}) or {}
    audit_logs = snapshot.get("audit_logs", []) or []

    story = []

    # Header Banner
    banner_data = [
        [
            Paragraph("<b>EDUPROOF AI</b> · ACADEMIC EVIDENCE PASSPORT", subtitle_style),
            Paragraph(
                f"<b>ID:</b> {_safe(passport.get('passport_code', 'EP-000'))}",
                ParagraphStyle("RightCode", parent=subtitle_style, alignment=2, textColor=GOLD),
            ),
        ],
        [
            Paragraph(_safe(passport.get("title", "Explainable Assessment Report")), title_style),
            Paragraph(
                f"Mode: {_safe(str(passport.get('ai_mode', 'demo')).upper())}<br/>"
                f"Issued: {_safe(str(passport.get('generated_at', datetime.now(timezone.utc).isoformat()))[:10])}",
                ParagraphStyle("RightMeta", parent=subtitle_style, alignment=2),
            ),
        ],
    ]
    banner = Table(banner_data, colWidths=[122 * mm, 56 * mm])
    banner.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), NAVY),
            ("TOPPADDING", (0, 0), (-1, 0), 10),
            ("BOTTOMPADDING", (0, 1), (-1, 1), 12),
            ("LEFTPADDING", (0, 0), (-1, -1), 12),
            ("RIGHTPADDING", (0, 0), (-1, -1), 12),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("LINEBELOW", (0, -1), (-1, -1), 2.5, GOLD),
        ])
    )
    story.append(banner)
    story.append(Spacer(1, 10))

    # Student & Course Summary Grid
    info_data = [
        [
            Paragraph("<b>Student Name</b>", small_style),
            Paragraph("<b>Student ID</b>", small_style),
            Paragraph("<b>Course</b>", small_style),
            Paragraph("<b>Recommended Score</b>", small_style),
            Paragraph("<b>AI Confidence</b>", small_style),
        ],
        [
            Paragraph(_safe(student.get("full_name") or passport.get("student_name")), body_style),
            Paragraph(_safe(student.get("student_id_code") or passport.get("student_code") or "—"), mono_style),
            Paragraph(_safe(f"{course.get('code', '')} {course.get('name', '')}".strip() or passport.get("course_code")), body_style),
            Paragraph(
                f"<b>{assessment.get('total_score', 0):.1f} / {assessment.get('max_score', 20):.1f}</b> "
                f"({assessment.get('percentage', 0):.1f}%)",
                body_style,
            ),
            Paragraph(f"{int(round((assessment.get('confidence_score', 0) or 0) * 100))}%", mono_style),
        ],
    ]
    info_table = Table(info_data, colWidths=[38 * mm, 26 * mm, 52 * mm, 38 * mm, 24 * mm])
    info_table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), IVORY),
            ("BOX", (0, 0), (-1, -1), 0.6, BORDER),
            ("INNERGRID", (0, 0), (-1, -1), 0.4, BORDER),
            ("TOPPADDING", (0, 0), (-1, -1), 6),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ("LEFTPADDING", (0, 0), (-1, -1), 6),
            ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ])
    )
    story.append(info_table)

    # Notice box (non-accusatory principle)
    story.append(Spacer(1, 7))
    notice = Table(
        [[Paragraph(
            "<b>Explainable Review Notice:</b> AI evaluations and conceptual consistency flags are "
            "diagnostic indicators intended to support fair faculty judgment — they do not constitute "
            "automatic determinations of academic misconduct.",
            small_style,
        )]],
        colWidths=[178 * mm],
    )
    notice.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#EEF3EE")),
        ("LINEBEFORE", (0, 0), (0, -1), 3, GREEN_MID),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("LEFTPADDING", (0, 0), (-1, -1), 9),
    ]))
    story.append(notice)

    # Rubric-wise evaluation
    story.append(Paragraph("1. Rubric-Wise Evaluation Breakdown", h2_style))
    crit_rows = [[
        Paragraph("<b>Criterion</b>", small_style),
        Paragraph("<b>AI Draft</b>", small_style),
        Paragraph("<b>Final</b>", small_style),
        Paragraph("<b>Confidence</b>", small_style),
        Paragraph("<b>Explainable Feedback</b>", small_style),
    ]]
    for c in criteria:
        crit_rows.append([
            Paragraph(f"<b>{_safe(c.get('criterion_name'))}</b>", body_style),
            Paragraph(f"{c.get('ai_score', 0):.1f}/{c.get('max_marks', 0):.1f}", mono_style),
            Paragraph(f"<b>{c.get('final_score', 0):.1f}/{c.get('max_marks', 0):.1f}</b>", mono_style),
            Paragraph(f"{int(round((c.get('confidence', 0) or 0) * 100))}%", mono_style),
            Paragraph(_safe(c.get("feedback", "")), small_style),
        ])
    if len(crit_rows) == 1:
        crit_rows.append([Paragraph("No criterion breakdown recorded yet.", small_style), "", "", "", ""])

    crit_table = Table(crit_rows, colWidths=[38 * mm, 20 * mm, 20 * mm, 19 * mm, 81 * mm], repeatRows=1)
    crit_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#E8E3D6")),
        ("BOX", (0, 0), (-1, -1), 0.5, BORDER),
        ("INNERGRID", (0, 0), (-1, -1), 0.35, BORDER),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
    ]))
    story.append(crit_table)

    # Question-wise summary
    if questions:
        story.append(Paragraph("2. Question-Wise Assessment Summary", h2_style))
        q_rows = [[
            Paragraph("<b>Question</b>", small_style),
            Paragraph("<b>Score</b>", small_style),
            Paragraph("<b>Rationale</b>", small_style),
        ]]
        for q in questions[:6]:
            q_rows.append([
                Paragraph(_safe(q.get("question", "")), body_style),
                Paragraph(f"{q.get('score', 0):.1f}/{q.get('max_score', 0):.1f}", mono_style),
                Paragraph(_safe(q.get("rationale", "")), small_style),
            ])
        q_table = Table(q_rows, colWidths=[64 * mm, 22 * mm, 92 * mm], repeatRows=1)
        q_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#E8E3D6")),
            ("BOX", (0, 0), (-1, -1), 0.5, BORDER),
            ("INNERGRID", (0, 0), (-1, -1), 0.35, BORDER),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ]))
        story.append(q_table)

    # Supporting Answer Evidence
    if evidence:
        story.append(Paragraph("3. Supporting Answer Evidence Excerpts", h2_style))
        for ev in evidence[:5]:
            story.append(Paragraph(
                f"<b>[{_safe(ev.get('criterion'))} · {_safe(str(ev.get('alignment', 'note')).upper())}]</b> "
                f"“{_safe(ev.get('quote', ''))}” — <i>{_safe(ev.get('note', ''))}</i>",
                small_style,
            ))
            story.append(Spacer(1, 3))

    # Conceptual Inconsistencies (Faculty View)
    if inconsistencies:
        story.append(Paragraph("4. Cross-Submission Consistency Indicators (Faculty Review)", h2_style))
        for inc in inconsistencies:
            story.append(Paragraph(
                f"<b>• {_safe(inc.get('concept'))}</b> (ref: {_safe(inc.get('source_title', 'Prior Work'))}): "
                f"{_safe(inc.get('indicator_note', ''))}",
                small_style,
            ))
            story.append(Spacer(1, 3))

    # AI Micro-Viva Summary
    story.append(Paragraph("5. Adaptive AI Micro-Viva Summary", h2_style))
    if viva and viva.get("topic"):
        story.append(Paragraph(
            f"<b>Topic:</b> {_safe(viva.get('topic'))} &nbsp;|&nbsp; "
            f"<b>Status:</b> {_safe(viva.get('status'))} &nbsp;|&nbsp; "
            f"<b>Oral-Written Alignment:</b> {int(round((viva.get('overall_alignment', 0) or 0) * 100))}% &nbsp;|&nbsp; "
            f"<b>Oral Score:</b> {viva.get('oral_score', 0):.1f}/10",
            body_style,
        ))
        if viva.get("summary_note"):
            story.append(Spacer(1, 3))
            story.append(Paragraph(_safe(viva.get("summary_note")), small_style))
    else:
        story.append(Paragraph("No completed micro-viva session attached to this passport yet.", small_style))

    # Faculty Comments
    story.append(Paragraph("6. Faculty Comments & Final Remarks", h2_style))
    story.append(Paragraph(
        _safe(passport.get("faculty_comments") or assessment.get("faculty_comment") or "No additional faculty remarks recorded."),
        body_style,
    ))

    # Review Audit History
    if audit_logs:
        story.append(Paragraph("7. Assessment Review History", h2_style))
        a_rows = [[
            Paragraph("<b>Timestamp</b>", small_style),
            Paragraph("<b>Actor</b>", small_style),
            Paragraph("<b>Action</b>", small_style),
            Paragraph("<b>Detail</b>", small_style),
        ]]
        for log in audit_logs[:8]:
            a_rows.append([
                Paragraph(_safe(str(log.get("created_at", ""))[:19].replace("T", " ")), mono_style),
                Paragraph(_safe(log.get("actor_name", "System")), small_style),
                Paragraph(_safe(log.get("action", "")), small_style),
                Paragraph(_safe(log.get("detail", "")), small_style),
            ])
        a_table = Table(a_rows, colWidths=[33 * mm, 31 * mm, 36 * mm, 78 * mm], repeatRows=1)
        a_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#E8E3D6")),
            ("BOX", (0, 0), (-1, -1), 0.5, BORDER),
            ("INNERGRID", (0, 0), (-1, -1), 0.35, BORDER),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("TOPPADDING", (0, 0), (-1, -1), 4),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ]))
        story.append(a_table)

    # Footer Signature
    story.append(Spacer(1, 14))
    story.append(HRFlowable(width="100%", thickness=0.6, color=BORDER))
    story.append(Spacer(1, 4))
    story.append(Paragraph(
        f"Generated by <b>EduProof AI</b> · Explainable Assessment & Academic Integrity Review · "
        f"Passport {_safe(passport.get('passport_code', ''))} · "
        f"Engine: {_safe(assessment.get('engine_label', 'Demo Local Semantic Evaluator'))}",
        small_style,
    ))

    doc.build(story)
    buf.seek(0)
    return buf
