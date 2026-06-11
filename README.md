# Second Brain

## Resumo

O projeto **Second Brain** e uma aplicacao web desenvolvida para apoiar a
organizacao pessoal de informacoes por meio de anotacoes, pastas hierarquicas e
planilhas integradas. A proposta central e oferecer um ambiente simples para
registro, recuperacao e manipulacao de conhecimento, reunindo recursos de editor
de texto rico, gerenciamento de arquivos logicos e estrutura tabular com
importacao e exportacao em CSV.

Do ponto de vista academico, o sistema representa uma aplicacao full-stack com
separacao entre frontend, backend e persistencia relacional. O frontend e
responsavel pela experiencia de usuario, enquanto o backend concentra regras de
autenticacao, validacao, autorizacao por usuario e gravacao dos dados no banco
MySQL.

## Objetivo

Desenvolver uma plataforma web para gerenciamento de anotacoes e planilhas, permitindo ao usuario organizar informacoes pessoais em uma base persistente e estruturada.

## Tecnologias utilizadas

### Frontend

- React
- Vite
- Tailwind CSS
- TipTap
- Lucide React

### Backend

- Python
- Flask
- Flask-CORS
- Flask-SQLAlchemy
- PyMySQL
- python-dotenv

### Banco de dados

- MySQL

## Arquitetura do projeto

