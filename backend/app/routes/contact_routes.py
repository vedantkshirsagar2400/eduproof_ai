from flask import Blueprint, jsonify, request

from ..models import ContactInquiry, db

contact_bp = Blueprint("contact", __name__, url_prefix="/api/contact")


@contact_bp.post("")
def submit_contact():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip()
    institution = (data.get("institution") or "").strip()
    role = (data.get("role") or "Faculty").strip()
    message = (data.get("message") or "").strip()

    if not name or not email or "@" not in email or len(message) < 10:
        return jsonify({"error": "Please provide your name, valid email, and a short message (10+ characters)."}), 400

    inquiry = ContactInquiry(
        name=name,
        email=email,
        institution=institution,
        role=role,
        message=message,
    )
    db.session.add(inquiry)
    db.session.commit()
    return jsonify({"message": "Thank you! Our academic partnerships team will reach out shortly.", "id": inquiry.id}), 201
