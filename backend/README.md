# Backend

API Flask para o projeto Second Brain.

## Configuracao

Instale as dependencias:

```bash
pip install -r requirements.txt
```

Crie o banco com o arquivo `database/db_second_brain.sql` e configure as variaveis quando necessario:

```bash
set DB_HOST=localhost
set DB_PORT=3306
set DB_USER=root
set DB_PASSWORD=sua_senha
set DB_NAME=db_second_brain
```

Rode a API:

```bash
python app.py
```

A API ficara em `http://localhost:5000`.
