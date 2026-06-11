import csv
import io
import re
from datetime import datetime

from flask import Blueprint, Response, current_app, g, request
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from werkzeug.security import check_password_hash, generate_password_hash

from database import db
from models import (
    Anotacao,
    Pasta,
    Planilha,
    PlanilhaColuna,
    PlanilhaLinha,
    Usuario,
)


api = Blueprint("api", __name__)

DEFAULT_SPREADSHEET_COLUMNS = [
    ("Data", "data"),
    ("Descricao", "texto"),
    ("Valor", "numero"),
    ("Tipo", "texto"),
    ("Categoria", "texto"),
]
ALLOWED_SPREADSHEET_COLUMN_TYPES = {"texto", "numero", "data"}
DATE_FORMATS = ("%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y", "%m/%d/%Y")
CSV_DELIMITERS = ";,\t"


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


def get_spreadsheet_column_type(tipo):
    tipo_coluna = (tipo or "texto").strip().lower()

    if tipo_coluna not in ALLOWED_SPREADSHEET_COLUMN_TYPES:
        return None

    return tipo_coluna


def sanitize_spreadsheet_number(value):
    if value is None:
        return ""

    raw_value = str(value)
    decimal_value = (
        raw_value.replace(".", "") if "," in raw_value else raw_value.replace(".", ",")
    )
    is_negative = decimal_value.lstrip().startswith("-")
    sanitized_value = "".join(
        char for char in decimal_value if char.isdigit() or char == ","
    )
    integer_part, *decimal_parts = sanitized_value.split(",")
    decimal_part = "".join(decimal_parts)

    return (
        f"{'-' if is_negative else ''}{integer_part}"
        f"{',' + decimal_part if decimal_parts else ''}"
    )


def normalize_spreadsheet_row_data(planilha, dados):
    if not isinstance(dados, dict):
        return {}

    column_types = {
        str(coluna.id_coluna): coluna.tipo
        for coluna in planilha.colunas
    }

    return {
        str(column_id): sanitize_spreadsheet_number(value)
        if column_types.get(str(column_id)) == "numero"
        else value
        for column_id, value in dados.items()
    }


def parse_spreadsheet_date(value):
    value = str(value or "").strip()

    if not value:
        return None

    for date_format in DATE_FORMATS:
        try:
            return datetime.strptime(value, date_format).date().isoformat()
        except ValueError:
            continue

    return None


def is_spreadsheet_number(value):
    value = str(value or "").strip().replace(" ", "")

    if not value:
        return False

    return re.fullmatch(r"-?(\d+|\d{1,3}(\.\d{3})+)([,.]\d+)?", value) is not None


def infer_spreadsheet_column_type(values):
    non_empty_values = [str(value).strip() for value in values if str(value).strip()]

    if not non_empty_values:
        return "texto"

    if all(parse_spreadsheet_date(value) for value in non_empty_values):
        return "data"

    if all(is_spreadsheet_number(value) for value in non_empty_values):
        return "numero"

    return "texto"


def normalize_imported_spreadsheet_value(tipo, value):
    value = str(value or "").strip()

    if tipo == "data":
        return parse_spreadsheet_date(value) or value

    if tipo == "numero":
        return sanitize_spreadsheet_number(value)

    return value


def decode_csv_file(file_storage):
    content = file_storage.read()

    if not content:
        return None

    for encoding in ("utf-8-sig", "utf-8", "latin-1"):
        try:
            return content.decode(encoding)
        except UnicodeDecodeError:
            continue

    return None


def read_csv_rows(file_storage):
    content = decode_csv_file(file_storage)

    if content is None:
        return None

    sample = content[:4096]

    try:
        delimiter = csv.Sniffer().sniff(sample, delimiters=CSV_DELIMITERS).delimiter
    except csv.Error:
        delimiter = ";" if ";" in sample else ","

    try:
        reader = csv.reader(io.StringIO(content, newline=""), delimiter=delimiter)
        rows = [
            [str(cell or "").strip() for cell in row]
            for row in reader
        ]
    except csv.Error:
        return None

    return [row for row in rows if any(cell for cell in row)]


def get_imported_spreadsheet_title(file_storage):
    file_name = (file_storage.filename or "").rsplit("\\", 1)[-1].rsplit("/", 1)[-1]
    title = file_name.rsplit(".", 1)[0].strip()

    return (title or "Planilha importada")[:100]


def get_imported_column_titles(header_row, column_count):
    titles = []

    for index in range(column_count):
        title = (header_row[index] if index < len(header_row) else "").strip()
        titles.append((title or f"Coluna {index + 1}")[:80])

    return titles


def get_safe_csv_filename(descricao):
    filename = re.sub(r"[^A-Za-z0-9_-]+", "_", descricao or "planilha").strip("_")

    return f"{(filename or 'planilha')[:80]}.csv"


