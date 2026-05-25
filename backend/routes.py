from datetime import datetime

from flask import Blueprint, current_app, g, request
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from werkzeug.security import check_password_hash, generate_password_hash

from database import db
from models import Anotacao, Pasta, Planilha, Usuario


api = Blueprint("api", __name__)

def get_current_user_id():
    return g.current_user_id


def get_token_serializer():
    return URLSafeTimedSerializer(
        current_app.config["SECRET_KEY"],
        salt="second-brain-auth",
    )


def create_session_token(usuario):
    return get_token_serializer().dumps({"id": usuario.id_usuario})


def get_bearer_token():
    authorization = request.headers.get("Authorization", "")

    if authorization.startswith("Bearer "):
        return authorization.removeprefix("Bearer ").strip()

    return None


def get_json_data():
    return request.get_json(silent=True) or {}


def error_response(message, status_code=400):
    return {"error": message}, status_code


def pasta_pertence_ao_usuario(id_pasta, id_usuario):
    if not id_pasta:
        return True

    return (
        Pasta.query.filter_by(id_pasta=id_pasta, id_usuario=id_usuario).first()
        is not None
    )


@api.before_request
def autenticar_requisicao():
    rotas_publicas = {"api.health", "api.login", "api.criar_usuario"}

    if request.method == "OPTIONS" or request.endpoint in rotas_publicas:
        return None

    token = get_bearer_token()
    if not token:
        return error_response("Sessao expirada. Faca login novamente.", 401)

    try:
        dados_token = get_token_serializer().loads(
            token,
            max_age=current_app.config["SESSION_TOKEN_MAX_AGE"],
        )
    except SignatureExpired:
        return error_response("Sessao expirada. Faca login novamente.", 401)
    except BadSignature:
        return error_response("Sessao invalida. Faca login novamente.", 401)

    usuario = db.session.get(Usuario, dados_token.get("id"))
    if not usuario:
        return error_response("Usuario da sessao nao encontrado.", 401)

    g.current_user = usuario
    g.current_user_id = usuario.id_usuario

    return None


@api.errorhandler(IntegrityError)
def handle_integrity_error(error):
    db.session.rollback()
    return {
        "error": "Nao foi possivel salvar. Verifique usuario, pasta e dados obrigatorios."
    }, 400


@api.get("/health")
def health():
    return {"status": "ok"}


@api.post("/usuarios")
def criar_usuario():
    data = get_json_data()
    usuario = (data.get("usuario") or "").strip()
    senha = data.get("senha") or ""
    nome = (data.get("nome") or "").strip()

    if not usuario or not senha:
        return error_response("Usuario e senha sao obrigatorios.")

    usuario_existente = Usuario.query.filter_by(usuario=usuario).first()
    if usuario_existente:
        return error_response("Usuario ja cadastrado.", 409)

    novo_usuario = Usuario(
        usuario=usuario,
        nome=nome or usuario,
        senha=generate_password_hash(senha),
    )

    db.session.add(novo_usuario)
    db.session.commit()

    return novo_usuario.to_dict(), 201


@api.post("/login")
def login():
    data = get_json_data()
    usuario = (data.get("usuario") or "").strip()
    senha = data.get("senha") or ""

    usuario_encontrado = Usuario.query.filter_by(usuario=usuario).first()
    if not usuario_encontrado:
        return error_response("Credenciais invalidas.", 401)

    senha_cadastrada = usuario_encontrado.senha or ""
    senha_valida = check_password_hash(senha_cadastrada, senha)

    if not senha_valida and senha_cadastrada == senha:
        senha_valida = True

    if not senha_valida:
        return error_response("Credenciais invalidas.", 401)

    return {
        "usuario": usuario_encontrado.to_dict(),
        "token": create_session_token(usuario_encontrado),
    }


