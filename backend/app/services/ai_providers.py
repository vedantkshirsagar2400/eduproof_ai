"""Replaceable AI Assessment, Cross-Submission Analysis & Adaptive Viva Engine.

Design principle:
- Every engine function exposes a clean, replaceable interface.
- When no external LLM/TrOCR API credentials are configured, EduProof runs
  transparently in `demo` mode using local scikit-learn TF-IDF cosine similarity,
  exact-offset evidence extraction, heuristic cross-submission concept tracking,
  and grounded follow-up question generation.
- All outputs are explicitly labeled as indicators for faculty review, never
  automatic accusations of misconduct.
"""

from __future__ import annotations

import re
from typing import Any, Dict, List, Tuple

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from ..config import Config


STOP_WORDS = {
    "the", "and", "for", "with", "that", "this", "from", "are", "was", "were",
    "have", "has", "had", "not", "but", "into", "their", "they", "them", "been",
    "which", "when", "where", "while", "also", "more", "most", "such", "than",
    "then", "only", "very", "each", "both", "can", "will", "would", "could",
    "should", "used", "using", "based", "because", "between", "through", "about",
    "over", "under", "after", "before", "does", "done", "make", "made",
}


def get_ai_status() -> Dict[str, Any]:
    demo = Config.is_demo_mode()
    return {
        "ai_mode": "demo" if demo else Config.AI_MODE,
        "is_demo_mode": demo,
        "ocr_provider": "demo" if demo else Config.OCR_PROVIDER,
        "engine_label": (
            "Demo Local Semantic Evaluator (TF-IDF + Rubric)"
            if demo
            else f"Live Provider ({Config.AI_MODE})"
        ),
        "models": {
            "llm": Config.OPENAI_MODEL if not demo and Config.OPENAI_API_KEY else "Local Rubric Heuristic (Demo)",
            "ocr": Config.TROCR_MODEL,
            "embeddings": Config.EMBEDDING_MODEL,
        },
        "disclaimer": (
            "Running in clearly labeled Demo Mode using local TF-IDF semantic similarity "
            "and structured rubric analysis. External OCR/LLM credentials are optional and "
            "can be added in backend/.env."
            if demo
            else "Connected to configured external AI provider."
        ),
    }


def _split_sentences(text: str) -> List[Tuple[str, int, int]]:
    """Split text into sentences while preserving exact character offsets."""
    results: List[Tuple[str, int, int]] = []
    if not text:
        return results
    for match in re.finditer(r"[^.!?\n]+[.!?]?", text):
        raw = match.group(0)
        stripped = raw.strip()
        if len(stripped) < 18:
            continue
        lead = len(raw) - len(raw.lstrip())
        start = match.start() + lead
        end = start + len(stripped)
        results.append((stripped, start, end))
    return results


def _compute_tfidf_similarity(text_a: str, text_b: str) -> float:
    a = (text_a or "").strip()
    b = (text_b or "").strip()
    if len(a) < 5 or len(b) < 5:
        return 0.0
    try:
        vec = TfidfVectorizer(stop_words="english", ngram_range=(1, 2), max_features=600)
        mat = vec.fit_transform([a, b])
        sim = float(cosine_similarity(mat[0:1], mat[1:2])[0, 0])
        return max(0.0, min(1.0, sim))
    except Exception:
        # Token Jaccard fallback
        toks_a = set(re.findall(r"[a-zA-Z]{3,}", a.lower())) - STOP_WORDS
        toks_b = set(re.findall(r"[a-zA-Z]{3,}", b.lower())) - STOP_WORDS
        if not toks_a or not toks_b:
            return 0.0
        return len(toks_a & toks_b) / max(1, len(toks_a | toks_b))


def _compact_embedding(text: str, dims: int = 32) -> List[float]:
    """Generate a deterministic lightweight embedding vector (demo stand-in for pgvector embeddings)."""
    if not text:
        return [0.0] * dims
    vec = np.zeros(dims, dtype=float)
    tokens = re.findall(r"[a-zA-Z0-9_]{2,}", text.lower())
    for tok in tokens:
        if tok in STOP_WORDS:
            continue
        bucket = abs(hash(tok)) % dims
        vec[bucket] += 1.0
    norm = np.linalg.norm(vec)
    if norm > 0:
        vec = vec / norm
    return [round(float(x), 4) for x in vec]


