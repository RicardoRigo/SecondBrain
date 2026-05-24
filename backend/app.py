from flask import Flask, jsonify
from flask_cors import CORS

from routes import api


def create_app():
    app = Flask(__name__)
    CORS(app, resources={r"/api/*": {"origins": "*"}})
    app.register_blueprint(api)

    @app.get("/")
    def index():
        return jsonify({"name": "second-brain-api", "status": "running"})

    return app


app = create_app()


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
