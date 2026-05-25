# Second Brain

Aplicacao com frontend em React/Vite e backend Flask usado como API.

## Banco de dados

Crie a base MySQL executando:

```powershell
mysql -u root -p < database\db_second_brain.sql
```

Depois configure `backend/.env` com a URL do seu MySQL:

```env
DATABASE_URL=mysql+pymysql://root:sua_senha@localhost/db_second_brain
```

## Backend

```powershell
cd backend
pip install -r requirements.txt
python app.py
```

API local:

```txt
http://127.0.0.1:5000/api
```

Health check:

```txt
http://127.0.0.1:5000/api/health
```

## Frontend

```powershell
cd frontend
npm install
npm run dev -- --host 127.0.0.1
```

Aplicacao local:

```txt
http://127.0.0.1:5173
```

O frontend usa `VITE_API_URL`, com valor padrao `http://127.0.0.1:5000/api`.