def _extract_key_terms(text: str, limit: int = 8) -> List[str]:
    tokens = [
        t for t in re.findall(r"[a-zA-Z][a-zA-Z0-9_-]{3,}", (text or "").lower())
        if t not in STOP_WORDS
    ]
    freq: Dict[str, int] = {}
    for t in tokens:
        freq[t] = freq.get(t, 0) + 1
    ranked = sorted(freq.items(), key=lambda kv: (-kv[1], kv[0]))
    return [k for k, _ in ranked[:limit]]


def _extract_questions_from_text(text: str, default_prompt: str) -> List[Tuple[str, str]]:
    """Detect Q1/Q2 style blocks if present; otherwise treat entire response as Q1."""
    pattern = re.compile(r"(?:^|\n)\s*(Q\d+[\).:]?[^\n]*)\n", re.IGNORECASE)
    matches = list(pattern.finditer(text or ""))
    if not matches:
        return [(default_prompt or "Primary Assessment Question", (text or "").strip())]
    blocks: List[Tuple[str, str]] = []
    for i, m in enumerate(matches):
        q_label = m.group(1).strip()
        start = m.end()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
        ans = text[start:end].strip()
        if ans:
            blocks.append((q_label, ans))
    return blocks or [(default_prompt or "Primary Assessment Question", (text or "").strip())]


