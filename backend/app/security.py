from collections import defaultdict
from datetime import datetime, timedelta, timezone
import re
import time
import bcrypt
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from . import config, models
from .database import get_db

bearer_scheme = HTTPBearer(auto_error=False)

# Lista de contraseñas comunes/comprometidas rechazadas (OWASP ASVS / NIST SP 800-63B)
COMMON_PASSWORDS = {
    "12345678", "123456789", "1234567890", "password", "password1", "password123",
    "qwerty123", "admin123", "admin1234", "welcome1", "iloveyou", "abc12345",
    "loja1234", "loja2025", "loja2026", "ecuador123", "emprende123", "contrasena",
    "contraseña", "00000000", "11111111", "aaaaaaaa",
}

# Protección contra fuerza bruta en login (OWASP A07: máx. 5 intentos fallidos cada 15 min)
_LOGIN_FAILURES: dict[str, list[float]] = defaultdict(list)
LOGIN_MAX_ATTEMPTS = 5
LOGIN_WINDOW_SECONDS = 15 * 60


def validate_password_strength(password: str) -> None:
    if len(password) < 8:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La contraseña debe tener al menos 8 caracteres.",
        )
    if len(password) > 64:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La contraseña no puede superar los 64 caracteres.",
        )
    if password.strip().lower() in COMMON_PASSWORDS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Esa contraseña es muy común o insegura. Elige una contraseña más robusta.",
        )
    has_upper = bool(re.search(r"[A-Z]", password))
    has_lower = bool(re.search(r"[a-z]", password))
    has_digit = bool(re.search(r"\d", password))
    has_special = bool(re.search(r"[^A-Za-z0-9]", password))
    if not (has_upper and has_lower and has_digit and has_special):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La contraseña debe incluir al menos 1 mayúscula, 1 minúscula, 1 número y 1 símbolo (ej. !@#$%).",
        )


def check_login_rate_limit(key: str) -> None:
    now = time.time()
    recent = [t for t in _LOGIN_FAILURES[key] if now - t < LOGIN_WINDOW_SECONDS]
    _LOGIN_FAILURES[key] = recent
    if len(recent) >= LOGIN_MAX_ATTEMPTS:
        remaining_min = max(1, int((LOGIN_WINDOW_SECONDS - (now - recent[0])) // 60) + 1)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Demasiados intentos fallidos. Por seguridad, espera {remaining_min} minuto(s) antes de volver a intentar.",
        )


def record_login_failure(key: str) -> None:
    _LOGIN_FAILURES[key].append(time.time())


def clear_login_failures(key: str) -> None:
    _LOGIN_FAILURES.pop(key, None)


def hash_password(plain_password: str) -> str:
    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(plain_password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))
    except Exception:
        return False


def create_access_token(user_id: int, rol_nombre: str, correo: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=config.JWT_EXPIRE_MINUTES)
    payload = {
        "sub": str(user_id),
        "rol": rol_nombre,
        "correo": correo,
        "exp": expire,
    }
    return jwt.encode(payload, config.JWT_SECRET, algorithm=config.JWT_ALGORITHM)


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> models.Usuario:
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token de autenticación requerido.",
        )
    try:
        payload = jwt.decode(
            credentials.credentials,
            config.JWT_SECRET,
            algorithms=[config.JWT_ALGORITHM],
        )
        user_id = int(payload.get("sub", "0"))
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Sesión expirada. Inicia sesión nuevamente.")
    except Exception:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token inválido.")

    user = db.query(models.Usuario).filter(models.Usuario.id == user_id).first()
    if not user or not user.activo:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Usuario no encontrado o inactivo.")
    return user


def require_role(*allowed_roles: str):
    def _guard(current_user: models.Usuario = Depends(get_current_user)) -> models.Usuario:
        if current_user.rol.nombre not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Acceso denegado. Se requiere rol: {', '.join(allowed_roles)}.",
            )
        return current_user
    return _guard
