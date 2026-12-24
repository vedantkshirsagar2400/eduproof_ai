-- EduProof AI — Initial PostgreSQL + pgvector Schema Migration
-- Compatible with PostgreSQL 15+ and pgvector 0.6+
-- Local development defaults to SQLite via SQLAlchemy ORM; use this DDL for production PostgreSQL.

CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS users (
    id              SERIAL PRIMARY KEY,
    email           VARCHAR(255) UNIQUE NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    full_name       VARCHAR(160) NOT NULL,
    role            VARCHAR(20) NOT NULL DEFAULT 'student' CHECK (role IN ('faculty', 'student')),
    department      VARCHAR(120) DEFAULT 'Computer Science & Engineering',
    institution     VARCHAR(160) DEFAULT 'Meridian University',
    title           VARCHAR(120) DEFAULT '',
    student_id_code VARCHAR(40) UNIQUE,
    cohort          VARCHAR(60) DEFAULT 'Fall 2026',
    avatar_initials VARCHAR(6) DEFAULT 'EP',
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS courses (
    id          SERIAL PRIMARY KEY,
    code        VARCHAR(32) UNIQUE NOT NULL,
    name        VARCHAR(180) NOT NULL,
    semester    VARCHAR(60) DEFAULT 'Fall 2026',
    description TEXT DEFAULT '',
    department  VARCHAR(120) DEFAULT 'Computer Science & Engineering',
    faculty_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    credits     INTEGER DEFAULT 4,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS enrollments (
    id          SERIAL PRIMARY KEY,
    course_id   INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    student_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    enrolled_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (course_id, student_id)
);

CREATE TABLE IF NOT EXISTS rubrics (
    id               SERIAL PRIMARY KEY,
    course_id        INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title            VARCHAR(200) NOT NULL,
    question_prompt  TEXT NOT NULL,
    reference_answer TEXT NOT NULL,
    max_marks        DOUBLE PRECISION DEFAULT 20.0,
    criteria_json    JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS submissions (
    id              SERIAL PRIMARY KEY,
    student_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id       INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    rubric_id       INTEGER REFERENCES rubrics(id) ON DELETE SET NULL,
    title           VARCHAR(220) NOT NULL,
    category        VARCHAR(40) NOT NULL CHECK (category IN ('exam', 'assignment', 'lab', 'project', 'code')),
    status          VARCHAR(40) NOT NULL DEFAULT 'uploaded',
    file_name       VARCHAR(255) NOT NULL,
    stored_path     VARCHAR(500) NOT NULL,
    file_type       VARCHAR(32) DEFAULT 'txt',
    file_size       INTEGER DEFAULT 0,
    extracted_text  TEXT DEFAULT '',
    ocr_confidence  DOUBLE PRECISION DEFAULT 0.0,
    ocr_provider    VARCHAR(80) DEFAULT 'demo-ocr-pipeline',
    is_demo_data    BOOLEAN DEFAULT FALSE,
    embedding       vector(384),
    submitted_at    TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_submissions_embedding
    ON submissions USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

CREATE TABLE IF NOT EXISTS assessments (
    id                  SERIAL PRIMARY KEY,
    submission_id       INTEGER UNIQUE NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
    total_score         DOUBLE PRECISION DEFAULT 0.0,
    max_score           DOUBLE PRECISION DEFAULT 20.0,
    semantic_similarity DOUBLE PRECISION DEFAULT 0.0,
    confidence_score    DOUBLE PRECISION DEFAULT 0.0,
    ai_mode             VARCHAR(40) DEFAULT 'demo',
    engine_label        VARCHAR(120) DEFAULT 'Demo Local Semantic Evaluator',
    summary_feedback    TEXT DEFAULT '',
    faculty_comment     TEXT DEFAULT '',
    review_status       VARCHAR(40) DEFAULT 'ai_draft',
    release_to_student  BOOLEAN DEFAULT FALSE,
    questions_json      JSONB DEFAULT '[]'::jsonb,
    evidence_spans_json JSONB DEFAULT '[]'::jsonb,
    inconsistencies_json JSONB DEFAULT '[]'::jsonb,
    learning_gaps_json  JSONB DEFAULT '[]'::jsonb,
    embedding           vector(384),
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS criterion_scores (
    id                    SERIAL PRIMARY KEY,
    assessment_id         INTEGER NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
    criterion_name        VARCHAR(160) NOT NULL,
    description           TEXT DEFAULT '',
    ai_score              DOUBLE PRECISION DEFAULT 0.0,
    final_score           DOUBLE PRECISION DEFAULT 0.0,
    max_marks             DOUBLE PRECISION DEFAULT 5.0,
    confidence            DOUBLE PRECISION DEFAULT 0.0,
    feedback              TEXT DEFAULT '',
    evidence_quote        TEXT DEFAULT '',
    overridden_by_faculty BOOLEAN DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS concept_nodes (
    id            SERIAL PRIMARY KEY,
    node_key      VARCHAR(120) UNIQUE NOT NULL,
    label         VARCHAR(180) NOT NULL,
    node_type     VARCHAR(40) NOT NULL,
    student_id    INTEGER REFERENCES users(id) ON DELETE CASCADE,
    course_id     INTEGER REFERENCES courses(id) ON DELETE SET NULL,
    submission_id INTEGER REFERENCES submissions(id) ON DELETE SET NULL,
    mastery_level DOUBLE PRECISION DEFAULT 0.75,
    description   TEXT DEFAULT '',
    metadata_json JSONB DEFAULT '{}'::jsonb,
    created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS knowledge_edges (
    id               SERIAL PRIMARY KEY,
    source_key       VARCHAR(120) NOT NULL REFERENCES concept_nodes(node_key) ON DELETE CASCADE,
    target_key       VARCHAR(120) NOT NULL REFERENCES concept_nodes(node_key) ON DELETE CASCADE,
    relation_type    VARCHAR(40) NOT NULL,
    strength         DOUBLE PRECISION DEFAULT 0.75,
    evidence_note    TEXT DEFAULT '',
    evidence_quote   TEXT DEFAULT '',
    is_inconsistency BOOLEAN DEFAULT FALSE,
    created_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS viva_sessions (
    id                     SERIAL PRIMARY KEY,
    student_id             INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id              INTEGER REFERENCES courses(id) ON DELETE SET NULL,
    submission_id          INTEGER REFERENCES submissions(id) ON DELETE SET NULL,
    topic                  VARCHAR(200) NOT NULL,
    status                 VARCHAR(30) DEFAULT 'in_progress',
    ai_mode                VARCHAR(40) DEFAULT 'demo',
    current_question_index INTEGER DEFAULT 0,
    overall_alignment      DOUBLE PRECISION DEFAULT 0.0,
    oral_score             DOUBLE PRECISION DEFAULT 0.0,
    summary_report_json    JSONB DEFAULT '{}'::jsonb,
    faculty_notes          TEXT DEFAULT '',
    created_by             INTEGER REFERENCES users(id),
    created_at             TIMESTAMPTZ DEFAULT NOW(),
    completed_at           TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS viva_messages (
    id                SERIAL PRIMARY KEY,
    session_id        INTEGER NOT NULL REFERENCES viva_sessions(id) ON DELETE CASCADE,
    sequence          INTEGER NOT NULL DEFAULT 1,
    role              VARCHAR(20) NOT NULL,
    content           TEXT NOT NULL,
    concept_tag       VARCHAR(120) DEFAULT '',
    reference_excerpt TEXT DEFAULT '',
    input_mode        VARCHAR(20) DEFAULT 'text',
    alignment_score   DOUBLE PRECISION,
    evaluation_json   JSONB DEFAULT '{}'::jsonb,
    created_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS passport_reports (
    id                 SERIAL PRIMARY KEY,
    passport_code      VARCHAR(40) UNIQUE NOT NULL,
    student_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id          INTEGER REFERENCES courses(id) ON DELETE SET NULL,
    submission_id      INTEGER REFERENCES submissions(id) ON DELETE SET NULL,
    viva_session_id    INTEGER REFERENCES viva_sessions(id) ON DELETE SET NULL,
    title              VARCHAR(220) NOT NULL,
    faculty_comments   TEXT DEFAULT '',
    visible_to_student BOOLEAN DEFAULT FALSE,
    ai_mode            VARCHAR(40) DEFAULT 'demo',
    snapshot_json      JSONB DEFAULT '{}'::jsonb,
    generated_by       INTEGER REFERENCES users(id),
    generated_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id            SERIAL PRIMARY KEY,
    assessment_id INTEGER REFERENCES assessments(id) ON DELETE CASCADE,
    actor_id      INTEGER REFERENCES users(id) ON DELETE SET NULL,
    actor_name    VARCHAR(160) DEFAULT 'System',
    action        VARCHAR(120) NOT NULL,
    detail        TEXT DEFAULT '',
    created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS contact_inquiries (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(160) NOT NULL,
    email       VARCHAR(255) NOT NULL,
    institution VARCHAR(200) DEFAULT '',
    role        VARCHAR(80) DEFAULT 'Faculty',
    message     TEXT NOT NULL,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS system_settings (
    id               SERIAL PRIMARY KEY,
    user_id          INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    preferences_json JSONB DEFAULT '{}'::jsonb,
    updated_at       TIMESTAMPTZ DEFAULT NOW()
);
