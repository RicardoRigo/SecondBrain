import os

from flask import Flask
from flask_cors import CORS
from dotenv import load_dotenv
from sqlalchemy.exc import OperationalError

from database import db
from routes import api


def create_app():
    load_dotenv()

    app = Flask(__name__)

    app.config["SECRET_KEY"] = os.getenv(
        "SECRET_KEY",
        "second-brain-dev-secret",
    )
    app.config["SESSION_TOKEN_MAX_AGE"] = int(
        os.getenv("SESSION_TOKEN_MAX_AGE", "86400")
    )
    app.config["SQLALCHEMY_DATABASE_URI"] = os.getenv(
        "DATABASE_URL",
        "mysql+pymysql://root:root@localhost/db_second_brain",
    )
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    app.config["JSON_SORT_KEYS"] = False

    CORS(
        app,
        resources={
            r"/api/*": {
                "origins": [
                    "http://localhost:5173",
                    "http://127.0.0.1:5173",
                ]
            }
        },
    )

    db.init_app(app)
    app.register_blueprint(api, url_prefix="/api")

    @app.get("/")
    def home():
        return {
            "app": "Second Brain API",
            "status": "online",
            "health": "/api/health",
        }

    @app.errorhandler(404)
    def not_found(error):
        return {"error": "Recurso nao encontrado."}, 404

    @app.errorhandler(OperationalError)
    def database_unavailable(error):
        db.session.rollback()
        return {
            "error": (
                "Nao foi possivel conectar ao banco de dados. "
                "Verifique se o MySQL esta rodando e se DATABASE_URL esta correto."
            )
        }, 503

    return app


app = create_app()


if __name__ == "__main__":
    app.run(debug=True, use_reloader=False)
