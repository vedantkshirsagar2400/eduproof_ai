import os
from app import create_app

app = create_app()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5000"))
    debug = os.environ.get("FLASK_ENV", "development") == "development"
    try:
        from waitress import serve
        print(f"EduProof AI API running on http://127.0.0.1:{port} (Waitress)")
        serve(app, host="127.0.0.1", port=port, threads=6)
    except ImportError:
        app.run(host="127.0.0.1", port=port, debug=debug)
