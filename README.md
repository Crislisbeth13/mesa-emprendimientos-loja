# Aplicativo Web de Gestión — Mesa de Emprendimientos de la Ciudad de Loja

Stack tecnológico: **React 18 (Vite)** + **Python (FastAPI + SQLAlchemy + JWT/bcrypt)** + **MySQL 8.0**.

## 1. Conectar con tu MySQL local (`MySQL80`)
1. Abre `backend/.env` y coloca la contraseña de tu usuario `root` de MySQL:
   ```env
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=TU_CONTRASENA_MYSQL
   DB_NAME=mesa_emprendimientos_loja
   ```
2. Al iniciar el backend, la base `mesa_emprendimientos_loja` y las 8 tablas se crean y poblan automáticamente (también tienes `database/schema.sql` y `database/seed.sql` listos para importar en MySQL Workbench).

## 2. Levantar Backend (Python FastAPI)
```powershell
cd c:\Users\crore\Desktop\Articulo\mesa-emprendimientos-web\backend
python -m uvicorn app.main:app --reload --port 8000
```
- Documentación interactiva Swagger: `http://127.0.0.1:8000/docs`

## 3. Levantar Frontend (React + Vite)
```powershell
cd c:\Users\crore\Desktop\Articulo\mesa-emprendimientos-web\frontend
npm run dev
```
- Aplicativo Web: `http://localhost:5173`

## 4. Cuentas Demo para Presentación
| Rol | Correo | Contraseña |
| :--- | :--- | :--- |
| **Administrador Mesa** | `admin@mesaloja.ec` | `AdminLoja2026!` |
| **Emprendedor Aprobado** | `cafe@vilcabamba.ec` | `Emprende2026!` |
| **Emprendedor Pendiente** | `ceramica@sansebastian.ec` | `Emprende2026!` |
