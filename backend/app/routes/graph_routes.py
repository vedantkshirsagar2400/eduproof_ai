from flask import Blueprint, g, jsonify, request

from ..auth import auth_required
from ..models import ConceptNode, Course, KnowledgeEdge, Submission, User

graph_bp = Blueprint("graph", __name__, url_prefix="/api/graph")


@graph_bp.get("")
@auth_required
def get_knowledge_graph():
    course_id = request.args.get("course_id", type=int)
    student_id = request.args.get("student_id", type=int)
    category = (request.args.get("category") or "").strip().lower()
    only_inconsistencies = request.args.get("only_inconsistencies", "false").lower() == "true"

    # Privacy boundary: students only see their own nodes and cannot see faculty-only contradiction flags
    is_student = g.current_user.role == "student"
    if is_student:
        student_id = g.current_user.id
        only_inconsistencies = False

    nodes_q = ConceptNode.query
    if student_id:
        nodes_q = nodes_q.filter(
            (ConceptNode.student_id == student_id)
            | (ConceptNode.node_type.in_(["concept", "reference"]))
        )
    if course_id:
        nodes_q = nodes_q.filter(
            (ConceptNode.course_id == course_id)
            | (ConceptNode.node_type == "student")
        )

    all_nodes = nodes_q.all()
    if category and category != "all":
        all_nodes = [
            n for n in all_nodes
            if n.node_type in {"student", "concept", "reference"} or n.node_type == category
        ]

    node_keys = {n.node_key for n in all_nodes}
    edges_q = KnowledgeEdge.query.filter(
        KnowledgeEdge.source_key.in_(node_keys),
        KnowledgeEdge.target_key.in_(node_keys),
    )
    edges = edges_q.all()

    if is_student:
        edges = [e for e in edges if not e.is_inconsistency and e.relation_type != "contradicts"]
    elif only_inconsistencies:
        edges = [e for e in edges if e.is_inconsistency or e.relation_type == "contradicts"]
        active_keys = {e.source_key for e in edges} | {e.target_key for e in edges}
        all_nodes = [n for n in all_nodes if n.node_key in active_keys]

    # Prune orphan concept/reference nodes when filtered
    if student_id or course_id or (category and category != "all"):
        connected = {e.source_key for e in edges} | {e.target_key for e in edges}
        all_nodes = [n for n in all_nodes if n.node_key in connected or n.node_type == "student"]

    # Deterministic layered layout positions for React Flow clarity
    layer_order = {
        "student": 0,
        "exam": 1,
        "assignment": 1,
        "lab": 1,
        "project": 1,
        "code": 1,
        "concept": 2,
        "viva": 3,
        "reference": 3,
    }
    buckets: dict[int, list[ConceptNode]] = {0: [], 1: [], 2: [], 3: []}
    for n in all_nodes:
        buckets[layer_order.get(n.node_type, 2)].append(n)

    positioned_nodes = []
    col_x = {0: 60, 1: 360, 2: 710, 3: 1050}
    for col, group in buckets.items():
        spacing = 122 if col != 1 else 112
        total_h = max(0, (len(group) - 1) * spacing)
        start_y = max(60, 340 - total_h / 2)
        for i, n in enumerate(group):
            nd = n.to_dict()
            nd["position"] = {"x": col_x[col], "y": round(start_y + i * spacing)}
            positioned_nodes.append(nd)

    summary = {
        "total_nodes": len(positioned_nodes),
        "total_edges": len(edges),
        "inconsistency_edges": sum(1 for e in edges if e.is_inconsistency),
        "concept_count": sum(1 for n in positioned_nodes if n["node_type"] == "concept"),
        "submission_count": sum(
            1 for n in positioned_nodes if n["node_type"] in {"exam", "assignment", "lab", "project", "code"}
        ),
    }

    return jsonify({
        "nodes": positioned_nodes,
        "edges": [e.to_dict() for e in edges],
        "summary": summary,
        "courses": [c.to_dict() for c in Course.query.order_by(Course.code.asc()).all()],
        "students": (
            []
            if is_student
            else [
                {"id": u.id, "full_name": u.full_name, "student_id_code": u.student_id_code}
                for u in User.query.filter_by(role="student").order_by(User.full_name.asc()).all()
            ]
        ),
    }), 200


@graph_bp.get("/node/<string:node_key>")
@auth_required
def inspect_node(node_key: str):
    node = ConceptNode.query.filter_by(node_key=node_key).first_or_404()
    if g.current_user.role == "student" and node.student_id and node.student_id != g.current_user.id:
        return jsonify({"error": "Access denied."}), 403

    edges = KnowledgeEdge.query.filter(
        (KnowledgeEdge.source_key == node_key) | (KnowledgeEdge.target_key == node_key)
    ).all()
    if g.current_user.role == "student":
        edges = [e for e in edges if not e.is_inconsistency]

    neighbor_keys = {e.target_key if e.source_key == node_key else e.source_key for e in edges}
    neighbors = ConceptNode.query.filter(ConceptNode.node_key.in_(neighbor_keys)).all() if neighbor_keys else []

    sub_data = None
    if node.submission_id:
        sub = Submission.query.get(node.submission_id)
        if sub:
            sub_data = sub.to_dict(include_text=True)

    return jsonify({
        "node": node.to_dict(),
        "submission": sub_data,
        "connections": [e.to_dict() for e in edges],
        "neighbors": [n.to_dict() for n in neighbors],
    }), 200
