from database import db


class Usuario(db.Model):
    __tablename__ = "USUARIOS"

    id_usuario = db.Column("ID_USUARIO", db.Integer, primary_key=True)
    usuario = db.Column("USUARIO", db.String(30), nullable=False, unique=True)
    nome = db.Column("NOME", db.String(100), nullable=False)
    senha = db.Column("SENHA_HASH", db.String(255), nullable=False)

    pastas = db.relationship("Pasta", back_populates="usuario", lazy=True)
    anotacoes = db.relationship("Anotacao", back_populates="usuario", lazy=True)
    planilhas = db.relationship("Planilha", back_populates="usuario", lazy=True)

    def to_dict(self):
        return {
            "id": self.id_usuario,
            "usuario": self.usuario.strip() if self.usuario else None,
            "nome": self.nome,
        }


class Pasta(db.Model):
    __tablename__ = "PASTAS"

    id_pasta = db.Column("ID_PASTA", db.Integer, primary_key=True)
    descricao = db.Column("DESCRICAO", db.String(60), nullable=False)
    data_criacao = db.Column("DATA_CRIACAO", db.DateTime, nullable=False)
    id_pasta_originaria = db.Column("ID_PASTA_ORIGINARIA", db.Integer)
    id_usuario = db.Column(
        "ID_USUARIO",
        db.Integer,
        db.ForeignKey("USUARIOS.ID_USUARIO"),
        nullable=False,
    )

    usuario = db.relationship("Usuario", back_populates="pastas")
    anotacoes = db.relationship("Anotacao", back_populates="pasta", lazy=True)

    def to_dict(self):
        return {
            "id": self.id_pasta,
            "descricao": self.descricao.strip() if self.descricao else None,
            "data_criacao": self.data_criacao.isoformat()
            if self.data_criacao
            else None,
            "id_pasta_originaria": self.id_pasta_originaria,
            "id_usuario": self.id_usuario,
        }


class Anotacao(db.Model):
    __tablename__ = "ANOTACOES"

    id_nota = db.Column("ID_NOTA", db.Integer, primary_key=True)
    data_criacao = db.Column("DATA_CRIACAO", db.DateTime, nullable=False)
    id_pasta = db.Column(
        "ID_PASTA",
        db.Integer,
        db.ForeignKey("PASTAS.ID_PASTA"),
    )
    titulo = db.Column("TITULO", db.String(100), nullable=False)
    conteudo = db.Column("CONTEUDO", db.Text)
    id_usuario = db.Column(
        "ID_USUARIO",
        db.Integer,
        db.ForeignKey("USUARIOS.ID_USUARIO"),
        nullable=False,
    )

    pasta = db.relationship("Pasta", back_populates="anotacoes")
    usuario = db.relationship("Usuario", back_populates="anotacoes")

    def to_dict(self):
        return {
            "id": self.id_nota,
            "titulo": self.titulo.strip() if self.titulo else None,
            "conteudo": self.conteudo,
            "data_criacao": self.data_criacao.isoformat()
            if self.data_criacao
            else None,
            "id_pasta": self.id_pasta,
            "id_usuario": self.id_usuario,
        }


class Planilha(db.Model):
    __tablename__ = "PLANILHAS"

    id_planilha = db.Column("ID_PLANILHA", db.Integer, primary_key=True)
    data_criacao = db.Column("DATA_CRIACAO", db.DateTime)
    descricao = db.Column("DESCRICAO", db.String(100), nullable=False)
    id_pasta = db.Column(
        "ID_PASTA",
        db.Integer,
        db.ForeignKey("PASTAS.ID_PASTA"),
    )
    id_usuario = db.Column(
        "ID_USUARIO",
        db.Integer,
        db.ForeignKey("USUARIOS.ID_USUARIO"),
        nullable=False,
    )

    usuario = db.relationship("Usuario", back_populates="planilhas")

    def to_dict(self):
        return {
            "id": self.id_planilha,
            "descricao": self.descricao,
            "data_criacao": self.data_criacao.isoformat()
            if self.data_criacao
            else None,
            "id_pasta": self.id_pasta,
            "id_usuario": self.id_usuario,
        }