def pasta_pertence_ao_usuario(id_pasta, id_usuario):
    if not id_pasta:
        return True

    return (
        Pasta.query.filter_by(id_pasta=id_pasta, id_usuario=id_usuario).first()
        is not None
    )


def get_planilha_do_usuario(id_planilha):
    return Planilha.query.filter_by(
        id_planilha=id_planilha,
        id_usuario=get_current_user_id(),
    ).first_or_404()


def get_linha_da_planilha(planilha, id_linha):
    return PlanilhaLinha.query.filter_by(
        id_linha=id_linha,
        id_planilha=planilha.id_planilha,
    ).first_or_404()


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
    pastas = (
        Pasta.query.filter_by(id_usuario=get_current_user_id())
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
    pasta = Pasta.query.filter_by(id_pasta=id_pasta, id_usuario=id_usuario).first_or_404()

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
    termo = (request.args.get("q") or "").strip()
    id_pasta = request.args.get("id_pasta", type=int)
    query = Anotacao.query.filter_by(id_usuario=get_current_user_id())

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
    descricao = (data.get("descricao") or "").strip() or "Nova planilha"
    id_usuario = get_current_user_id()
    id_pasta = data.get("id_pasta")

    if not pasta_pertence_ao_usuario(id_pasta, id_usuario):
        return error_response("Pasta nao encontrada.", 404)

    planilha = Planilha(
        descricao=descricao,
        data_criacao=datetime.now(),
        id_pasta=id_pasta,
        id_usuario=id_usuario,
    )
    db.session.add(planilha)
    db.session.flush()

    for index, (titulo, tipo) in enumerate(DEFAULT_SPREADSHEET_COLUMNS):
        db.session.add(
            PlanilhaColuna(
                id_planilha=planilha.id_planilha,
                ordem=index,
                titulo=titulo,
                tipo=tipo,
            )
        )

    linha = PlanilhaLinha(id_planilha=planilha.id_planilha, ordem=0)
    linha.set_dados({})
    db.session.add(linha)
    db.session.commit()

    return planilha.to_dict(include_data=True), 201


@api.post("/planilhas/importar")
def importar_planilha_csv():
    arquivo = request.files.get("arquivo")
    id_usuario = get_current_user_id()
    id_pasta = request.form.get("id_pasta", type=int)

    if not arquivo:
        return error_response("Arquivo CSV e obrigatorio.")

    if not pasta_pertence_ao_usuario(id_pasta, id_usuario):
        return error_response("Pasta nao encontrada.", 404)

    rows = read_csv_rows(arquivo)

    if not rows:
        return error_response("O arquivo CSV esta vazio ou invalido.")

    header_row = rows[0]
    data_rows = rows[1:]
    column_count = max(len(row) for row in rows)

    if column_count == 0:
        return error_response("O arquivo CSV nao possui colunas.")

    column_titles = get_imported_column_titles(header_row, column_count)
    column_types = [
        infer_spreadsheet_column_type(
            row[index] if index < len(row) else ""
            for row in data_rows
        )
        for index in range(column_count)
    ]

    planilha = Planilha(
        descricao=get_imported_spreadsheet_title(arquivo),
        data_criacao=datetime.now(),
        id_pasta=id_pasta,
        id_usuario=id_usuario,
    )
    db.session.add(planilha)
    db.session.flush()

    colunas = []
    for index, title in enumerate(column_titles):
        coluna = PlanilhaColuna(
            id_planilha=planilha.id_planilha,
            ordem=index,
            titulo=title,
            tipo=column_types[index],
        )
        db.session.add(coluna)
        colunas.append(coluna)

    db.session.flush()

    if not data_rows:
        linha = PlanilhaLinha(id_planilha=planilha.id_planilha, ordem=0)
        linha.set_dados({})
        db.session.add(linha)

    for row_index, row in enumerate(data_rows):
        dados = {}

        for column_index, coluna in enumerate(colunas):
            value = row[column_index] if column_index < len(row) else ""
            dados[str(coluna.id_coluna)] = normalize_imported_spreadsheet_value(
                coluna.tipo,
                value,
            )

        linha = PlanilhaLinha(
            id_planilha=planilha.id_planilha,
            ordem=row_index,
        )
        linha.set_dados(dados)
        db.session.add(linha)

    db.session.commit()

    return planilha.to_dict(include_data=True), 201


@api.get("/planilhas/<int:id_planilha>")
def buscar_planilha(id_planilha):
    planilha = get_planilha_do_usuario(id_planilha)
    return planilha.to_dict(include_data=True)


@api.get("/planilhas/<int:id_planilha>/exportar")
def exportar_planilha_csv(id_planilha):
    planilha = get_planilha_do_usuario(id_planilha)
    output = io.StringIO()
    output.write("\ufeff")
    writer = csv.writer(output, delimiter=";", lineterminator="\n")
    colunas = planilha.colunas

    writer.writerow([coluna.titulo for coluna in colunas])

    for linha in planilha.linhas:
        dados = linha.dados
        writer.writerow([
            dados.get(str(coluna.id_coluna), "")
            for coluna in colunas
        ])

    response = Response(output.getvalue(), mimetype="text/csv; charset=utf-8")
    response.headers["Content-Disposition"] = (
        f'attachment; filename="{get_safe_csv_filename(planilha.descricao)}"'
    )

    return response


@api.put("/planilhas/<int:id_planilha>")
def atualizar_planilha(id_planilha):
    planilha = get_planilha_do_usuario(id_planilha)
    data = get_json_data()

    if "descricao" in data:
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

    return planilha.to_dict(include_data=True)


@api.delete("/planilhas/<int:id_planilha>")
def excluir_planilha(id_planilha):
    planilha = get_planilha_do_usuario(id_planilha)
    db.session.delete(planilha)
    db.session.commit()

    return "", 204


@api.post("/planilhas/<int:id_planilha>/colunas")
def criar_coluna_planilha(id_planilha):
    planilha = get_planilha_do_usuario(id_planilha)
    data = get_json_data()
    titulo = (data.get("titulo") or "Nova coluna").strip()
    tipo = get_spreadsheet_column_type(data.get("tipo"))
    ordem = len(planilha.colunas)

    if not tipo:
        return error_response("Tipo da coluna deve ser texto, numero ou data.")

    coluna = PlanilhaColuna(
        id_planilha=planilha.id_planilha,
        ordem=ordem,
        titulo=titulo,
        tipo=tipo,
    )
    db.session.add(coluna)
    db.session.commit()

    return coluna.to_dict(), 201


@api.put("/planilhas/<int:id_planilha>/colunas/<int:id_coluna>")
def atualizar_coluna_planilha(id_planilha, id_coluna):
    planilha = get_planilha_do_usuario(id_planilha)
    coluna = PlanilhaColuna.query.filter_by(
        id_coluna=id_coluna,
        id_planilha=planilha.id_planilha,
    ).first_or_404()
    data = get_json_data()

    if "titulo" in data:
        titulo = (data.get("titulo") or "").strip()
        if not titulo:
            return error_response("Titulo da coluna e obrigatorio.")
        coluna.titulo = titulo

    if "tipo" in data:
        tipo = get_spreadsheet_column_type(data.get("tipo"))
        if not tipo:
            return error_response("Tipo da coluna deve ser texto, numero ou data.")
        coluna.tipo = tipo

    db.session.commit()

    return coluna.to_dict()


@api.delete("/planilhas/<int:id_planilha>/colunas/<int:id_coluna>")
def excluir_coluna_planilha(id_planilha, id_coluna):
    planilha = get_planilha_do_usuario(id_planilha)
    coluna = PlanilhaColuna.query.filter_by(
        id_coluna=id_coluna,
        id_planilha=planilha.id_planilha,
    ).first_or_404()
    key = str(coluna.id_coluna)

    for linha in planilha.linhas:
        dados = linha.dados
        dados.pop(key, None)
        linha.set_dados(dados)

    db.session.delete(coluna)
    db.session.commit()

    return "", 204


@api.post("/planilhas/<int:id_planilha>/linhas")
def criar_linha_planilha(id_planilha):
    planilha = get_planilha_do_usuario(id_planilha)
    linha = PlanilhaLinha(
        id_planilha=planilha.id_planilha,
        ordem=len(planilha.linhas),
    )
    linha.set_dados(
        normalize_spreadsheet_row_data(
            planilha,
            get_json_data().get("dados") or {},
        )
    )
    db.session.add(linha)
    db.session.commit()

    return linha.to_dict(), 201


@api.put("/planilhas/<int:id_planilha>/linhas/<int:id_linha>")
def atualizar_linha_planilha(id_planilha, id_linha):
    planilha = get_planilha_do_usuario(id_planilha)
    linha = get_linha_da_planilha(planilha, id_linha)
    data = get_json_data()

    linha.set_dados(
        normalize_spreadsheet_row_data(
            planilha,
            data.get("dados") or {},
        )
    )

    if "ordem" in data:
        linha.ordem = data.get("ordem") or linha.ordem

    db.session.commit()

    return linha.to_dict()


@api.delete("/planilhas/<int:id_planilha>/linhas/<int:id_linha>")
def excluir_linha_planilha(id_planilha, id_linha):
    planilha = get_planilha_do_usuario(id_planilha)
    linha = get_linha_da_planilha(planilha, id_linha)
    db.session.delete(linha)
    db.session.commit()

    return "", 204
