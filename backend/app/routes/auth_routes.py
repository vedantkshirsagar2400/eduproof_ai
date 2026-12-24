import re
import secrets
from datetime import timedelta

from flask import Blueprint, g, jsonify, request

from ..auth import auth_required, hash_password, issue_token, revoke_token, verify_password
from ..models import PasswordResetToken, SystemSetting, User, db, utcnow

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _initials(name: str) -> str:
    parts = [p for p in name.strip().split() if p]
    if not parts:
        return "EP"
    if len(parts) == 1:
        return parts[0][:2].upper()
    return (parts[0][0] + parts[-1][0]).upper()


@auth_bp.post("/signup")
def signup():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    full_name = (data.get("full_name") or "").strip()
    role = (data.get("role") or "student").strip().lower()
    department = (data.get("department") or "Computer Science & Engineering").strip()
    institution = (data.get("institution") or "Meridian University").strip()

    if role not in {"faculty", "student"}:
        return jsonify({"error": "Role must be either 'faculty' or 'student'."}), 400
    if not full_name or len(full_name) < 2:
        return jsonify({"error": "Please enter your full name."}), 400
    if not EMAIL_RE.match(email):
        return jsonify({"error": "Please enter a valid institutional email address."}), 400
    if len(password) < 8:
        return jsonify({"error": "Password must be at least 8 characters long."}), 400
    if User.query.filter_by(email=email).first():
        return jsonify({"error": "An account with this email already exists."}), 409

    student_code = None
    if role == "student":
        student_code = f"MU-2026-{secrets.randbelow(9000) + 1000}"
        while User.query.filter_by(student_id_code=student_code).first():
            student_code = f"MU-2026-{secrets.randbelow(9000) + 1000}"

    user = User(
        email=email,
        password_hash=hash_password(password),
        full_name=full_name,
        role=role,
        department=department,
        institution=institution,
        title="Assistant Professor" if role == "faculty" else "Undergraduate Scholar",
        student_id_code=student_code,
        avatar_initials=_initials(full_name),
    )
    db.session.add(user)
    db.session.commit()

    token = issue_token(user)
    return jsonify({"token": token, "user": user.to_dict()}), 201


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    user = User.query.filter_by(email=email).first()
    if not user or not verify_password(password, user.password_hash):
        return jsonify({"error": "Invalid email or password."}), 401
    if not user.is_active:
        return jsonify({"error": "This account has been deactivated."}), 403

    token = issue_token(user)
    return jsonify({"token": token, "user": user.to_dict()}), 200


@auth_bp.post("/logout")
@auth_required
def logout():
    revoke_token(g.auth_token)
    return jsonify({"message": "Signed out successfully."}), 200


@auth_bp.get("/me")
@auth_required
def me():
    settings = SystemSetting.query.filter_by(user_id=g.current_user.id).first()
    return jsonify({
        "user": g.current_user.to_dict(include_private=True),
        "preferences": settings.preferences_json if settings else {},
    }), 200


@auth_bp.post("/forgot-password")
def forgot_password():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    if not EMAIL_RE.match(email):
        return jsonify({"error": "Please enter a valid email address."}), 400

    user = User.query.filter_by(email=email).first()
    reset_token_str = None
    if user:
        reset_token_str = secrets.token_urlsafe(24)
        rec = PasswordResetToken(
            user_id=user.id,
            token=reset_token_str,
            expires_at=utcnow() + timedelta(minutes=30),
        )
        db.session.add(rec)
        db.session.commit()

    # In production, send reset link via email instead of returning the token.
    resp = {
        "message": (
            "If an account matches that email, a password reset link has been generated. "
            "In local demo mode, the one-time token is displayed below."
        )
    }
    if reset_token_str:
        resp["demo_reset_token"] = reset_token_str
    return jsonify(resp), 200


@auth_bp.post("/reset-password")
def reset_password():
    data = request.get_json(silent=True) or {}
    token = (data.get("token") or "").strip()
    new_password = data.get("new_password") or ""
    if not token or len(new_password) < 8:
        return jsonify({"error": "Valid token and new password (min 8 characters) are required."}), 400

    rec = PasswordResetToken.query.filter_by(token=token, used=False).first()
    if not rec:
        return jsonify({"error": "Reset token is invalid or has already been used."}), 400

    expires = rec.expires_at
    if expires.tzinfo is None:
        from datetime import timezone
        expires = expires.replace(tzinfo=timezone.utc)
    if expires < utcnow():
        return jsonify({"error": "Reset token has expired. Please request a new one."}), 400

    user = User.query.get(rec.user_id)
    if not user:
        return jsonify({"error": "Account not found."}), 404

    user.password_hash = hash_password(new_password)
    rec.used = True
    db.session.commit()
    return jsonify({"message": "Password updated successfully. You may now sign in."}), 200


@auth_bp.put("/settings")
@auth_required
def update_settings():
    data = request.get_json(silent=True) or {}
    user = g.current_user
    if "full_name" in data and str(data["full_name"]).strip():
        user.full_name = str(data["full_name"]).strip()
        user.avatar_initials = _initials(user.full_name)
    if "department" in data:
        user.department = str(data["department"]).strip()
    if "institution" in data:
        user.institution = str(data["institution"]).strip()
    if "title" in data:
        user.title = str(data["title"]).strip()

    prefs = data.get("preferences")
    if isinstance(prefs, dict):
        setting = SystemSetting.query.filter_by(user_id=user.id).first()
        if not setting:
            setting = SystemSetting(user_id=user.id, preferences_json=prefs)
            db.session.add(setting)
        else:
            merged = dict(setting.preferences_json or {})
            merged.update(prefs)
            setting.preferences_json = merged

    db.session.commit()
    setting = SystemSetting.query.filter_by(user_id=user.id).first()
    return jsonify({
        "user": user.to_dict(include_private=True),
        "preferences": setting.preferences_json if setting else {},
    }), 200