```text
second-brain/
├── backend/
│   ├── app.py
│   ├── database.py
│   ├── models.py
│   ├── routes.py
│   ├── requirements.txt
│   └── .env.example
├── database/
│   └── db_second_brain.sql
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── services/
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

## Modelo de dados

O banco de dados foi modelado com tabelas relacionais para representar usuarios, pastas, anotacoes e planilhas.

Principais entidades:

- `USUARIOS`: armazena dados de acesso e identificacao do usuario.
- `PASTAS`: organiza itens por agrupamentos hierarquicos.
- `ANOTACOES`: armazena titulo e conteudo textual das notas.
- `PLANILHAS`: representa uma planilha pertencente a um usuario.
- `PLANILHA_COLUNAS`: define as colunas, ordem e tipo de dado.
- `PLANILHA_LINHAS`: armazena os valores das linhas em estrutura JSON textual.

## Funcionalidades

### Usuarios

- Cadastro de usuario.
- Login com emissao de token.
- Protecao das rotas por autenticacao.

### Pastas

- Criacao de pastas.
- Renomeacao.
- Exclusao com realocacao de itens.
- Associacao de anotacoes e planilhas.

### Anotacoes

- Criacao de anotacoes.
- Edicao com editor de texto rico.
- Salvamento manual e automatico.
- Busca por titulo e conteudo.
- Exclusao.

### Planilhas

- Criacao de planilhas.
- Inclusao e exclusao de linhas.
- Inclusao, renomeacao e exclusao de colunas.
- Definicao de tipo da coluna:
  - texto
  - numero
  - data
- Validacao e normalizacao de valores numericos.
- Importacao de arquivos CSV.
- Exportacao de planilhas para CSV.

## Requisitos

Antes de executar o projeto, e necessario ter instalado:

- Python 3.11 ou superior
- Node.js 20 ou superior
- npm
- MySQL Server

## Configuracao do banco de dados

1. Crie o banco e as tabelas executando o script:

```sql
database/db_second_brain.sql
```

2. Verifique se o banco `db_second_brain` foi criado corretamente.

3. Configure a conexao no arquivo `backend/.env`.

## Variaveis de ambiente

O arquivo real de ambiente deve ficar em:

```text
backend/.env
```

Esse arquivo nao deve ser versionado. Para configurar o ambiente local, copie o
arquivo de exemplo:

```bash
copy backend\.env.example backend\.env
```

Variaveis utilizadas:

```env
DATABASE_URL=mysql+pymysql://usuario:senha@localhost/db_second_brain
SECRET_KEY=chave-secreta-local
SESSION_TOKEN_MAX_AGE=86400
```

Observacao: `SECRET_KEY` deve ser alterada em ambientes reais, pois e utilizada na assinatura dos tokens de sessao.

## Execucao do backend

Acesse a pasta do backend:

```bash
cd backend
```

Instale as dependencias:

```bash
pip install -r requirements.txt
```

Execute a API:

```bash
python app.py
```

Por padrao, a API ficara disponivel em:

```text
http://127.0.0.1:5000
```

## Execucao do frontend

Acesse a pasta do frontend:

```bash
cd frontend
```

Instale as dependencias:

```bash
npm install
```

Execute o servidor de desenvolvimento:

```bash
npm run dev
```

O frontend ficara disponivel em:

```text
http://localhost:5173
```

Durante o desenvolvimento, as requisicoes para `/api` sao redirecionadas pelo proxy do Vite para o backend Flask.

## Rotas principais da API

### Autenticacao

- `POST /api/usuarios`
- `POST /api/login`

### Pastas

- `GET /api/pastas`
- `POST /api/pastas`
- `PUT /api/pastas/<id>`
- `DELETE /api/pastas/<id>`

### Anotacoes

- `GET /api/anotacoes`
- `POST /api/anotacoes`
- `PUT /api/anotacoes/<id>`
- `DELETE /api/anotacoes/<id>`

### Planilhas

- `GET /api/planilhas`
- `POST /api/planilhas`
- `GET /api/planilhas/<id>`
- `PUT /api/planilhas/<id>`
- `DELETE /api/planilhas/<id>`
- `POST /api/planilhas/importar`
- `GET /api/planilhas/<id>/exportar`

### Colunas de planilha

- `POST /api/planilhas/<id>/colunas`
- `PUT /api/planilhas/<id>/colunas/<id_coluna>`
- `DELETE /api/planilhas/<id>/colunas/<id_coluna>`

### Linhas de planilha

- `POST /api/planilhas/<id>/linhas`
- `PUT /api/planilhas/<id>/linhas/<id_linha>`
- `DELETE /api/planilhas/<id>/linhas/<id_linha>`

## Importacao e exportacao de CSV

A importacao de CSV cria uma nova planilha no banco de dados. A primeira linha
do arquivo e interpretada como cabecalho. As linhas seguintes sao persistidas
como dados da planilha.

Durante a importacao, o sistema tenta inferir os tipos das colunas:

- datas em formatos comuns sao salvas como `data`;
- valores numericos sao salvos como `numero`;
- demais conteudos sao salvos como `texto`.

A exportacao gera um arquivo CSV separado por ponto e virgula, compatibilidade
adequada para ferramentas como Excel e LibreOffice em configuracoes regionais
brasileiras.

## Validacao do projeto

Comandos utilizados para verificacao:

```bash
npm run lint
npm run build
python -B -c "from app import app; print(app.name)"
```

## Controle de versao

O arquivo `.gitignore` da raiz ignora dependencias, caches, builds, arquivos de
ambiente reais, logs e bancos locais. O arquivo `backend/.env.example` permanece
versionavel para documentar as variaveis esperadas sem expor credenciais.

## Possiveis melhorias futuras

- Exportacao em formato XLSX.
- Importacao com pre-visualizacao antes de gravar no banco.
- Graficos gerados a partir dos dados da planilha.
- Testes automatizados para rotas e componentes.
- Controle de permissao mais granular.
- Paginacao para grandes volumes de anotacoes e linhas de planilha.

## Consideracoes finais

O Second Brain demonstra a integracao entre interface web, API REST e banco de
dados relacional para resolver um problema pratico de organizacao pessoal de
informacoes. A solucao contempla conceitos importantes de desenvolvimento
full-stack, como persistencia, autenticacao, modularizacao, validacao de dados,
consumo de API e separacao de responsabilidades entre cliente e servidor.
