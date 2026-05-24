from flask import Blueprint, jsonify, request
from mysql.connector import Error

from database import get_cursor


api = Blueprint("api", __name__, url_prefix="/api")
DEFAULT_USER_ID = 1


def ensure_default_user(cursor):
    cursor.execute("SELECT ID_USUARIO FROM USUARIOS WHERE ID_USUARIO = %s", (DEFAULT_USER_ID,))
    if cursor.fetchone():
        return

    cursor.execute(
        """
        INSERT INTO USUARIOS (ID_USUARIO, USUARIO, NOME, SENHA)
        VALUES (%s, %s, %s, %s)
        """,
        (DEFAULT_USER_ID, "admin", "Usuario Padrao", "admin"),
    )


def serialize_date(row):
    if row and row.get("DATA_CRIACAO"):
        row["DATA_CRIACAO"] = row["DATA_CRIACAO"].isoformat()
    return row


def get_json():
    return request.get_json(silent=True) or {}


@api.errorhandler(Error)
def handle_database_error(error):
    return jsonify({"error": "Erro ao acessar o banco de dados.", "details": str(error)}), 500


@api.get("/health")
def health():
    return jsonify({"status": "ok", "database": "db_second_brain"})


@api.get("/notes")
def list_notes():
    with get_cursor() as cursor:
        cursor.execute(
            """
            SELECT ID_NOTA, DATA_CRIACAO, ID_PASTA, TITULO, CONTEUDO, ID_USUARIO
            FROM ANOTACOES
            WHERE ID_USUARIO = %s
            ORDER BY DATA_CRIACAO DESC, ID_NOTA DESC
            """,
            (DEFAULT_USER_ID,),
        )
        notes = [serialize_date(note) for note in cursor.fetchall()]

    return jsonify(notes)


@api.post("/notes")
def create_note():
    data = get_json()
    title = (data.get("titulo") or "Nova nota")[:30]
    content = data.get("conteudo") or ""
    folder_id = data.get("id_pasta")

    with get_cursor() as cursor:
        ensure_default_user(cursor)
        cursor.execute(
            """
            INSERT INTO ANOTACOES (DATA_CRIACAO, ID_PASTA, TITULO, CONTEUDO, ID_USUARIO)
            VALUES (NOW(), %s, %s, %s, %s)
            """,
            (folder_id, title, content, DEFAULT_USER_ID),
        )
        note_id = cursor.lastrowid
        cursor.execute(
            """
            SELECT ID_NOTA, DATA_CRIACAO, ID_PASTA, TITULO, CONTEUDO, ID_USUARIO
            FROM ANOTACOES
            WHERE ID_NOTA = %s
            """,
            (note_id,),
        )
        note = serialize_date(cursor.fetchone())

    return jsonify(note), 201


@api.get("/notes/<int:note_id>")
def get_note(note_id):
    with get_cursor() as cursor:
        cursor.execute(
            """
            SELECT ID_NOTA, DATA_CRIACAO, ID_PASTA, TITULO, CONTEUDO, ID_USUARIO
            FROM ANOTACOES
            WHERE ID_NOTA = %s AND ID_USUARIO = %s
            """,
            (note_id, DEFAULT_USER_ID),
        )
        note = cursor.fetchone()

    if not note:
        return jsonify({"error": "Nota nao encontrada."}), 404

    return jsonify(serialize_date(note))


@api.patch("/notes/<int:note_id>")
def update_note(note_id):
    data = get_json()
    fields = []
    params = []

    if "titulo" in data:
        fields.append("TITULO = %s")
        params.append((data.get("titulo") or "Sem titulo")[:30])
    if "conteudo" in data:
        fields.append("CONTEUDO = %s")
        params.append(data.get("conteudo") or "")
    if "id_pasta" in data:
        fields.append("ID_PASTA = %s")
        params.append(data.get("id_pasta"))

    if not fields:
        return jsonify({"error": "Nenhum campo para atualizar."}), 400

    params.extend([note_id, DEFAULT_USER_ID])

    with get_cursor() as cursor:
        cursor.execute(
            f"""
            UPDATE ANOTACOES
            SET {", ".join(fields)}
            WHERE ID_NOTA = %s AND ID_USUARIO = %s
            """,
            tuple(params),
        )
        if cursor.rowcount == 0:
            return jsonify({"error": "Nota nao encontrada."}), 404

        cursor.execute(
            """
            SELECT ID_NOTA, DATA_CRIACAO, ID_PASTA, TITULO, CONTEUDO, ID_USUARIO
            FROM ANOTACOES
            WHERE ID_NOTA = %s
            """,
            (note_id,),
        )
        note = serialize_date(cursor.fetchone())

    return jsonify(note)


@api.delete("/notes/<int:note_id>")
def delete_note(note_id):
    with get_cursor() as cursor:
        cursor.execute(
            "DELETE FROM ANOTACOES WHERE ID_NOTA = %s AND ID_USUARIO = %s",
            (note_id, DEFAULT_USER_ID),
        )
        if cursor.rowcount == 0:
            return jsonify({"error": "Nota nao encontrada."}), 404

    return "", 204


@api.get("/folders")
def list_folders():
    with get_cursor() as cursor:
        cursor.execute(
            """
            SELECT ID_PASTA, DESCRICAO, DATA_CRIACAO, ID_PASTA_ORIGINARIA, ID_USUARIO
            FROM PASTAS
            WHERE ID_USUARIO = %s
            ORDER BY DATA_CRIACAO DESC, ID_PASTA DESC
            """,
            (DEFAULT_USER_ID,),
        )
        folders = [serialize_date(folder) for folder in cursor.fetchall()]

    return jsonify(folders)


@api.post("/folders")
def create_folder():
    data = get_json()
    description = (data.get("descricao") or "Nova pasta")[:20]
    origin_folder_id = data.get("id_pasta_originaria", 0)

    with get_cursor() as cursor:
        ensure_default_user(cursor)
        cursor.execute(
            """
            INSERT INTO PASTAS (DESCRICAO, DATA_CRIACAO, ID_PASTA_ORIGINARIA, ID_USUARIO)
            VALUES (%s, NOW(), %s, %s)
            """,
            (description, origin_folder_id, DEFAULT_USER_ID),
        )
        folder_id = cursor.lastrowid
        cursor.execute(
            """
            SELECT ID_PASTA, DESCRICAO, DATA_CRIACAO, ID_PASTA_ORIGINARIA, ID_USUARIO
            FROM PASTAS
            WHERE ID_PASTA = %s
            """,
            (folder_id,),
        )
        folder = serialize_date(cursor.fetchone())

    return jsonify(folder), 201
