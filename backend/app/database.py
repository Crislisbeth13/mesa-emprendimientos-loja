import ssl
from urllib.parse import quote_plus
import pymysql
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, declarative_base
from . import config

Base = declarative_base()

ACTIVE_DB_ENGINE = "mysql"
DB_CONNECTION_NOTE = ""


def _build_engine():
    global ACTIVE_DB_ENGINE, DB_CONNECTION_NOTE
    pwd_enc = quote_plus(config.DB_PASSWORD)
    mysql_url = (
        f"mysql+pymysql://{config.DB_USER}:{pwd_enc}@{config.DB_HOST}:{config.DB_PORT}/{config.DB_NAME}"
        "?charset=utf8mb4"
    )
    ssl_ctx = None
    if config.DB_SSL:
        ssl_ctx = ssl.create_default_context()
        ssl_ctx.check_hostname = False
        ssl_ctx.verify_mode = ssl.CERT_NONE

    try:
        # En MySQL local intenta crear la BD; en MySQL administrado (Aiven/TiDB) ya viene creada
        try:
            conn_kwargs = dict(
                host=config.DB_HOST,
                port=config.DB_PORT,
                user=config.DB_USER,
                password=config.DB_PASSWORD,
                charset="utf8mb4",
                connect_timeout=6,
            )
            if ssl_ctx:
                conn_kwargs["ssl"] = ssl_ctx
            conn = pymysql.connect(**conn_kwargs)
            with conn.cursor() as cur:
                cur.execute(
                    f"CREATE DATABASE IF NOT EXISTS `{config.DB_NAME}` "
                    "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
                )
            conn.commit()
            conn.close()
        except Exception:
            pass

        connect_args = {"ssl": ssl_ctx} if ssl_ctx else {}
        eng = create_engine(
            mysql_url,
            pool_pre_ping=True,
            pool_recycle=280,
            connect_args=connect_args,
            future=True,
        )
        with eng.connect() as test_conn:
            test_conn.execute(text("SELECT 1"))
        ACTIVE_DB_ENGINE = "mysql"
        DB_CONNECTION_NOTE = f"Conectado a MySQL ({config.DB_HOST}:{config.DB_PORT}/{config.DB_NAME})"
        print(f"[DB] {DB_CONNECTION_NOTE}", flush=True)
        return eng
    except Exception as exc:
        if not config.USE_SQLITE_FALLBACK:
            raise RuntimeError(
                f"No se pudo conectar a MySQL ({config.DB_HOST}:{config.DB_PORT}). "
                f"Revisa DB_USER y DB_PASSWORD en backend/.env. Detalle: {exc}"
            ) from exc
        sqlite_path = config.BASE_DIR / "mesa_loja_demo.db"
        ACTIVE_DB_ENGINE = "sqlite-fallback"
        DB_CONNECTION_NOTE = (
            f"MySQL requiere contraseña en backend/.env ({exc}). "
            f"Usando modo respaldo local ({sqlite_path.name}) para demostración inmediata."
        )
        print(f"[DB][AVISO] {DB_CONNECTION_NOTE}", flush=True)
        return create_engine(
            f"sqlite:///{sqlite_path}",
            connect_args={"check_same_thread": False},
            future=True,
        )


engine = _build_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
