# EduProof AI — REST API Documentation

Base URL (local): `http://127.0.0.1:5000/api`  
Authentication: `Authorization: Bearer <token>` (for file/PDF downloads, `?token=<token>` is also supported).

---

## System & Health

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Backend health & active AI provider mode |
| `GET` | `/dashboard/ai-status` | Public | Detailed AI/OCR mode diagnostics |
| `POST` | `/contact` | Public | Persist landing page inquiry |

## Authentication

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/signup` | Public | Register `faculty` or `student` account |
| `POST` | `/auth/login` | Public | Authenticate and return signed Bearer token |
| `POST` | `/auth/logout` | Bearer | Revoke current token |
| `GET` | `/auth/me` | Bearer | Fetch current user profile & preferences |
| `PUT` | `/auth/settings` | Bearer | Update profile & notification/review preferences |
| `POST` | `/auth/forgot-password` | Public | Generate one-time password reset token |
| `POST` | `/auth/reset-password` | Public | Consume token & update password |

## Faculty Dashboard & Roster

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/dashboard/overview` | Faculty | KPIs, charts, review indicators, recent submissions |
| `GET` | `/dashboard/students` | Faculty | Searchable/filterable student roster (`?search=&course_id=`) |
| `POST` | `/dashboard/students` | Faculty | Create new student record |
| `GET` | `/dashboard/students/:id` | Faculty | Student profile with submissions, vivas, passports |

## Courses & Rubrics

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/courses` | Bearer | List all courses |
| `POST` | `/courses` | Faculty | Create a course |
| `DELETE` | `/courses/:id` | Faculty | Delete a course |
| `GET` | `/courses/rubrics` | Bearer | List rubrics (`?course_id=`) |
| `POST` | `/courses/:id/rubrics` | Faculty | Create weighted rubric for a course |
| `DELETE` | `/courses/rubrics/:id` | Faculty | Delete rubric |

## Submissions & Assessment

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/submissions` | Bearer | List submissions (student sees own only) |
| `POST` | `/submissions/upload` | Faculty | Multipart file upload + OCR + optional auto-assessment |
| `GET` | `/submissions/:id` | Bearer | Submission metadata + extracted text |
| `GET` | `/submissions/:id/file` | Bearer | Stream or download original uploaded file |
| `PUT` | `/submissions/:id/transcript` | Faculty | Edit OCR transcript text |
| `POST` | `/submissions/:id/assess` | Faculty | Run / re-run semantic rubric evaluation |
| `DELETE` | `/submissions/:id` | Faculty | Delete submission & file |
| `GET` | `/assessments` | Faculty | List all assessments |
| `GET` | `/assessments/by-submission/:id` | Bearer | Full assessment (student-safe when role=`student`) |
| `PUT` | `/assessments/:id` | Faculty | Override marks, feedback, status, student release |

## Cross-Submission Knowledge Graph

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/graph` | Bearer | Layered graph nodes & edges (`?student_id=&course_id=&category=&only_inconsistencies=`) |
| `GET` | `/graph/node/:node_key` | Bearer | Detailed node inspection with neighbors & evidence quotes |

## Adaptive AI Micro-Viva

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/viva` | Faculty | List viva sessions (`?student_id=`) |
| `GET` | `/viva/:id` | Faculty | Full session transcript & evaluations |
| `POST` | `/viva/start` | Faculty | Generate personalized questions and start session |
| `POST` | `/viva/:id/answer` | Faculty | Submit typed/voice answer, evaluate, return follow-up |
| `POST` | `/viva/:id/complete` | Faculty | Conclude session with faculty notes |

## Academic Evidence Passport

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/passport` | Bearer | List passports (student sees shared only) |
| `GET` | `/passport/:id` | Bearer | Passport JSON snapshot |
| `POST` | `/passport/generate` | Faculty | Generate snapshot from submission + viva |
| `PUT` | `/passport/:id` | Faculty | Toggle student visibility or edit faculty comments |
| `GET` | `/passport/:id/pdf` | Bearer | Download publication-grade ReportLab PDF |

## Student Portal

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/student/portal` | Bearer | Privacy-scoped released results, gaps, mastery & passports |
