from flask import Flask, jsonify, request
from werkzeug.exceptions import HTTPException

from .config import Config
from .models import db
from .routes.assessment_routes import assessment_bp
from .routes.auth_routes import auth_bp
from .routes.contact_routes import contact_bp
from .routes.course_routes import course_bp
from .routes.dashboard_routes import dashboard_bp
from .routes.graph_routes import graph_bp
from .routes.passport_routes import passport_bp
from .routes.student_routes import student_bp
from .routes.submission_routes import submission_bp
from .services.ai_providers import get_ai_status


def create_app(config_class=Config) -> Flask:
    app = Flask(__name__)
    app.config.from_object(config_class)

    config_class.UPLOAD_FOLDER.mkdir(parents=True, exist_ok=True)
    config_class.SAMPLE_DOCS_FOLDER.mkdir(parents=True, exist_ok=True)

    db.init_app(app)

    # Lightweight explicit CORS headers (no extra dependency needed)
    @app.after_request
    def add_cors_headers(response):
        origin = request.headers.get("Origin", "")
        allowed = app.config["CORS_ORIGINS"]
        if origin in allowed or "*" in allowed:
            response.headers["Access-Control-Allow-Origin"] = origin
        elif origin.startswith("http://localhost:") or origin.startswith("http://127.0.0.1:"):
            response.headers["Access-Control-Allow-Origin"] = origin
        response.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization"
        response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, PATCH, DELETE, OPTIONS"
        response.headers["Access-Control-Allow-Credentials"] = "true"
        return response

    @app.before_request
    def handle_preflight():
        if request.method == "OPTIONS":
            return "", 204

    # Register blueprints
    app.register_blueprint(auth_bp)
    app.register_blueprint(dashboard_bp)
    app.register_blueprint(course_bp)
    app.register_blueprint(submission_bp)
    app.register_blueprint(assessment_bp)
    app.register_blueprint(graph_bp)
    app.register_blueprint(viva_bp)
    app.register_blueprint(passport_bp)
    app.register_blueprint(student_bp)
    app.register_blueprint(contact_bp)

    @app.get("/api/health")
    def health():
        return jsonify({
            "status": "ok",
            "service": "EduProof AI Backend",
            "version": "1.0.0",
            **get_ai_status(),
        }), 200

    @app.errorhandler(HTTPException)
    def handle_http_exception(exc: HTTPException):
        return jsonify({"error": exc.description or exc.name}), exc.code

    @app.errorhandler(413)
    def handle_file_too_large(_exc):
        return jsonify({"error": "Uploaded file exceeds maximum allowed size (20 MB)."}), 413

    @app.errorhandler(Exception)
    def handle_unexpected(exc: Exception):
        db.session.rollback()
        app.logger.exception("Unhandled error: %s", exc)
        return jsonify({"error": "An unexpected server error occurred. Please try again."}), 500

    with app.app_context():
        db.create_all()
        from .seed import seed_demo_data
        seed_demo_data()

    return app


from .routes.viva_routes import viva_bp  # noqa: E402
