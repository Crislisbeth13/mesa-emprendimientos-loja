# Guía de Despliegue 100 % Gratis (Sin Tarjeta · Sin Perder Datos ni Fotos)

Esta guía publica tu plataforma **Mesa de Emprendimientos de la Ciudad de Loja** en internet **24/7**, usando tu cuenta de GitHub **`Crislisbeth13`**, con **HTTPS seguro**, **MySQL persistente** y **fotografías guardadas permanentemente en MySQL** (no se borran nunca al reiniciar).

---

## Paso 1: Subir el proyecto a tu GitHub (`Crislisbeth13`) — 1 minuto
1. En tu GitHub (`https://github.com/new`), crea un repositorio nuevo llamado:
   **`mesa-emprendimientos-loja`** (puede ser *Public* o *Private*, **NO marques** README ni .gitignore porque ya los tiene tu carpeta).
2. En PowerShell de tu computadora, ejecuta:
   ```powershell
   Set-Location c:\Users\crore\Desktop\Articulo\mesa-emprendimientos-web
   git init
   git add .
   git commit -m "Aplicativo web Mesa de Emprendimientos de Loja - produccion"
   git branch -M main
   git remote add origin https://github.com/Crislisbeth13/mesa-emprendimientos-loja.git
   git push -u origin main
   ```
   *(El archivo `.gitignore` ya protege tu `backend/.env` para que tus contraseñas nunca se suban a GitHub).*

---

## Paso 2: Crear tu Base de Datos MySQL Gratis (Aiven, sin tarjeta) — 2 minutos
1. Entra a **[https://aiven.io/](https://aiven.io/)** → **Start for free** → inicia sesión con **GitHub** o **Google**.
2. Clic en **Create service** → elige **MySQL** → selecciona el plan **Free** (región **DigitalOcean / AWS US East** o la más cercana gratuita) → **Create free service**.
3. Espera 1–2 minutos a que diga **Running** y copia estos **5 datos** de la pestaña *Overview*:
   - `Host` → (para `DB_HOST`)
   - `Port` → (para `DB_PORT`, ej. `12345`)
   - `User` → (para `DB_USER`, ej. `avnadmin`)
   - `Password` → (para `DB_PASSWORD`)
   - `Database name` → (para `DB_NAME`, normalmente `defaultdb`)

*(La base queda **100 % limpia**: al encender el backend crea automáticamente las tablas, los 3 roles, las 6 categorías y tu Administrador oficial `mesaemprendimientosloja@gmail.com`).*

---

## Paso 3: Publicar el Backend FastAPI Gratis en Render — 2 minutos
1. Entra a **[https://render.com/](https://render.com/)** → inicia sesión con tu **GitHub (`Crislisbeth13`)**.
2. Clic en **New +** → **Web Service** → elige tu repositorio **`mesa-emprendimientos-loja`**.
3. Configura:
   - **Name:** `mesa-emprendimientos-loja-api`
   - **Root Directory:** `backend`
   - **Runtime:** `Python 3`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Instance Type:** **Free ($0/month)**
4. En **Environment Variables** agrega estas variables:
   - `DB_HOST` = *(Host de Aiven)*
   - `DB_PORT` = *(Port de Aiven)*
   - `DB_USER` = *(User de Aiven)*
   - `DB_PASSWORD` = *(Password de Aiven)*
   - `DB_NAME` = `defaultdb` *(o el Database name de Aiven)*
   - `DB_SSL` = `true`
   - `USE_SQLITE_FALLBACK` = `false`
   - `JWT_SECRET` = *(cualquier texto largo aleatorio, ej. `MesaLoja2026ClaveSeguraProduccionJWT!`)*
   - `ADMIN_EMAILS` = `mesaemprendimientosloja@gmail.com`
   - `GOOGLE_CLIENT_ID` = `619069910826-1o76ijq8gp412riite3usqul07hj58nn.apps.googleusercontent.com`
   - `SMTP_HOST` = `smtp.gmail.com`
   - `SMTP_PORT` = `587`
   - `SMTP_USER` = `mesaemprendimientosloja@gmail.com`
   - `SMTP_PASSWORD` = *(tu clave de aplicación de 16 letras de `backend/.env`)*
   - `CORS_ORIGINS` = `https://mesa-emprendimientos-loja.vercel.app` *(la actualizarás con tu URL exacta de Vercel en el Paso 4)*
5. Pulsa **Create Web Service**. Cuando diga **Live**, copia tu URL del backend (ejemplo: `https://mesa-emprendimientos-loja-api.onrender.com`).

---

## Paso 4: Publicar el Frontend React Gratis en Vercel — 1 minuto
1. Entra a **[https://vercel.com/](https://vercel.com/)** → inicia sesión con **GitHub (`Crislisbeth13`)**.
2. Clic en **Add New → Project** → importa **`mesa-emprendimientos-loja`**.
3. Configura únicamente:
   - **Root Directory:** haz clic en *Edit* y selecciona **`frontend`**
   - **Framework Preset:** `Vite` (se detecta solo)
   - **Environment Variables:** agrega **1 sola variable**:
     - `VITE_API_URL` = `https://mesa-emprendimientos-loja-api.onrender.com` *(tu URL exacta de Render, sin `/` al final)*
4. Pulsa **Deploy**. En 40 segundos tendrás tu enlace definitivo HTTPS (ejemplo: **`https://mesa-emprendimientos-loja.vercel.app`**).
5. Si tu URL de Vercel tiene un nombre distinto, actualiza `CORS_ORIGINS` en Render con esa URL exacta (sin `/` al final).

---

## Paso 5: Autorizar tu enlace definitivo en Google Cloud Console (1 sola vez)
1. Entra a **[Google Cloud Console → APIs y servicios → Credenciales](https://console.cloud.google.com/apis/credentials)** → abre tu ID de cliente OAuth 2.0.
2. En **Orígenes de JavaScript autorizados**, agrega tu enlace definitivo de Vercel:
   - `https://mesa-emprendimientos-loja.vercel.app` *(sin `/` al final)*
3. Guarda cambios.
4. En **Pantalla de consentimiento de OAuth**, verifica que el estado sea **En producción** (para que cualquier cuenta Gmail pueda iniciar sesión).

---

## ¡Listo para todos!
Tu plataforma queda en línea **gratis, sin tarjeta, con HTTPS, base de datos MySQL limpia y fotos persistentes en MySQL**, lista para compartirla con los **30 emprendedores de Loja**, los ciudadanos y tu tutor desde cualquier teléfono o computadora.
