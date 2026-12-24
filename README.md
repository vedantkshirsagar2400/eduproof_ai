# EduProof AI — Explainable Assessment & Academic Integrity Review

EduProof AI is a full-stack academic assessment platform for universities, colleges, and educators. It connects student knowledge across **examinations, assignments, laboratory reports, projects, source code, and adaptive oral micro-vivas** — presenting explainable criterion marks and transparent evidence indicators for faculty review.

> **Academic Ethics Principle:** AI evaluations and conceptual consistency alerts are *diagnostic indicators for faculty review*, never automatic accusations of misconduct. When external OCR/LLM credentials are omitted, EduProof AI runs transparently in **Demo Mode** using local scikit-learn TF-IDF semantic similarity and structured rubric reasoning.

---

## Core Modules

1. **Editorial Landing Page**: Deep navy (`#101A24`) & warm ivory (`#F5F2E9`) SaaS design featuring an interactive animated Hero Knowledge Graph, Problem & Solution breakdown, Core Innovations, 6-stage workflow, Dashboard Preview, Ethics Charter, and functional Contact form.
2. **Role-Based Authentication**: Sign up, login, logout (token revocation), forgot/reset password flow, and strict Faculty vs. Student workspace isolation.
3. **Faculty Dashboard**: KPI analytics, Recharts momentum & course charts, searchable student roster with profile drawers, course & rubric builder, and non-accusatory review indicator queue.
4. **Submission Upload & OCR Pipeline**: Drag-and-drop uploads for PDFs, handwritten JPG/PNG answer sheets, DOCX, TXT/MD, and source code with progress bars, previews, and editable transcripts.
5. **AI Assessment Analysis**: Split-view OCR transcript with inline exact-offset evidence highlights, criterion-wise partial marks, confidence bars, faculty override editing, audit trail history, and release-to-student controls.
6. **Cross-Submission Knowledge Graph**: Interactive `@xyflow/react` canvas linking students, exams, assignments, labs, projects, source code, concepts, references, and viva nodes with filter controls and slide-in evidence inspector.
7. **Adaptive AI Micro-Viva**: Grounded one-question-at-a-time oral/text dialogue (with Web Speech API voice input), instant oral–written alignment scoring, adaptive follow-ups, and summary reports.
8. **Academic Evidence Passport**: Styled university dossier preview with one-click real downloadable **PDF reports** generated via ReportLab, plus student-visibility toggle.
9. **Student Portal**: Privacy-scoped view of released results, criterion feedback, faculty comments, learning gaps, concept mastery, and permitted Evidence Passports (internal faculty indicators are never exposed).

---

## Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS v4, Framer Motion, React Router, Lucide React, Recharts, React Flow (`@xyflow/react`).
- **Backend**: Python 3.11+, Flask 3, SQLAlchemy 2, ReportLab (PDF generation), Pillow (image preprocessing), `python-docx`, `scikit-learn` (local TF-IDF semantic similarity), `itsdangerous` signed tokens, `scrypt` password hashing.
- **Database**: SQLite automatically for zero-setup local development; full **PostgreSQL + pgvector** migration DDL provided in `backend/migrations/001_initial_postgres_pgvector.sql`.
- **Replaceable AI Layer**: Clean provider interface in `backend/app/services/ai_providers.py` ready to wire OpenAI (`OPENAI_API_KEY`) or Hugging Face TrOCR (`HUGGINGFACE_API_TOKEN`).

---

## Quick Start (Local Development)

### 1. Backend Setup

```bash
cd backend
pip install -r requirements.txt
copy .env.example .env   # optional; defaults to SQLite + Demo Mode
python run.py
```

The API boots at `http://127.0.0.1:5000` and automatically creates the database and seeds realistic demo accounts, courses, rubrics, sample documents (rendered PNG answer sheets, PDFs, lab reports, Python code), knowledge graph edges, viva sessions, and Evidence Passports.

### 2. Frontend Setup

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser. Vite proxies `/api` requests to `http://127.0.0.1:5000`.

### 3. Production Frontend Build

```bash
cd frontend
npm run build
```

---

## Seeded Demo Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| **Faculty** | `dr.elena.vance@meridian.edu` | `EduProof2026!` |
| **Faculty** | `prof.david.okafor@meridian.edu` | `EduProof2026!` |
| **Student** | `aarav.mehta@meridian.edu` | `Student2026!` |
| **Student** | `maya.lin@meridian.edu` | `Student2026!` |

> You can also use the one-click **Fill Faculty Demo** and **Fill Student Demo** buttons on the `/login` page.

---

## Documentation

- [REST API Reference](docs/API.md)
- [Deployment & PostgreSQL + pgvector Guide](docs/DEPLOYMENT.md)
- [PostgreSQL Migration Schema](backend/migrations/001_initial_postgres_pgvector.sql)
- [Environment Example](backend/.env.example)

---

## Security & Architecture Notes

- Passwords are hashed using Werkzeug `scrypt`.
- Sessions use signed expiring Bearer tokens with server-side revocation on logout.
- Uploaded files are validated by extension, renamed to random UUIDs, and checked against path traversal.
- Student endpoints strip internal inconsistency flags, audit notes, and unreleased assessments.
- Never commit `.env` files, real API keys, or production credentials.
