import hashlib
from functools import wraps
from flask import current_app, g, jsonify, request
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer
from werkzeug.security import check_password_hash, generate_password_hash

from .models import RevokedToken, User


def hash_password(plain_password: str) -> str:
    return generate_password_hash(plain_password, method="scrypt")


def verify_password(plain_password: str, password_hash: str) -> bool:
    return check_password_hash(password_hash, plain_password)


def _serializer() -> URLSafeTimedSerializer:
    return URLSafeTimedSerializer(current_app.config["SECRET_KEY"], salt="eduproof-auth-v1")


def issue_token(user: User) -> str:
    payload = {"sub": user.id, "role": user.role, "email": user.email}
    return _serializer().dumps(payload)


def _token_hash(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def revoke_token(token: str) -> None:
    from .models import db

    h = _token_hash(token)
    if not RevokedToken.query.filter_by(token_hash=h).first():
        db.session.add(RevokedToken(token_hash=h))
        db.session.commit()


def decode_token(token: str) -> dict | None:
    try:
        if RevokedToken.query.filter_by(token_hash=_token_hash(token)).first():
            return None
        return _serializer().loads(token, max_age=current_app.config["TOKEN_MAX_AGE_SECONDS"])
    except (BadSignature, SignatureExpired):
        return None


def extract_bearer_token() -> str | None:
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        return auth_header[7:].strip()
    # Allow download links to pass token via query param strictly for authenticated PDF/file streams
    query_token = request.args.get("token")
    if query_token:
        return query_token.strip()
    return None


def auth_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        token = extract_bearer_token()
        if not token:
            return jsonify({"error": "Authentication required. Please sign in."}), 401
        payload = decode_token(token)
        if not payload:
            return jsonify({"error": "Session expired or invalid. Please sign in again."}), 401
        user = User.query.get(payload.get("sub"))
        if not user or not user.is_active:
            return jsonify({"error": "Account not found or inactive."}), 401
        g.current_user = user
        g.auth_token = token
        return fn(*args, **kwargs)

    return wrapper


def faculty_required(fn):
    @wraps(fn)
    @auth_required
    def wrapper(*args, **kwargs):
        if g.current_user.role != "faculty":
            return jsonify({"error": "Faculty access required for this resource."}), 403
        return fn(*args, **kwargs)

    return wrapper