@api.get("/pastas")
def listar_pastas():
    id_usuario = get_current_user_id()
    pastas = (
        Pasta.query.filter_by(id_usuario=id_usuario)
        .order_by(Pasta.descricao.asc())
        .all()
    )
    return [pasta.to_dict() for pasta in pastas]


@api.post("/pastas")
def criar_pasta():
    data = get_json_data()
    descricao = (data.get("descricao") or "").strip()
    id_usuario = get_current_user_id()
    id_pasta_originaria = data.get("id_pasta_originaria")

    if not descricao:
        return error_response("Descricao da pasta e obrigatoria.")

    if not pasta_pertence_ao_usuario(id_pasta_originaria, id_usuario):
        return error_response("Pasta originaria nao encontrada.", 404)

    pasta = Pasta(
        descricao=descricao,
        data_criacao=datetime.now(),
        id_pasta_originaria=id_pasta_originaria,
        id_usuario=id_usuario,
    )

    db.session.add(pasta)
    db.session.commit()

    return pasta.to_dict(), 201


@api.put("/pastas/<int:id_pasta>")
def atualizar_pasta(id_pasta):
    pasta = Pasta.query.filter_by(
        id_pasta=id_pasta,
        id_usuario=get_current_user_id(),
    ).first_or_404()
    data = get_json_data()
    descricao = (data.get("descricao") or "").strip()

    if not descricao:
        return error_response("Descricao da pasta e obrigatoria.")

    pasta.descricao = descricao
    db.session.commit()

    return pasta.to_dict()


@api.delete("/pastas/<int:id_pasta>")
def excluir_pasta(id_pasta):
    id_usuario = get_current_user_id()
    mover_itens = request.args.get("mover_itens") == "true"
    pasta = Pasta.query.filter_by(
        id_pasta=id_pasta,
        id_usuario=id_usuario,
    ).first_or_404()

    possui_anotacoes = Anotacao.query.filter_by(
        id_pasta=id_pasta,
        id_usuario=id_usuario,
    ).first()
    possui_planilhas = Planilha.query.filter_by(
        id_pasta=id_pasta,
        id_usuario=id_usuario,
    ).first()

    if (possui_anotacoes or possui_planilhas) and not mover_itens:
        return error_response(
            "A pasta possui itens vinculados. Confirme para mover os itens para Sem pasta.",
            409,
        )

    if mover_itens:
        Anotacao.query.filter_by(id_pasta=id_pasta, id_usuario=id_usuario).update(
            {"id_pasta": None}
        )
        Planilha.query.filter_by(id_pasta=id_pasta, id_usuario=id_usuario).update(
            {"id_pasta": None}
        )
        Pasta.query.filter_by(
            id_pasta_originaria=id_pasta,
            id_usuario=id_usuario,
        ).update({"id_pasta_originaria": None})

    db.session.delete(pasta)
    db.session.commit()

    return "", 204


@api.get("/anotacoes")
def listar_anotacoes():
    id_usuario = get_current_user_id()
    termo = (request.args.get("q") or "").strip()
    id_pasta = request.args.get("id_pasta", type=int)

    query = Anotacao.query.filter_by(id_usuario=id_usuario)

    if id_pasta:
        query = query.filter_by(id_pasta=id_pasta)

    if termo:
        busca = f"%{termo}%"
        query = query.filter(
            or_(
                Anotacao.titulo.like(busca),
                Anotacao.conteudo.like(busca),
            )
        )

    anotacoes = query.order_by(Anotacao.data_criacao.desc()).all()
    return [anotacao.to_dict() for anotacao in anotacoes]


@api.post("/anotacoes")
def criar_anotacao():
    data = get_json_data()
    titulo = (data.get("titulo") or "").strip()
    id_usuario = get_current_user_id()
    id_pasta = data.get("id_pasta")

    if not titulo:
        return error_response("Titulo da anotacao e obrigatorio.")

    if not pasta_pertence_ao_usuario(id_pasta, id_usuario):
        return error_response("Pasta nao encontrada.", 404)

    anotacao = Anotacao(
        titulo=titulo,
        conteudo=data.get("conteudo") or "",
        data_criacao=datetime.now(),
        id_pasta=id_pasta,
        id_usuario=id_usuario,
    )

    db.session.add(anotacao)
    db.session.commit()

    return anotacao.to_dict(), 201


