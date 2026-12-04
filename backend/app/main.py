from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from . import config, database
from .seed_runner import init_and_seed
from .routers import auth, emprendimientos, productos, eventos, admin, favoritos

STATIC_DIR = config.BASE_DIR / "static"
(STATIC_DIR / "uploads").mkdir(parents=True, exist_ok=True)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_and_seed()
    yield


app = FastAPI(
    title="API REST — Mesa de Emprendimientos de la Ciudad de Loja",
    description=(
        "Backend oficial del Aplicativo Web para la Mesa de Emprendimientos de la Ciudad de Loja "
        "(UIDE — Ingeniería en Tecnologías de la Información). Autenticación JWT, control RBAC y persistencia MySQL."
    ),
    version="2.0.0",
    lifespan=lifespan,
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "geolocation=(self), microphone=(), camera=()"
    if request.url.path.startswith("/api/auth") or request.url.path.startswith("/api/admin"):
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
        response.headers["Pragma"] = "no-cache"
    return response


app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")

app.include_router(auth.router)
app.include_router(emprendimientos.router)
app.include_router(productos.router)
app.include_router(eventos.router)
app.include_router(admin.router)
app.include_router(favoritos.router)


@app.get("/api/health", tags=["Sistema"])
def health_check():
    return {
        "status": "ok",
        "service": "Mesa de Emprendimientos de la Ciudad de Loja API",
        "db_engine": database.ACTIVE_DB_ENGINE,
        "db_note": database.DB_CONNECTION_NOTE,
    }
