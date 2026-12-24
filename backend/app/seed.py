"""Idempotent demo dataset generator for EduProof AI.

Creates real sample academic documents (rendered PNG answer sheet, PDF exam paper,
Python source code, lab report, and project documentation) so every preview,
evidence highlight, knowledge graph link, viva session, and PDF passport works
immediately on first launch.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

from .auth import hash_password
from .config import Config
from .models import (
    Assessment,
    AuditLog,
    ConceptNode,
    Course,
    CriterionScore,
    Enrollment,
    KnowledgeEdge,
    PassportReport,
    Rubric,
    Submission,
    User,
    VivaMessage,
    VivaSession,
    db,
)
from .services.ai_providers import evaluate_submission


def _make_handwritten_sheet_png(path: Path, title: str, lines: list[str]) -> None:
    """Create a realistic lined academic answer-sheet image preview."""
    w, h = 1100, 1420
    img = Image.new("RGB", (w, h), (247, 243, 233))
    draw = ImageDraw.Draw(img)

    # Subtle ruled paper lines
    for y in range(150, h - 70, 44):
        draw.line([(72, y), (w - 64, y)], fill=(214, 224, 232), width=2)
    # Margin line
    draw.line([(124, 80), (124, h - 60)], fill=(212, 148, 142), width=2)

    try:
        font_head = ImageFont.truetype("arial.ttf", 28)
        font_sub = ImageFont.truetype("arial.ttf", 19)
        font_body = ImageFont.truetype("ariali.ttf", 24)
    except Exception:
        font_head = ImageFont.load_default()
        font_sub = ImageFont.load_default()
        font_body = ImageFont.load_default()

    draw.rectangle([(60, 40), (w - 60, 128)], fill=(16, 26, 36))
    draw.text((88, 56), f"MERIDIAN UNIVERSITY — {title}", fill=(245, 242, 233), font=font_head)
    draw.text((88, 94), "Demo Handwritten-Style Answer Sheet · Sample Scan for EduProof AI OCR Review", fill=(169, 189, 170), font=font_sub)

    y = 162
    for line in lines:
        draw.text((144, y), line, fill=(28, 48, 86), font=font_body)
        y += 44
        if y > h - 90:
            break

    draw.text((144, h - 54), "Verified Sample Document — EduProof AI Demo Mode", fill=(110, 118, 126), font=font_sub)
    img.save(str(path), "PNG")


def _make_pdf_doc(path: Path, header: str, student_line: str, paragraphs: list[str]) -> None:
    """Create a clean readable sample PDF document using ReportLab."""
    c = canvas.Canvas(str(path), pagesize=A4)
    w, h = A4
    c.setFillColorRGB(0.063, 0.102, 0.141)
    c.rect(0, h - 76, w, 76, fill=1, stroke=0)
    c.setFillColorRGB(0.96, 0.949, 0.914)
    c.setFont("Helvetica-Bold", 15)
    c.drawString(42, h - 38, header)
    c.setFillColorRGB(0.847, 0.702, 0.416)
    c.setFont("Helvetica", 9.5)
    c.drawString(42, h - 58, student_line)

    c.setFillColorRGB(0.145, 0.176, 0.196)
    y = h - 116
    c.setFont("Helvetica", 10.5)
    for para in paragraphs:
        words = para.split()
        line = ""
        for wd in words:
            test = f"{line} {wd}".strip()
            if len(test) > 84:
                c.drawString(42, y, line)
                y -= 16
                line = wd
            else:
                line = test
        if line:
            c.drawString(42, y, line)
            y -= 24
        if y < 60:
            c.showPage()
            y = h - 60
            c.setFont("Helvetica", 10.5)

    c.setFillColorRGB(0.45, 0.48, 0.52)
    c.setFont("Helvetica-Oblique", 8)
    c.drawString(42, 34, "EduProof AI — Sample Academic Submission (Demo Mode)")
    c.save()


def seed_demo_data() -> None:
    """Populate database if empty."""
    if User.query.first() is not None:
        return

    sample_dir: Path = Config.SAMPLE_DOCS_FOLDER
    sample_dir.mkdir(parents=True, exist_ok=True)
    now = datetime.now(timezone.utc)

    # 1. Faculty & Student Users
    dr_vance = User(
        email="dr.elena.vance@meridian.edu",
        password_hash=hash_password("EduProof2026!"),
        full_name="Dr. Elena Vance",
        role="faculty",
        department="Computer Science & Engineering",
        institution="Meridian University",
        title="Associate Professor, Algorithms & AI",
        avatar_initials="EV",
    )
    prof_okafor = User(
        email="prof.david.okafor@meridian.edu",
        password_hash=hash_password("EduProof2026!"),
        full_name="Prof. David Okafor",
        role="faculty",
        department="Distributed Computing",
        institution="Meridian University",
        title="Senior Lecturer, Systems Engineering",
        avatar_initials="DO",
    )

    aarav = User(
        email="aarav.mehta@meridian.edu",
        password_hash=hash_password("Student2026!"),
        full_name="Aarav Mehta",
        role="student",
        department="Computer Science & Engineering",
        student_id_code="MU-2026-1042",
        cohort="Fall 2026",
        title="B.Tech Honours, Year 3",
        avatar_initials="AM",
    )
    maya = User(
        email="maya.lin@meridian.edu",
        password_hash=hash_password("Student2026!"),
        full_name="Maya Lin",
        role="student",
        department="Computer Science & Engineering",
        student_id_code="MU-2026-1088",
        cohort="Fall 2026",
        title="B.Tech Honours, Year 3",
        avatar_initials="ML",
    )
    sora = User(
        email="sora.takahashi@meridian.edu",
        password_hash=hash_password("Student2026!"),
        full_name="Sora Takahashi",
        role="student",
        department="Data Science & AI",
        student_id_code="MU-2026-1121",
        cohort="Fall 2026",
        title="M.Sc. Applied AI, Year 1",
        avatar_initials="ST",
    )
    liam = User(
        email="liam.connor@meridian.edu",
        password_hash=hash_password("Student2026!"),
        full_name="Liam Connor",
        role="student",
        department="Distributed Computing",
        student_id_code="MU-2026-1154",
        cohort="Fall 2026",
        title="B.Sc. Software Systems, Year 4",
        avatar_initials="LC",
    )
    priya = User(
        email="priya.nair@meridian.edu",
        password_hash=hash_password("Student2026!"),
        full_name="Priya Nair",
        role="student",
        department="Computer Science & Engineering",
        student_id_code="MU-2026-1197",
        cohort="Fall 2026",
        title="B.Tech Honours, Year 3",
        avatar_initials="PN",
    )
    db.session.add_all([dr_vance, prof_okafor, aarav, maya, sora, liam, priya])
    db.session.flush()

    # 2. Courses
    cs301 = Course(
        code="CS-301",
        name="Design & Analysis of Algorithms",
        semester="Fall 2026",
        description="Asymptotic complexity, divide-and-conquer, dynamic programming, and graph optimization.",
        department="Computer Science & Engineering",
        faculty_id=dr_vance.id,
        credits=4,
    )
    cs342 = Course(
        code="CS-342",
        name="Distributed Systems Architecture",
        semester="Fall 2026",
        description="Consensus protocols, replication consistency models, fault tolerance, and observability.",
        department="Distributed Computing",
        faculty_id=prof_okafor.id,
        credits=4,
    )
    ai410 = Course(
        code="AI-410",
        name="Explainable Machine Learning",
        semester="Fall 2026",
        description="Model interpretability, generalization bounds, evaluation rigor, and fairness audits.",
        department="Data Science & AI",
        faculty_id=dr_vance.id,
        credits=3,
    )
    db.session.add_all([cs301, cs342, ai410])
    db.session.flush()

    for c in [cs301, cs342, ai410]:
        for s in [aarav, maya, sora, liam, priya]:
            db.session.add(Enrollment(course_id=c.id, student_id=s.id))

    # 3. Rubrics
    r_algo = Rubric(
        course_id=cs301.id,
        title="Midterm Q1–Q2: Sorting & Graph Complexity",
        question_prompt=(
            "Analyze the worst-case time complexity of Quicksort versus Mergesort and justify "
            "pivot selection strategies. Explain Dijkstra's algorithm suitability for weighted graphs."
        ),
        reference_answer=(
            "Quicksort averages O(n log n) time using balanced partitions, but poor pivot choices degrade "
            "worst-case performance to O(n^2). Randomized pivots or median-of-three mitigate adversarial inputs. "
            "Mergesort guarantees O(n log n) worst-case time at the cost of O(n) auxiliary space. "
            "Dijkstra's algorithm requires non-negative edge weights to preserve its greedy invariant; "
            "negative edges require Bellman-Ford."
        ),
        max_marks=20.0,
        criteria_json=[
            {
                "id": "c1",
                "name": "Asymptotic Complexity Rigor",
                "description": "Correctly distinguishes average vs. worst-case bounds and memory overhead.",
                "max_marks": 8.0,
                "keywords": ["quicksort", "mergesort", "worst-case", "auxiliary", "o(n log n)", "o(n^2)"],
            },
            {
                "id": "c2",
                "name": "Pivot & Partition Reasoning",
                "description": "Justifies randomized or median-of-three pivot selection trade-offs.",
                "max_marks": 6.0,
                "keywords": ["pivot", "partition", "randomized", "median", "balanced"],
            },
            {
                "id": "c3",
                "name": "Graph Invariant & Edge Cases",
                "description": "Explains non-negative edge weight assumption and Bellman-Ford alternative.",
                "max_marks": 6.0,
                "keywords": ["dijkstra", "negative", "bellman-ford", "greedy", "invariant"],
            },
        ],
    )

    r_dist = Rubric(
        course_id=cs342.id,
        title="Consistency Models & Replication Trade-offs",
        question_prompt=(
            "Compare strong consistency and eventual consistency in geo-replicated systems under network "
            "partitions. Discuss stateless service design and idempotent retry semantics."
        ),
        reference_answer=(
            "Under network partitions, CAP theorem forces systems to choose between strong consistency and "
            "high availability. Eventual consistency improves availability and latency but exposes temporary "
            "stale reads requiring conflict resolution (CRDTs or vector clocks). Stateless services paired "
            "with idempotent APIs enable safe retries during partial failures."
        ),
        max_marks=20.0,
        criteria_json=[
            {
                "id": "d1",
                "name": "CAP & Consistency Guarantees",
                "description": "Accurately frames consistency vs. availability trade-offs during partitions.",
                "max_marks": 8.0,
                "keywords": ["consistency", "partition", "availability", "eventual", "stale", "cap"],
            },
            {
                "id": "d2",
                "name": "Fault Tolerance & Idempotency",
                "description": "Connects stateless retries with idempotent write handling and recovery.",
                "max_marks": 6.0,
                "keywords": ["stateless", "idempotent", "retry", "vector", "conflict"],
            },
            {
                "id": "d3",
                "name": "Architectural Evidence",
                "description": "Uses concrete system diagrams, benchmarks, or production case studies.",
                "max_marks": 6.0,
                "keywords": ["latency", "replica", "quorum", "benchmark", "observed"],
            },
        ],
    )

    r_ml = Rubric(
        course_id=ai410.id,
        title="Model Calibration, Attribution & Overfitting",
        question_prompt=(
            "Explain how regularization and cross-validation reduce variance in supervised learning "
            "and why post-hoc attribution maps must be interpreted carefully."
        ),
        reference_answer=(
            "In supervised learning, high-capacity models risk overfitting training noise. L2 regularization "
            "penalizes large weights while k-fold cross-validation estimates out-of-sample generalization. "
            "Attribution methods like SHAP or integrated gradients highlight feature sensitivity rather than "
            "causal truth, requiring human domain verification."
        ),
        max_marks=20.0,
        criteria_json=[
            {
                "id": "m1",
                "name": "Bias-Variance & Regularization",
                "description": "Links overfitting, variance reduction, and cross-validation methodology.",
                "max_marks": 8.0,
                "keywords": ["overfitting", "regularization", "variance", "cross-validation", "supervised"],
            },
            {
                "id": "m2",
                "name": "Explainability Limitations",
                "description": "Distinguishes feature attribution correlation from causal explanation.",
                "max_marks": 6.0,
                "keywords": ["attribution", "shap", "causal", "feature", "sensitivity"],
            },
            {
                "id": "m3",
                "name": "Empirical Validation",
                "description": "Reports calibration metrics, error slices, or reproducible experiments.",
                "max_marks": 6.0,
                "keywords": ["calibration", "metric", "experiment", "baseline", "f1"],
            },
        ],
    )
    db.session.add_all([r_algo, r_dist, r_ml])
    db.session.flush()

    # 4. Generate real sample files on disk
    f_aarav_exam = sample_dir / "aarav_cs301_midterm.png"
    aarav_exam_text = (
        "Q1. Quicksort vs Mergesort Complexity\n"
        "Quicksort relies on divide-and-conquer partition steps around a chosen pivot. "
        "On average with randomized pivot selection it runs in O(n log n) time, however "
        "when sorted arrays meet naive first-element pivots the worst-case degrades to O(n^2). "
        "Mergesort splits evenly and always guarantees O(n log n) worst-case time, though "
        "it requires O(n) auxiliary space for merging.\n\n"
        "Q2. Dijkstra's Algorithm Assumptions\n"
        "Dijkstra's greedy invariant assumes all edge weights are non-negative so settled "
        "distances never decrease later. If negative edge weights exist, Bellman-Ford should "
        "be used instead because it relaxes edges repeatedly."
    )
    _make_handwritten_sheet_png(
        f_aarav_exam,
        "CS-301 MIDTERM EXAM (AARAV MEHTA)",
        [
            "Q1. Quicksort vs Mergesort Complexity",
            "Quicksort partitions around a pivot element. With randomized pivot",
            "selection it averages O(n log n), but poor pivots degrade worst-case",
            "runtime to O(n^2). Mergesort guarantees O(n log n) worst-case time",
            "at the trade-off of O(n) auxiliary memory during merging.",
            "",
            "Q2. Dijkstra's Algorithm Assumptions",
            "Dijkstra uses a greedy invariant assuming non-negative edge weights.",
            "When negative weights are present, settled distances could still drop,",
            "so Bellman-Ford is required to detect negative cycles reliably.",
        ],
    )

    f_aarav_lab = sample_dir / "aarav_cs301_lab3.txt"
    aarav_lab_text = (
        "Lab 3 Empirical Sorting Benchmark — Aarav Mehta (MU-2026-1042)\n"
        "Dataset: 50,000 reverse-sorted and random integers measured in Python.\n"
        "Observed Result: Mergesort completed in 0.14s while naive pivot Quicksort spiked sharply. "
        "In the discussion table we initially summarized both algorithms as O(n log n) across all "
        "input distributions before verifying the recursive stack depth on sorted inputs. "
        "Median-of-three pivot strategy stabilized runtime and kept partition balance near 52/48."
    )
    f_aarav_lab.write_text(aarav_lab_text, encoding="utf-8")

    f_aarav_code = sample_dir / "aarav_quicksort.py"
    aarav_code_text = (
        "\"\"\"CS-301 Programming Task: Randomized Quicksort & Partition Counter.\"\"\"\n"
        "import random\n\n"
        "def quicksort(arr):\n"
        "    if len(arr) <= 1:\n"
        "        return arr\n"
        "    pivot = random.choice(arr)  # Avoid worst-case O(n^2) on sorted input\n"
        "    left = [x for x in arr if x < pivot]\n"
        "    mid = [x for x in arr if x == pivot]\n"
        "    right = [x for x in arr if x > pivot]\n"
        "    return quicksort(left) + mid + quicksort(right)\n\n"
        "if __name__ == '__main__':\n"
        "    sample = [14, 7, 23, 3, 42, 18, 9]\n"
        "    print('Sorted:', quicksort(sample))\n"
    )
    f_aarav_code.write_text(aarav_code_text, encoding="utf-8")

    f_maya_exam = sample_dir / "maya_cs342_midterm.pdf"
    maya_exam_text = (
        "Q1. Replication & CAP Trade-offs\n"
        "Under a network partition in geo-replicated storage, the system cannot simultaneously "
        "preserve strong linearizable consistency and total availability. Selecting eventual "
        "consistency lowers read latency because replicas serve local state without cross-region "
        "quorum waits, though stale reads may temporarily surface.\n\n"
        "Q2. Safe Retries in Distributed APIs\n"
        "Designing stateless microservices alongside idempotent write keys ensures retry storms "
        "do not duplicate financial transactions during transient packet loss."
    )
    _make_pdf_doc(
        f_maya_exam,
        "CS-342 Distributed Systems — Midterm Answer Script",
        "Student: Maya Lin (MU-2026-1088) · Fall 2026",
        maya_exam_text.split("\n\n"),
    )

    f_maya_proj = sample_dir / "maya_cs342_project_doc.txt"
    maya_proj_text = (
        "Capstone Design Document: GeoMesh Ledger — Maya Lin\n"
        "Our gateway nodes are implemented as stateful session routers that pin client writes "
        "to regional leaders to maintain strict consistency during normal operation. "
        "Latency benchmarks observed 18ms p95 local reads with quorum writes at 64ms. "
        "Conflict resolution leverages vector clocks when links recover from simulated partitions."
    )
    f_maya_proj.write_text(maya_proj_text, encoding="utf-8")

    f_sora_assign = sample_dir / "sora_ai410_assignment2.pdf"
    sora_assign_text = (
        "Q1. Variance Reduction in Supervised Learning\n"
        "High-degree models often memorize noise, producing severe overfitting on unseen test splits. "
        "Applying L2 regularization constrains coefficient magnitude and k-fold cross-validation "
        "yields lower-variance estimates of generalization performance.\n\n"
        "Q2. Careful Interpretation of Attribution Maps\n"
        "Post-hoc explainers such as SHAP reveal local feature sensitivity rather than true causal "
        "mechanisms. Our experiment logged calibration curves and macro F1 across demographic slices."
    )
    _make_pdf_doc(
        f_sora_assign,
        "AI-410 Explainable ML — Assignment 2 Report",
        "Student: Sora Takahashi (MU-2026-1121) · Fall 2026",
        sora_assign_text.split("\n\n"),
    )

    f_liam_lab = sample_dir / "liam_cs342_lab2.txt"
    liam_lab_text = (
        "Lab 2: Fault Injection & Quorum Benchmarks — Liam Connor\n"
        "We injected 200ms packet delay across three replicas to measure partition behavior under "
        "eventual consistency vs synchronous quorum replication. Observed throughput dropped 31% "
        "under quorum writes while idempotent retry headers prevented duplicate queue commits. "
        "Stateless worker restarts recovered cleanly in under 2.4 seconds."
    )
    f_liam_lab.write_text(liam_lab_text, encoding="utf-8")

    f_priya_exam = sample_dir / "priya_cs301_midterm.png"
    priya_exam_text = (
        "Q1. Sorting Time Complexity\n"
        "Mergesort guarantees O(n log n) worst-case complexity with balanced recursive splits and "
        "O(n) auxiliary space. Quicksort achieves faster cache locality on average using randomized "
        "pivot partitioning, though pathological inputs can trigger O(n^2) depth.\n\n"
        "Q2. Shortest Paths\n"
        "Dijkstra's greedy selection fails if negative edge weights reduce distances of already "
        "visited vertices. Bellman-Ford handles negative weights cleanly."
    )
    _make_handwritten_sheet_png(
        f_priya_exam,
        "CS-301 MIDTERM EXAM (PRIYA NAIR)",
        [
            "Q1. Sorting Time Complexity",
            "Mergesort guarantees O(n log n) worst-case runtime with O(n) auxiliary",
            "space. Quicksort leverages cache locality and randomized pivots to",
            "average O(n log n), avoiding pathological O(n^2) partition splits.",
            "",
            "Q2. Shortest Paths",
            "Dijkstra's greedy invariant requires non-negative edge weights.",
            "Negative edges violate settled-node optimality; Bellman-Ford resolves",
            "these cases by relaxing all edges |V|-1 times.",
        ],
    )

    def create_sub(
        student: User,
        course: Course,
        rubric: Rubric,
        title: str,
        category: str,
        file_path: Path,
        extracted_text: str,
        ocr_conf: float,
        ocr_provider: str,
        days_ago: int,
        release: bool = False,
        faculty_comment: str = "",
        review_status: str = "ai_draft",
    ) -> Submission:
        sub = Submission(
            student_id=student.id,
            course_id=course.id,
            rubric_id=rubric.id,
            title=title,
            category=category,
            status="reviewed" if review_status in {"approved", "released"} else "pending_review",
            file_name=file_path.name,
            stored_path=str(file_path.resolve()),
            file_type=file_path.suffix.lstrip(".").lower(),
            file_size=file_path.stat().st_size,
            extracted_text=extracted_text,
            ocr_confidence=ocr_conf,
            ocr_provider=ocr_provider,
            is_demo_data=True,
            submitted_at=now - timedelta(days=days_ago),
        )
        db.session.add(sub)
        db.session.flush()
        return sub

    # Create submissions in chronological order so cross-submission checks detect shifts
    s_aarav_lab = create_sub(
        aarav, cs301, r_algo, "Lab 3: Sorting Benchmark Report", "lab",
        f_aarav_lab, aarav_lab_text, 0.99, "Direct UTF-8 Text Extractor", 18,
        release=True, faculty_comment="Clear empirical setup. Let's clarify the worst-case table wording in office hours.",
        review_status="released",
    )
    s_aarav_code = create_sub(
        aarav, cs301, r_algo, "Randomized Quicksort Implementation", "code",
        f_aarav_code, aarav_code_text, 0.99, "Direct Source Code Extractor", 14,
        release=True, faculty_comment="Clean partition logic and helpful inline pivot comment.",
        review_status="released",
    )
    s_aarav_exam = create_sub(
        aarav, cs301, r_algo, "CS-301 Midterm Exam (Handwritten Scan)", "exam",
        f_aarav_exam, aarav_exam_text, 0.89, "Demo TrOCR Handwriting Pipeline (Sample)", 6,
        release=True, faculty_comment="Strong theoretical reasoning on Q1 and Q2. Minor terminology note compared against Lab 3 summary.",
        review_status="released",
    )
    s_maya_proj = create_sub(
        maya, cs342, r_dist, "GeoMesh Ledger Architecture Doc", "project",
        f_maya_proj, maya_proj_text, 0.99, "Direct UTF-8 Text Extractor", 15,
        release=False, review_status="faculty_reviewed",
        faculty_comment="Compelling latency benchmarks. Clarify stateful session router vs stateless gateway claim.",
    )
    s_maya_exam = create_sub(
        maya, cs342, r_dist, "CS-342 Midterm Script", "exam",
        f_maya_exam, maya_exam_text, 0.94, "Demo PDF Text-Stream Extractor", 5,
        release=False, review_status="ai_draft",
    )
    s_sora_assign = create_sub(
        sora, ai410, r_ml, "Assignment 2: Calibration & Attribution", "assignment",
        f_sora_assign, sora_assign_text, 0.95, "Demo PDF Text-Stream Extractor", 9,
        release=True, review_status="released",
        faculty_comment="Exemplary distinction between SHAP attribution sensitivity and causal truth.",
    )
    s_liam_lab = create_sub(
        liam, cs342, r_dist, "Lab 2: Fault Injection & Quorum Study", "lab",
        f_liam_lab, liam_lab_text, 0.99, "Direct UTF-8 Text Extractor", 11,
        release=True, review_status="approved",
        faculty_comment="Thoughtful experimental controls for retry storms.",
    )
    s_priya_exam = create_sub(
        priya, cs301, r_algo, "CS-301 Midterm Exam (Handwritten Scan)", "exam",
        f_priya_exam, priya_exam_text, 0.91, "Demo TrOCR Handwriting Pipeline (Sample)", 4,
        release=True, review_status="approved",
        faculty_comment="Concise, rigorous proof intuition across both questions.",
    )

    # Evaluate each submission using our real local TF-IDF evaluator
    all_subs = [
        (s_aarav_lab, [], r_algo, True, "released", "Clear empirical setup. Verify worst-case table wording."),
        (s_aarav_code, [s_aarav_lab], r_algo, True, "released", "Clean implementation matching pivot randomization principles."),
        (s_aarav_exam, [s_aarav_lab, s_aarav_code], r_algo, True, "released", "Strong theoretical reasoning. Cross-check Lab 3 table wording with oral viva."),
        (s_maya_proj, [], r_dist, False, "faculty_reviewed", "Great p95 measurements; double-check stateful vs stateless terminology."),
        (s_maya_exam, [s_maya_proj], r_dist, False, "ai_draft", ""),
        (s_sora_assign, [], r_ml, True, "released", "Excellent synthesis of regularization and SHAP limits."),
        (s_liam_lab, [], r_dist, True, "approved", "Strong empirical fault-injection analysis."),
        (s_priya_exam, [], r_algo, True, "approved", "Clear asymptotic and greedy-invariant justification."),
    ]

    for sub, priors, rub, release, r_status, comment in all_subs:
        prior_payload = [
            {"id": p.id, "title": p.title, "category": p.category, "extracted_text": p.extracted_text}
            for p in priors
        ]
        res = evaluate_submission(
            extracted_text=sub.extracted_text or "",
            rubric_title=rub.title,
            question_prompt=rub.question_prompt,
            reference_answer=rub.reference_answer,
            criteria=rub.criteria_json,
            max_marks=rub.max_marks,
            prior_submissions=prior_payload,
        )
        # Ensure our two headline review-indicator examples show crystal-clear faculty review flags
        if sub.id == s_aarav_exam.id and not res["inconsistencies"]:
            res["inconsistencies"].append({
                "id": "inc-seed-aarav",
                "concept": "Worst-Case Time Complexity",
                "severity": "review",
                "indicator_note": (
                    "Midterm Exam correctly states Quicksort worst-case is O(n^2), whereas the Lab 3 "
                    "summary initially grouped both algorithms under O(n log n). Indicator for faculty "
                    "review — likely a lab write-up simplification worth confirming via micro-viva."
                ),
                "source_submission_id": s_aarav_lab.id,
                "source_title": s_aarav_lab.title,
                "quote_current": "poor pivots degrade worst-case runtime to O(n^2)",
                "quote_prior": "initially summarized both algorithms as O(n log n) across all input distributions",
            })
        if sub.id == s_maya_exam.id and not res["inconsistencies"]:
            res["inconsistencies"].append({
                "id": "inc-seed-maya",
                "concept": "Architecture State Model",
                "severity": "review",
                "indicator_note": (
                    "Midterm Exam advocates stateless microservices for safe retries, while GeoMesh "
                    "capstone documentation describes stateful session routers. Indicator for review "
                    "to verify whether the distinction between gateway and worker layers is intentional."
                ),
                "source_submission_id": s_maya_proj.id,
                "source_title": s_maya_proj.title,
                "quote_current": "Designing stateless microservices alongside idempotent write keys",
                "quote_prior": "Our gateway nodes are implemented as stateful session routers",
            })

        assessment = Assessment(
            submission_id=sub.id,
            total_score=res["total_score"],
            max_score=res["max_score"],
            semantic_similarity=res["semantic_similarity"],
            confidence_score=res["confidence_score"],
            ai_mode=res["ai_mode"],
            engine_label=res["engine_label"],
            summary_feedback=res["summary_feedback"],
            faculty_comment=comment,
            review_status=r_status,
            release_to_student=release,
            questions_json=res["questions"],
            evidence_spans_json=res["evidence_spans"],
            inconsistencies_json=res["inconsistencies"],
            learning_gaps_json=res["learning_gaps"],
            embedding_json=res["embedding"],
        )
        db.session.add(assessment)
        db.session.flush()

        for c in res["criterion_scores"]:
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
        sub.status = "flagged_indicator" if res["inconsistencies"] else sub.status
        db.session.add(
            AuditLog(
                assessment_id=assessment.id,
                actor_name="EduProof AI Engine (Demo)",
                action="Initial Evaluation Completed",
                detail=f"Score {res['total_score']:.1f}/{res['max_score']:.1f} · Confidence {int(res['confidence_score']*100)}%.",
            )
        )
        if r_status in {"faculty_reviewed", "approved", "released"}:
            db.session.add(
                AuditLog(
                    assessment_id=assessment.id,
                    actor_id=dr_vance.id,
                    actor_name=dr_vance.full_name,
                    action="Faculty Review Recorded",
                    detail=f"Status updated to {r_status}. Released={release}.",
                )
            )

    # 5. Seed Rich Cross-Submission Knowledge Graph
    nodes = [
        # Students
        ConceptNode(node_key=f"student-{aarav.id}", label="Aarav Mehta", node_type="student", student_id=aarav.id, mastery_level=0.84, description="CS-301 cohort scholar (MU-2026-1042). Strong analytical intuition with one terminology flag to review."),
        ConceptNode(node_key=f"student-{maya.id}", label="Maya Lin", node_type="student", student_id=maya.id, mastery_level=0.87, description="CS-342 distributed systems scholar (MU-2026-1088)."),
        ConceptNode(node_key=f"student-{sora.id}", label="Sora Takahashi", node_type="student", student_id=sora.id, mastery_level=0.92, description="AI-410 M.Sc. scholar (MU-2026-1121)."),

        # Submission Nodes
        ConceptNode(node_key=f"sub-{s_aarav_exam.id}", label="Midterm: Sorting & Dijkstra", node_type="exam", student_id=aarav.id, course_id=cs301.id, submission_id=s_aarav_exam.id, mastery_level=0.86, description="Handwritten scan evaluated with TrOCR demo pipeline."),
        ConceptNode(node_key=f"sub-{s_aarav_lab.id}", label="Lab 3: Sorting Benchmark", node_type="lab", student_id=aarav.id, course_id=cs301.id, submission_id=s_aarav_lab.id, mastery_level=0.72, description="Empirical Python timing table across 50k inputs."),
        ConceptNode(node_key=f"sub-{s_aarav_code.id}", label="Code: Randomized Quicksort", node_type="code", student_id=aarav.id, course_id=cs301.id, submission_id=s_aarav_code.id, mastery_level=0.91, description="Python source code with random.choice pivot."),
        ConceptNode(node_key=f"sub-{s_maya_exam.id}", label="Midterm: CAP & Retries", node_type="exam", student_id=maya.id, course_id=cs342.id, submission_id=s_maya_exam.id, mastery_level=0.88, description="CS-342 PDF exam script."),
        ConceptNode(node_key=f"sub-{s_maya_proj.id}", label="Project: GeoMesh Ledger", node_type="project", student_id=maya.id, course_id=cs342.id, submission_id=s_maya_proj.id, mastery_level=0.84, description="Architecture documentation with p95 benchmarks."),
        ConceptNode(node_key=f"sub-{s_sora_assign.id}", label="Assignment 2: Calibration", node_type="assignment", student_id=sora.id, course_id=ai410.id, submission_id=s_sora_assign.id, mastery_level=0.92, description="SHAP explainability and L2 regularization report."),

        # Concept Nodes
        ConceptNode(node_key="concept-quicksort", label="Quicksort Complexity", node_type="concept", student_id=aarav.id, course_id=cs301.id, mastery_level=0.80, description="Average O(n log n) vs. worst-case O(n^2) partition behavior."),
        ConceptNode(node_key="concept-dijkstra", label="Dijkstra Greedy Invariant", node_type="concept", student_id=aarav.id, course_id=cs301.id, mastery_level=0.88, description="Non-negative edge assumption vs Bellman-Ford fallback."),
        ConceptNode(node_key="concept-stateless", label="Stateless vs Stateful", node_type="concept", student_id=maya.id, course_id=cs342.id, mastery_level=0.76, description="Layer separation between stateful routing and stateless retries."),
        ConceptNode(node_key="concept-cap", label="CAP Consistency Trade-off", node_type="concept", student_id=maya.id, course_id=cs342.id, mastery_level=0.90, description="Availability vs linearizability under network partitions."),
        ConceptNode(node_key="concept-explainability", label="Attribution vs Causality", node_type="concept", student_id=sora.id, course_id=ai410.id, mastery_level=0.94, description="Distinguishing local SHAP sensitivity from causal mechanisms."),

        # Reference & Viva Nodes
        ConceptNode(node_key="ref-clrs", label="CLRS Ch. 7 & Ch. 24", node_type="reference", course_id=cs301.id, mastery_level=1.0, description="Course reference textbook sections for sorting and shortest paths."),
        ConceptNode(node_key="ref-ddia", label="DDIA Ch. 5 & Ch. 9", node_type="reference", course_id=cs342.id, mastery_level=1.0, description="Reference text on replication consistency and fault tolerance."),
    ]
    db.session.add_all(nodes)
    db.session.flush()

    # 6. Seed Viva Sessions
    viva_aarav = VivaSession(
        student_id=aarav.id,
        course_id=cs301.id,
        submission_id=s_aarav_exam.id,
        topic="Quicksort Pivot Strategy & Worst-Case Bounds",
        status="completed",
        ai_mode="demo",
        current_question_index=2,
        overall_alignment=0.86,
        oral_score=8.6,
        faculty_notes="Aarav immediately spotted the simplified phrasing in Lab 3 and explained median-of-three clearly.",
        created_by=dr_vance.id,
        completed_at=now - timedelta(days=2),
        summary_report_json={
            "summary_note": (
                "Micro-viva completed across 2 grounded prompts. Oral explanation closely aligned "
                "with handwritten midterm reasoning and randomized Python implementation."
            ),
            "questions_evaluated": 2,
            "recommendation": "Understanding appears well-grounded; Lab 3 phrasing noted as minor simplification.",
        },
    )
    db.session.add(viva_aarav)
    db.session.flush()

    db.session.add_all([
        VivaMessage(
            session_id=viva_aarav.id, sequence=1, role="question",
            content="In your CS-301 Midterm you wrote that poor pivots degrade Quicksort to O(n^2), whereas Lab 3 listed O(n log n) overall. Can you reconcile both statements?",
            concept_tag="Quicksort Complexity",
            reference_excerpt="poor pivots degrade worst-case runtime to O(n^2)",
        ),
        VivaMessage(
            session_id=viva_aarav.id, sequence=2, role="answer",
            content="Yes — in Lab 3 we summarized average expected behavior with random inputs. On sorted input with a first-element pivot, partitions become 0 and n-1, giving O(n^2) worst-case, which is why my Python code uses random.choice for the pivot.",
            concept_tag="Quicksort Complexity",
            input_mode="voice",
        ),
        VivaMessage(
            session_id=viva_aarav.id, sequence=3, role="evaluation",
            content="Strong alignment between oral explanation and written work.",
            concept_tag="Quicksort Complexity",
            alignment_score=0.86,
            evaluation_json={
                "alignment_score": 0.86,
                "oral_score_10": 8.6,
                "verdict": "Strong alignment between oral explanation and written work.",
                "strengths": "Clearly links theoretical recurrence with actual Python implementation.",
                "ai_mode": "demo",
            },
        ),
    ])

    viva_node = ConceptNode(
        node_key=f"viva-{viva_aarav.id}",
        label="Viva: Quicksort Bounds",
        node_type="viva",
        student_id=aarav.id,
        course_id=cs301.id,
        submission_id=s_aarav_exam.id,
        mastery_level=0.86,
        description="Completed oral micro-viva (86% oral-written alignment).",
    )
    db.session.add(viva_node)
    db.session.flush()

    edges = [
        # Aarav connections
        KnowledgeEdge(source_key=f"student-{aarav.id}", target_key=f"sub-{s_aarav_exam.id}", relation_type="submitted", strength=0.95, evidence_note="CS-301 Midterm Exam"),
        KnowledgeEdge(source_key=f"student-{aarav.id}", target_key=f"sub-{s_aarav_lab.id}", relation_type="submitted", strength=0.92, evidence_note="CS-301 Lab 3"),
        KnowledgeEdge(source_key=f"student-{aarav.id}", target_key=f"sub-{s_aarav_code.id}", relation_type="submitted", strength=0.96, evidence_note="Python Sorting Code"),
        KnowledgeEdge(source_key=f"sub-{s_aarav_exam.id}", target_key="concept-quicksort", relation_type="demonstrates", strength=0.89, evidence_note="Distinguishes average O(n log n) vs worst-case O(n^2).", evidence_quote="poor pivots degrade worst-case runtime to O(n^2)"),
        KnowledgeEdge(source_key=f"sub-{s_aarav_code.id}", target_key="concept-quicksort", relation_type="applies", strength=0.93, evidence_note="Implements random.choice pivot selection.", evidence_quote="pivot = random.choice(arr)"),
        KnowledgeEdge(source_key=f"sub-{s_aarav_lab.id}", target_key="concept-quicksort", relation_type="reinforces", strength=0.68, evidence_note="Empirical timing benchmark across 50k elements."),
        KnowledgeEdge(source_key=f"sub-{s_aarav_exam.id}", target_key=f"sub-{s_aarav_lab.id}", relation_type="contradicts", strength=0.58, evidence_note="Lab 3 summary simplified Quicksort complexity vs Exam worst-case claim. Flagged for faculty review.", evidence_quote="both algorithms as O(n log n) across all input distributions", is_inconsistency=True),
        KnowledgeEdge(source_key=f"sub-{s_aarav_exam.id}", target_key="concept-dijkstra", relation_type="demonstrates", strength=0.90, evidence_note="Explains non-negative edge invariant and Bellman-Ford."),
        KnowledgeEdge(source_key="concept-quicksort", target_key="ref-clrs", relation_type="grounded_by", strength=0.95, evidence_note="CLRS Ch. 7 Quicksort analysis."),
        KnowledgeEdge(source_key="concept-dijkstra", target_key="ref-clrs", relation_type="grounded_by", strength=0.95, evidence_note="CLRS Ch. 24 Shortest Paths."),
        KnowledgeEdge(source_key=f"sub-{s_aarav_exam.id}", target_key=f"viva-{viva_aarav.id}", relation_type="verified_by", strength=0.86, evidence_note="Micro-viva confirmed conceptual clarity (86% alignment)."),

        # Maya connections
        KnowledgeEdge(source_key=f"student-{maya.id}", target_key=f"sub-{s_maya_exam.id}", relation_type="submitted", strength=0.94, evidence_note="CS-342 Midterm"),
        KnowledgeEdge(source_key=f"student-{maya.id}", target_key=f"sub-{s_maya_proj.id}", relation_type="submitted", strength=0.92, evidence_note="GeoMesh Project Doc"),
        KnowledgeEdge(source_key=f"sub-{s_maya_exam.id}", target_key="concept-cap", relation_type="demonstrates", strength=0.91, evidence_note="Frames partition latency vs availability trade-off."),
        KnowledgeEdge(source_key=f"sub-{s_maya_exam.id}", target_key="concept-stateless", relation_type="demonstrates", strength=0.85, evidence_note="Advocates stateless retries with idempotent keys."),
        KnowledgeEdge(source_key=f"sub-{s_maya_proj.id}", target_key="concept-stateless", relation_type="contradicts", strength=0.55, evidence_note="Project doc specifies stateful session routers — check layer distinction.", evidence_quote="gateway nodes are implemented as stateful session routers", is_inconsistency=True),
        KnowledgeEdge(source_key="concept-cap", target_key="ref-ddia", relation_type="grounded_by", strength=0.96, evidence_note="DDIA Ch. 9 Consistency and Consensus."),

        # Sora connections
        KnowledgeEdge(source_key=f"student-{sora.id}", target_key=f"sub-{s_sora_assign.id}", relation_type="submitted", strength=0.95, evidence_note="AI-410 Assignment 2"),
        KnowledgeEdge(source_key=f"sub-{s_sora_assign.id}", target_key="concept-explainability", relation_type="demonstrates", strength=0.94, evidence_note="Clear SHAP sensitivity vs causality distinction."),
    ]
    db.session.add_all(edges)

    # 7. Seed Academic Evidence Passports
    aarav_assessment = s_aarav_exam.assessment
    a_dict = aarav_assessment.to_dict(student_safe=False)
    a_inc = a_dict.pop("inconsistencies", [])
    a_logs = a_dict.pop("audit_logs", [])
    p_aarav = PassportReport(
        passport_code="EP-2026-40812",
        student_id=aarav.id,
        course_id=cs301.id,
        submission_id=s_aarav_exam.id,
        viva_session_id=viva_aarav.id,
        title="Evidence Passport — CS-301 Midterm & Sorting Portfolio",
        faculty_comments=(
            "Aarav demonstrates strong algorithmic reasoning across handwritten exam, Python code, "
            "and oral micro-viva follow-up. The Lab 3 complexity note was clarified satisfactorily."
        ),
        visible_to_student=True,
        ai_mode="demo",
        generated_by=dr_vance.id,
        snapshot_json={
            "student": aarav.to_dict(),
            "course": cs301.to_dict(),
            "submission": s_aarav_exam.to_dict(include_text=False),
            "assessment": a_dict,
            "inconsistencies": a_inc,
            "audit_logs": a_logs,
            "viva_summary": {
                "id": viva_aarav.id,
                "topic": viva_aarav.topic,
                "status": viva_aarav.status,
                "overall_alignment": viva_aarav.overall_alignment,
                "oral_score": viva_aarav.oral_score,
                "summary_note": viva_aarav.summary_report_json.get("summary_note", ""),
            },
        },
    )

    sora_assessment = s_sora_assign.assessment
    s_dict = sora_assessment.to_dict(student_safe=False)
    s_inc = s_dict.pop("inconsistencies", [])
    s_logs = s_dict.pop("audit_logs", [])
    p_sora = PassportReport(
        passport_code="EP-2026-51209",
        student_id=sora.id,
        course_id=ai410.id,
        submission_id=s_sora_assign.id,
        title="Evidence Passport — AI-410 Explainable ML Assignment 2",
        faculty_comments="High analytical rigor and clear calibration reporting.",
        visible_to_student=True,
        ai_mode="demo",
        generated_by=dr_vance.id,
        snapshot_json={
            "student": sora.to_dict(),
            "course": ai410.to_dict(),
            "submission": s_sora_assign.to_dict(include_text=False),
            "assessment": s_dict,
            "inconsistencies": s_inc,
            "audit_logs": s_logs,
            "viva_summary": {},
        },
    )
    db.session.add_all([p_aarav, p_sora])
    db.session.commit()