def evaluate_submission(
    extracted_text: str,
    rubric_title: str,
    question_prompt: str,
    reference_answer: str,
    criteria: List[Dict[str, Any]],
    max_marks: float,
    prior_submissions: List[Dict[str, Any]] | None = None,
) -> Dict[str, Any]:
    """Evaluate a student submission against rubric criteria and prior submissions."""
    status = get_ai_status()
    text = (extracted_text or "").strip()
    sentences = _split_sentences(text)

    if not criteria:
        criteria = [
            {
                "id": "crit-1",
                "name": "Conceptual Accuracy",
                "description": "Demonstrates accurate foundational understanding aligned with reference material.",
                "max_marks": round(max_marks * 0.4, 1),
                "keywords": _extract_key_terms(reference_answer, 6),
            },
            {
                "id": "crit-2",
                "name": "Analytical Depth & Reasoning",
                "description": "Explains mechanisms, trade-offs, or step-by-step derivations clearly.",
                "max_marks": round(max_marks * 0.35, 1),
                "keywords": ["complexity", "tradeoff", "because", "therefore", "proof", "analysis"],
            },
            {
                "id": "crit-3",
                "name": "Evidence & Application",
                "description": "Grounds claims with examples, implementation details, or experimental results.",
                "max_marks": round(max_marks * 0.25, 1),
                "keywords": ["example", "result", "experiment", "table", "code", "observed"],
            },
        ]

    base_sim = _compute_tfidf_similarity(text, reference_answer)
    # Calibrate TF-IDF cosine similarity for realistic paraphrased academic responses
    calibrated_base = min(0.95, max(0.35, base_sim * 1.95 + 0.36)) if len(text) > 100 else 0.38

    criterion_results: List[Dict[str, Any]] = []
    evidence_spans: List[Dict[str, Any]] = []
    total_score = 0.0
    total_max = 0.0
    learning_gaps: List[Dict[str, Any]] = []

    for idx, crit in enumerate(criteria):
        c_name = crit.get("name", f"Criterion {idx + 1}")
        c_desc = crit.get("description", "")
        c_max = float(crit.get("max_marks", 5.0))
        c_keywords = [k.lower() for k in crit.get("keywords", []) if isinstance(k, str)]
        if not c_keywords:
            c_keywords = _extract_key_terms(f"{c_name} {c_desc} {reference_answer}", 5)

        # Evaluate best matching sentence for this criterion
        best_sent = None
        best_score = -1.0
        target_text = f"{c_name} {c_desc} {' '.join(c_keywords)}"
        for sent, s_idx, e_idx in sentences:
            s_sim = _compute_tfidf_similarity(sent, target_text)
            kw_hits = sum(1 for kw in c_keywords if kw in sent.lower())
            combined = s_sim * 0.65 + min(1.0, kw_hits / max(1, len(c_keywords))) * 0.35
            if combined > best_score:
                best_score = combined
                best_sent = (sent, s_idx, e_idx)

        lower_text = text.lower()
        hits = [kw for kw in c_keywords if kw in lower_text]
        missing = [kw for kw in c_keywords if kw not in lower_text]
        kw_ratio = len(hits) / max(1, len(c_keywords))

        # Combine semantic similarity and rubric coverage
        attainment = min(0.96, max(0.38, calibrated_base * 0.62 + kw_ratio * 0.38))
        if "[Demo Mode" in text:
            attainment = 0.64  # Neutral placeholder until OCR transcript is reviewed

        awarded = round(c_max * attainment * 2) / 2  # Round to nearest 0.5 mark
        awarded = min(c_max, max(0.0, awarded))
        conf = round(min(0.94, max(0.56, 0.62 + (0.28 if len(text) > 150 else 0.05) + best_score * 0.14)), 2)

        if hits:
            feedback = (
                f"Addresses {len(hits)}/{len(c_keywords)} core indicators ({', '.join(hits[:4])}). "
                + (
                    f"Partial credit deducted where elaboration on {', '.join(missing[:3])} could be strengthened."
                    if missing
                    else "Strong conceptual alignment with faculty reference material."
                )
            )
        else:
            feedback = (
                "Semantic overlap with this criterion is limited. "
                "Recommend verifying the student's intended argument during faculty review or a brief micro-viva."
            )

        quote = best_sent[0] if best_sent else (text[:180] if text else "")
        if best_sent:
            alignment = "strong" if attainment >= 0.78 else "partial" if attainment >= 0.58 else "gap"
            evidence_spans.append({
                "id": f"ev-{idx + 1}",
                "quote": best_sent[0],
                "criterion": c_name,
                "alignment": alignment,
                "start_idx": best_sent[1],
                "end_idx": best_sent[2],
                "note": (
                    f"Supports {c_name} ({awarded:.1f}/{c_max:.1f} pts)."
                    if alignment != "gap"
                    else f"Weak evidence for {c_name}; review manually."
                ),
            })

        if attainment < 0.72:
            learning_gaps.append({
                "concept": c_name,
                "status": "Developing" if attainment >= 0.55 else "Needs Attention",
                "priority": "medium" if attainment >= 0.55 else "high",
                "recommendation": (
                    f"Revisit {c_name.lower()} with focus on {', '.join(missing[:3]) or 'structured reasoning'} "
                    "and connect it directly to prior lab or assignment examples."
                ),
            })

        total_score += awarded
        total_max += c_max
        criterion_results.append({
            "criterion_name": c_name,
            "description": c_desc,
            "ai_score": awarded,
            "final_score": awarded,
            "max_marks": c_max,
            "confidence": conf,
            "feedback": feedback,
            "evidence_quote": quote,
        })

    # Detect question-answer segments
    qa_blocks = _extract_questions_from_text(text, question_prompt)
    questions_out = []
    if qa_blocks:
        per_q_max = round(total_max / len(qa_blocks), 2)
        for q_i, (q_label, q_ans) in enumerate(qa_blocks):
            q_sim = _compute_tfidf_similarity(q_ans, reference_answer)
            q_score = round(min(per_q_max, max(0.5, per_q_max * min(0.95, q_sim * 1.45 + 0.35))) * 2) / 2
            questions_out.append({
                "id": f"q-{q_i + 1}",
                "question": q_label,
                "extracted_answer": q_ans[:600],
                "score": q_score,
                "max_score": per_q_max,
                "confidence": round(min(0.93, 0.68 + q_sim * 0.25), 2),
                "rationale": (
                    f"Semantic similarity to reference rubric is {q_sim:.2f}. "
                    "Partial credit awarded based on conceptual completeness and evidence."
                ),
            })

    # Cross-submission conceptual consistency check (strictly non-accusatory indicators)
    inconsistencies: List[Dict[str, Any]] = []
    if prior_submissions:
        curr_sim_pairs = []
        for prior in prior_submissions:
            prior_text = prior.get("extracted_text") or ""
            if len(prior_text) < 40:
                continue
            sim = _compute_tfidf_similarity(text, prior_text)
            curr_sim_pairs.append((sim, prior))
            # Check for complexity or conceptual shift markers (e.g., O(n log n) vs O(n^2), stateless vs stateful)
            contradiction_pairs = [
                ("o(n log n)", "o(n^2)", "Time Complexity Claim"),
                ("o(1)", "o(n)", "Space/Lookup Complexity"),
                ("stateless", "stateful", "Architecture State Model"),
                ("idempotent", "non-idempotent", "HTTP/Operation Idempotency"),
                ("consistent", "eventual", "Consistency Guarantee"),
                ("supervised", "unsupervised", "Learning Paradigm"),
            ]
            t_low = text.lower()
            p_low = prior_text.lower()
            for term_a, term_b, concept_label in contradiction_pairs:
                if (term_a in t_low and term_b in p_low and term_b not in t_low) or (
                    term_b in t_low and term_a in p_low and term_a not in t_low
                ):
                    inconsistencies.append({
                        "id": f"inc-{len(inconsistencies) + 1}",
                        "concept": concept_label,
                        "severity": "review",
                        "indicator_note": (
                            f"Possible terminology divergence detected between this submission and "
                            f"'{prior.get('title', 'prior work')}' regarding '{term_a}' vs '{term_b}'. "
                            "This is an indicator for faculty review — it may reflect growth, context shift, "
                            "or a misconception worth clarifying."
                        ),
                        "source_submission_id": prior.get("id"),
                        "source_title": prior.get("title", "Prior Submission"),
                        "quote_current": _find_snippet(text, term_a if term_a in t_low else term_b),
                        "quote_prior": _find_snippet(prior_text, term_b if term_b in p_low else term_a),
                    })
                    if len(inconsistencies) >= 3:
                        break
            # Flag unusually low coherence if same topic but very different vocabulary
            if sim < 0.08 and prior.get("category") != "code" and len(inconsistencies) == 0:
                inconsistencies.append({
                    "id": f"inc-gap-{prior.get('id')}",
                    "concept": "Cross-Submission Conceptual Alignment",
                    "severity": "info",
                    "indicator_note": (
                        f"Low lexical overlap ({sim:.2f}) with '{prior.get('title', 'prior submission')}'. "
                        "Consider checking whether the student connected concepts across coursework."
                    ),
                    "source_submission_id": prior.get("id"),
                    "source_title": prior.get("title", "Prior Submission"),
                    "quote_current": text[:160],
                    "quote_prior": prior_text[:160],
                })

    avg_conf = (
        round(sum(c["confidence"] for c in criterion_results) / len(criterion_results), 2)
        if criterion_results
        else 0.72
    )
    pct = (total_score / total_max * 100) if total_max else 0.0
    summary_feedback = (
        f"Evaluated against '{rubric_title}' using {status['engine_label']}. "
        f"Recommended draft score: {total_score:.1f}/{total_max:.1f} ({pct:.1f}%). "
        f"Overall semantic alignment with reference material: {base_sim:.2f}. "
        f"All marks and integrity indicators are drafts pending faculty review."
    )

    return {
        "total_score": round(total_score, 2),
        "max_score": round(total_max, 2),
        "semantic_similarity": round(base_sim, 3),
        "confidence_score": avg_conf,
        "ai_mode": status["ai_mode"],
        "engine_label": status["engine_label"],
        "summary_feedback": summary_feedback,
        "criterion_scores": criterion_results,
        "questions": questions_out,
        "evidence_spans": evidence_spans,
        "inconsistencies": inconsistencies,
        "learning_gaps": learning_gaps,
        "embedding": _compact_embedding(text),
    }


