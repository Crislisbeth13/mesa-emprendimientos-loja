# Plataforma Web — Mesa de Emprendimientos de la Ciudad de Loja

![React](https://img.shields.io/badge/Frontend-React%2018%20%2B%20Vite-007C9B?style=flat-square&logo=react)
![FastAPI](https://img.shields.io/badge/Backend-FastAPI%20%2B%20SQLAlchemy-009688?style=flat-square&logo=fastapi)
![MySQL](https://img.shields.io/badge/Database-MySQL%208.0-E86F15?style=flat-square&logo=mysql)
![Security](https://img.shields.io/badge/Security-OWASP%20Top%2010%20%2B%20LOPDP%20Ecuador-157347?style=flat-square)

Aplicativo web responsivo desarrollado como parte del proyecto de titulación **"Desarrollo de un aplicativo web para la Mesa de Emprendimientos de la Ciudad de Loja"** (Universidad Internacional del Ecuador — UIDE, Carrera de Ingeniería en Tecnologías de la Información).

---

## Objetivo
Centralizar el directorio comercial, el catálogo de productos, la geolocalización de emprendimientos y ferias ciudadanas, y la gestión administrativa de la **Mesa de Emprendimientos de la Ciudad de Loja**, fortaleciendo la visibilidad digital y el contacto directo con la ciudadanía sin intermediarios.

---

## Roles y Funcionalidades Principales (`RF-01` a `RF-12`)

### 1. Ciudadano (Acceso 100 % público sin cuenta ni login)
- Exploración del catálogo público con búsqueda y filtros por categoría, sector y precio máximo.
- Visualización de emprendimientos y ferias de Loja en **Google Maps** con botón *"Cómo llegar en Google Maps"*.
- Contacto directo por **WhatsApp** (PC y móvil) y llamada telefónica sin intermediarios.
- Guardado de emprendimientos **Favoritos** persistentes en el navegador (`localStorage`).

### 2. Emprendedor (Autogestión comercial)
- Registro con **mapa interactivo de Loja** (detección automática de ubicación/sector, clic o GPS) y aceptación expresa de la **LOPDP Ecuador**.
- Flujo de validación institucional (**plazo máximo: 3 días hábiles**): mientras está `Pendiente` se bloquea la subida de fotos/productos y se habilita automáticamente al ser aprobado.
- CRUD completo de productos con **subida real de fotografías** (JPG/PNG/WEBP ≤ 3 MB) almacenadas de forma persistente en **MySQL**.
- Inscripción a ferias y capacitaciones, edición de perfil comercial y correo electrónico, y **campana de notificaciones** en tiempo real.
- **Recuperación de contraseña** mediante código OTP de 6 dígitos enviado por **Gmail SMTP**.

### 3. Administrador Institucional (Coordinación de la Mesa)
- Acceso exclusivo mediante **Google OAuth 2.0** con el correo oficial autorizado (`ADMIN_EMAILS`).
- Panel en tiempo real (auto-actualización cada 12 s) + **campana de notificaciones** y alertas por Gmail ante nuevos registros pendientes.
- **Ficha completa del emprendimiento** con toda su información y productos subidos; aprobación, rechazo y suspensión con notificación automática por correo real.
- **Moderación de productos** (revisión de fotografía ampliada, ocultar/habilitar y eliminación con **motivo obligatorio** notificado al emprendedor).
- Gestión de ferias/eventos, CRUD de categorías, envío de notificaciones oficiales masivas o individuales y **exportación de reportes en CSV**.

---

## Seguridad y Protección de Datos (OWASP + LOPDP Ecuador)
- **Autenticación y RBAC:** Tokens JWT firmados, contraseñas cifradas con `bcrypt` (12 rondas), política de contraseñas seguras (OWASP ASVS / NIST SP 800-63B) y protección contra fuerza bruta (`HTTP 429`).
- **Cabeceras OWASP A05:** `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cache-Control: no-store` y CORS restringido.
- **Ley Orgánica de Protección de Datos Personales del Ecuador (LOPDP — R.O.S. 459):**
  - Consentimiento informado no premarcado con evidencia auditable en MySQL (fecha, IP y versión `LOPDP-v1.0`).
  - Página de **Política de Privacidad (`/privacidad`)** y ventana modal en el registro.
  - **Derechos ARCO+** activos en el perfil del emprendedor: descarga de datos personales en **JSON** (Arts. 13 y 17), edición directa (Art. 14) y eliminación definitiva de cuenta y datos (Art. 15).

---

## Arquitectura y Estructura del Repositorio

```text
mesa-emprendimientos-web/
├── backend/                 # API REST FastAPI + SQLAlchemy + MySQL 8.0 + Gmail SMTP + Google OAuth
│   ├── app/
│   │   ├── routers/         # auth, emprendimientos, productos, eventos, admin, favoritos
│   │   ├── models.py        # Esquema relacional normalizado (incluye imágenes persistentes en MySQL)
│   │   ├── security.py      # JWT, bcrypt, política OWASP de contraseñas y rate limiting
│   │   └── email_service.py # Envío real de correos vía Gmail STARTTLS
│   └── requirements.txt
├── frontend/                # SPA responsiva React 18 + Vite 6 + Lucide + Google Maps + Leaflet
│   ├── src/
│   │   ├── components/      # Navbar (con campana y menú móvil), Footer, ProductCard, MapaLoja, SelectorUbicacionMapa
│   │   ├── pages/           # Home, Catalogo, MapaFerias, Login, Registro, RecuperarPassword, Privacidad, Paneles
│   │   └── styles/          # theme.css (paleta oficial turquesa #007C9B y naranja #E86F15)
│   └── vercel.json
├── database/                # Scripts SQL de referencia
├── render.yaml              # Configuración de despliegue para Render (Backend)
└── GUIA_DESPLIEGUE_GRATIS_VERCEL_RENDER.md
```

---

## Ejecución Local

### 1. Backend (FastAPI + MySQL)
```powershell
cd backend
pip install -r requirements.txt
copy .env.example .env
# Configura DB_USER, DB_PASSWORD, GOOGLE_CLIENT_ID, ADMIN_EMAILS, SMTP_USER y SMTP_PASSWORD en backend/.env
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

### 2. Frontend (React + Vite)
```powershell
cd frontend
npm install
npm run dev
```
Abrir en el navegador: **`http://localhost:5173/`**

---

## Despliegue Gratuito en Producción
Consulta la guía paso a paso en [GUIA_DESPLIEGUE_GRATIS_VERCEL_RENDER.md](./GUIA_DESPLIEGUE_GRATIS_VERCEL_RENDER.md) para desplegar gratis en **Aiven (MySQL)** + **Render (FastAPI)** + **Vercel (React)**.

---

## Créditos Académicos
- **Autora:** Cristina Lisbeth Orellana Esparza — Ingeniería en Tecnologías de la Información, **UIDE (Loja, Ecuador)**.
- **Tutor:** Mgs. Juan Andrés Sanmartín Díaz.