@api.get("/anotacoes/<int:id_nota>")
def buscar_anotacao(id_nota):
    anotacao = Anotacao.query.filter_by(
        id_nota=id_nota,
        id_usuario=get_current_user_id(),
    ).first_or_404()
    return anotacao.to_dict()


@api.put("/anotacoes/<int:id_nota>")
def atualizar_anotacao(id_nota):
    anotacao = Anotacao.query.filter_by(
        id_nota=id_nota,
        id_usuario=get_current_user_id(),
    ).first_or_404()
    data = get_json_data()

    if "titulo" in data:
        titulo = (data.get("titulo") or "").strip()
        if not titulo:
            return error_response("Titulo da anotacao e obrigatorio.")
        anotacao.titulo = titulo

    if "conteudo" in data:
        anotacao.conteudo = data.get("conteudo") or ""

    if "id_pasta" in data:
        id_pasta = data.get("id_pasta")
        if not pasta_pertence_ao_usuario(id_pasta, get_current_user_id()):
            return error_response("Pasta nao encontrada.", 404)
        anotacao.id_pasta = id_pasta

    db.session.commit()

    return anotacao.to_dict()


@api.delete("/anotacoes/<int:id_nota>")
def excluir_anotacao(id_nota):
    anotacao = Anotacao.query.filter_by(
        id_nota=id_nota,
        id_usuario=get_current_user_id(),
    ).first_or_404()

    db.session.delete(anotacao)
    db.session.commit()

    return "", 204


@api.get("/planilhas")
def listar_planilhas():
    planilhas = (
        Planilha.query.filter_by(id_usuario=get_current_user_id())
        .order_by(Planilha.data_criacao.desc())
        .all()
    )
    return [planilha.to_dict() for planilha in planilhas]


@api.post("/planilhas")
def criar_planilha():
    data = get_json_data()
    descricao = (data.get("descricao") or "").strip()
    id_usuario = get_current_user_id()
    id_pasta = data.get("id_pasta")

    if not descricao:
        return error_response("Descricao da planilha e obrigatoria.")

    if not pasta_pertence_ao_usuario(id_pasta, id_usuario):
        return error_response("Pasta nao encontrada.", 404)

    planilha = Planilha(
        descricao=descricao,
        data_criacao=datetime.now(),
        id_pasta=id_pasta,
        id_usuario=id_usuario,
    )

    db.session.add(planilha)
    db.session.commit()

    return planilha.to_dict(), 201


@api.put("/planilhas/<int:id_planilha>")
def atualizar_planilha(id_planilha):
    planilha = Planilha.query.filter_by(
        id_planilha=id_planilha,
        id_usuario=get_current_user_id(),
    ).first_or_404()
    data = get_json_data()
    descricao = (data.get("descricao") or "").strip()

    if not descricao:
        return error_response("Descricao da planilha e obrigatoria.")

    planilha.descricao = descricao

    if "id_pasta" in data:
        id_pasta = data.get("id_pasta")
        if not pasta_pertence_ao_usuario(id_pasta, get_current_user_id()):
            return error_response("Pasta nao encontrada.", 404)
        planilha.id_pasta = id_pasta

    db.session.commit()

    return planilha.to_dict()


@api.delete("/planilhas/<int:id_planilha>")
def excluir_planilha(id_planilha):
    planilha = Planilha.query.filter_by(
        id_planilha=id_planilha,
        id_usuario=get_current_user_id(),
    ).first_or_404()

    db.session.delete(planilha)
    db.session.commit()

    return "", 204