def _find_snippet(text: str, keyword: str, window: int = 90) -> str:
    idx = (text or "").lower().find(keyword.lower())
    if idx == -1:
        return (text or "")[:160]
    start = max(0, idx - window)
    end = min(len(text), idx + len(keyword) + window)
    prefix = "…" if start > 0 else ""
    suffix = "…" if end < len(text) else ""
    return f"{prefix}{text[start:end].strip()}{suffix}"


def generate_viva_questions(
    topic: str,
    extracted_text: str,
    inconsistencies: List[Dict[str, Any]] | None = None,
) -> List[Dict[str, Any]]:
    """Generate personalized micro-viva questions grounded in the student's written text."""
    sentences = _split_sentences(extracted_text or "")
    terms = _extract_key_terms(extracted_text or topic, 6)
    questions: List[Dict[str, Any]] = []

    if sentences:
        s0 = sentences[0][0]
        questions.append({
            "question": (
                f"In your submission on {topic}, you wrote: \"{s0[:180]}\". "
                "Could you explain the core mechanism behind this statement in your own words?"
            ),
            "concept_tag": terms[0].title() if terms else topic,
            "reference_excerpt": s0[:240],
        })
    else:
        questions.append({
            "question": f"Walk through the foundational principle behind {topic} and why it matters in practice.",
            "concept_tag": topic,
            "reference_excerpt": topic,
        })

    if inconsistencies:
        inc = inconsistencies[0]
        questions.append({
            "question": (
                f"Across your coursework we noticed two different ways you framed {inc.get('concept', topic)}. "
                "How would you reconcile these explanations under different system constraints?"
            ),
            "concept_tag": inc.get("concept", "Consistency Check"),
            "reference_excerpt": inc.get("quote_current", "")[:240],
        })
    elif len(sentences) > 1:
        s1 = sentences[min(2, len(sentences) - 1)][0]
        questions.append({
            "question": (
                f"Building on your point \"{s1[:160]}\" — what trade-off or edge case would cause this approach to break down?"
            ),
            "concept_tag": (terms[1].title() if len(terms) > 1 else "Trade-off Analysis"),
            "reference_excerpt": s1[:240],
        })

    third_excerpt = sentences[-1][0] if len(sentences) > 2 else (extracted_text or "")[:200]
    questions.append({
        "question": (
            f"If you had to apply your reasoning on {topic} to a lab dataset twice as large or with noisy inputs, "
            "what modification would you test first and why?"
        ),
        "concept_tag": (terms[2].title() if len(terms) > 2 else "Applied Transfer"),
        "reference_excerpt": third_excerpt[:240],
    })

    return questions


def evaluate_viva_response(
    question_text: str,
    student_response: str,
    reference_excerpt: str,
    written_text: str,
    concept_tag: str,
) -> Dict[str, Any]:
    """Compare oral/typed viva explanation against written submission and reference concept."""
    resp = (student_response or "").strip()
    sim_written = _compute_tfidf_similarity(resp, written_text or reference_excerpt)
    sim_excerpt = _compute_tfidf_similarity(resp, reference_excerpt or question_text)
    word_count = len(resp.split())

    depth_bonus = min(0.28, word_count / 110.0)
    reasoning_markers = sum(
        1 for w in ["because", "therefore", "trade-off", "tradeoff", "however", "example", "when", "if", "complexity"]
        if w in resp.lower()
    )
    reasoning_bonus = min(0.20, reasoning_markers * 0.05)

    alignment = min(0.96, max(0.32, sim_excerpt * 0.48 + sim_written * 0.42 + depth_bonus + reasoning_bonus + 0.18))
    score_10 = round(alignment * 10, 1)

    if alignment >= 0.78:
        verdict = "Strong alignment between oral explanation and written work."
        follow_up = (
            f"Great clarity on {concept_tag}. As a brief stretch question: what empirical metric would "
            "best falsify your assumption?"
        )
    elif alignment >= 0.56:
        verdict = "Partial alignment; core idea is present but supporting detail can be tightened."
        follow_up = (
            f"You captured part of {concept_tag}. Could you clarify the exact cause-and-effect link "
            "with a concrete example?"
        )
    else:
        verdict = "Low overlap detected — recommend calm follow-up coaching or faculty discussion."
        follow_up = (
            f"Let's step back on {concept_tag}: in one or two sentences, how does it differ from "
            "the simpler baseline approach?"
        )

    return {
        "alignment_score": round(alignment, 2),
        "oral_score_10": score_10,
        "written_overlap": round(sim_written, 2),
        "excerpt_overlap": round(sim_excerpt, 2),
        "word_count": word_count,
        "verdict": verdict,
        "strengths": (
            "Structured reasoning with explicit causal language."
            if reasoning_markers >= 2
            else "Direct response addressing the prompted concept."
        ),
        "follow_up_prompt": follow_up,
        "ai_mode": get_ai_status()["ai_mode"],
        "disclaimer": "Indicator only — intended to support constructive faculty dialogue.",
    }
