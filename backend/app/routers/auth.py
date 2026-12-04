from datetime import datetime
import secrets
import httpx
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session
from .. import config, models, schemas
from ..database import get_db
from ..email_service import is_smtp_configured, send_gmail_notification
from ..security import (
    check_login_rate_limit,
    clear_login_failures,
    create_access_token,
    get_current_user,
    hash_password,
    record_login_failure,
    validate_password_strength,
    verify_password,
)

router = APIRouter(prefix="/api/auth", tags=["Autenticación y Roles"])


@router.get("/google-config")
def get_google_config():
    return {
        "google_oauth_enabled": bool(config.GOOGLE_CLIENT_ID),
        "google_client_id": config.GOOGLE_CLIENT_ID,
        "gmail_smtp_enabled": is_smtp_configured(),
    }


@router.post("/google", response_model=schemas.TokenResponse)
def login_with_google(
    payload: schemas.GoogleLoginRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    if not config.GOOGLE_CLIENT_ID:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="El acceso con Google aún no tiene GOOGLE_CLIENT_ID configurado en backend/.env.",
        )

    try:
        resp = httpx.get(
            "https://oauth2.googleapis.com/tokeninfo",
            params={"id_token": payload.credential},
            timeout=8.0,
        )
        if resp.status_code != 200:
            raise HTTPException(status_code=401, detail="Token de Google inválido o expirado.")
        info = resp.json()
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=503, detail="No se pudo verificar la sesión con Google.")

    if info.get("aud") != config.GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=401, detail="El token de Google no corresponde a esta aplicación.")
    if str(info.get("email_verified", "")).lower() != "true":
        raise HTTPException(status_code=401, detail="Tu cuenta de Gmail debe estar verificada.")

    correo_norm = (info.get("email") or "").strip().lower()
    nombre = (info.get("name") or correo_norm.split("@")[0]).strip()
    if not correo_norm:
        raise HTTPException(status_code=400, detail="Google no devolvió un correo electrónico válido.")

    user = db.query(models.Usuario).filter(models.Usuario.correo == correo_norm).first()
    if not user:
        if correo_norm in config.ADMIN_EMAILS:
            rol_admin = db.query(models.Rol).filter(models.Rol.nombre == "admin").first()
            if not rol_admin:
                raise HTTPException(status_code=500, detail="Rol administrador no disponible.")
            user = models.Usuario(
                nombre_completo=nombre[:120],
                correo=correo_norm,
                password_hash=hash_password(secrets.token_urlsafe(24)),
                rol_id=rol_admin.id,
                activo=True,
            )
            db.add(user)
            db.commit()
            db.refresh(user)
        else:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Tu correo Gmail aún no está registrado como emprendedor. Completa el formulario 'Registrar emprendimiento' usando este correo para activar tu acceso y recibir notificaciones.",
            )
    if user.rol.nombre not in ("admin", "emprendedor"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="El acceso ciudadano es libre sin inicio de sesión. Este ingreso es exclusivo para emprendedores y administradores.",
        )
    if user.rol.nombre == "admin" and correo_norm not in config.ADMIN_EMAILS:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Este correo no está autorizado como administrador institucional.",
        )
    if not user.activo:
        raise HTTPException(status_code=403, detail="Tu cuenta se encuentra inactiva.")

    token = create_access_token(user.id, user.rol.nombre, user.correo)
    return schemas.TokenResponse(
        access_token=token,
        usuario=schemas.UsuarioOut(
            id=user.id,
            nombre_completo=user.nombre_completo,
            correo=user.correo,
            rol=user.rol.nombre,
            activo=user.activo,
        ),
    )


@router.post("/login", response_model=schemas.TokenResponse)
def login(payload: schemas.LoginRequest, request: Request, db: Session = Depends(get_db)):
    correo_norm = payload.correo.strip().lower()
    client_ip = request.client.host if request.client else "unknown"
    rl_key = f"{correo_norm}:{client_ip}"
    check_login_rate_limit(rl_key)

    user = db.query(models.Usuario).filter(models.Usuario.correo == correo_norm).first()
    if user and user.rol.nombre == "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="El acceso de Administrador es exclusivo mediante 'Continuar con Google' con el correo oficial de la Mesa de Emprendimientos.",
        )
    if not user or not verify_password(payload.password, user.password_hash):
        record_login_failure(rl_key)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Correo o contraseña incorrectos.",
        )
    if user.rol.nombre != "emprendedor":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="El acceso ciudadano es libre sin inicio de sesión. Usa el catálogo público.",
        )
    if not user.activo:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Tu cuenta se encuentra inactiva. Contacta a la Mesa de Emprendimientos.",
        )

    clear_login_failures(rl_key)
    token = create_access_token(user.id, user.rol.nombre, user.correo)
    return schemas.TokenResponse(
        access_token=token,
        usuario=schemas.UsuarioOut(
            id=user.id,
            nombre_completo=user.nombre_completo,
            correo=user.correo,
            rol=user.rol.nombre,
            activo=user.activo,
        ),
    )


@router.post("/register", response_model=schemas.TokenResponse, status_code=status.HTTP_201_CREATED)
def register_emprendedor(
    payload: schemas.RegisterEmprendedorRequest,
    request: Request,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    if not payload.consentimiento_lopdp:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Debes aceptar la Política de Privacidad y Protección de Datos Personales (LOPDP Ecuador) para completar el registro.",
        )
    validate_password_strength(payload.password)

    correo_norm = payload.correo.strip().lower()
    existing = db.query(models.Usuario).filter(models.Usuario.correo == correo_norm).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ya existe una cuenta registrada con ese correo electrónico.",
        )

    rol_emp = db.query(models.Rol).filter(models.Rol.nombre == "emprendedor").first()
    cat = db.query(models.Categoria).filter(models.Categoria.id == payload.categoria_id).first()
    if not rol_emp or not cat:
        raise HTTPException(status_code=400, detail="Categoría o rol inválido.")

    client_ip = request.client.host if request.client else "unknown"
    user = models.Usuario(
        nombre_completo=payload.nombre_completo.strip(),
        correo=correo_norm,
        password_hash=hash_password(payload.password),
        rol_id=rol_emp.id,
        activo=True,
        consentimiento_lopdp=True,
        consentimiento_fecha=datetime.utcnow(),
        consentimiento_ip=client_ip[:64],
        consentimiento_version="LOPDP-v1.0",
    )
    db.add(user)
    db.flush()

    emp = models.Emprendimiento(
        usuario_id=user.id,
        categoria_id=cat.id,
        nombre_comercial=payload.nombre_comercial.strip(),
        descripcion=payload.descripcion.strip(),
        sector_canton=payload.sector_canton.strip(),
        direccion=payload.direccion.strip(),
        horario=payload.horario.strip(),
        telefono=payload.telefono.strip(),
        whatsapp=payload.whatsapp.strip(),
        latitud=payload.latitud,
        longitud=payload.longitud,
        estado="pendiente",
    )
    db.add(emp)

    titulo_emp = "Solicitud recibida — Estado Pendiente"
    mensaje_emp = (
        f"Tu emprendimiento '{emp.nombre_comercial}' fue registrado exitosamente en la Mesa de Emprendimientos de la Ciudad de Loja y se encuentra en estado PENDIENTE de revisión.\n\n"
        "El equipo coordinador validará tu solicitud en un plazo máximo de 3 días hábiles. "
        "Mientras tanto podrás revisar o editar tu perfil; una vez aprobado recibirás un correo de confirmación y se habilitará la subida de fotografías y publicación de productos en el catálogo público."
    )
    db.add(
        models.Notificacion(
            usuario_id=user.id,
            titulo=titulo_emp,
            mensaje=mensaje_emp,
        )
    )

    # Notificación interna + correo real al Administrador institucional
    titulo_admin = f"Nuevo emprendimiento pendiente: {emp.nombre_comercial}"
    mensaje_admin = (
        f"Se ha registrado un nuevo emprendimiento pendiente de revisión:\n"
        f"• Nombre comercial: {emp.nombre_comercial}\n"
        f"• Responsable: {user.nombre_completo} ({user.correo})\n"
        f"• Categoría: {cat.nombre}\n"
        f"• Ubicación: {emp.sector_canton}\n\n"
        "Ingresa al panel de Administración (/admin) para aprobarlo o rechazarlo dentro del plazo de 3 días hábiles."
    )
    admins = (
        db.query(models.Usuario)
        .join(models.Rol)
        .filter(models.Rol.nombre == "admin", models.Usuario.activo == True)
        .all()
    )
    admin_emails_sent = set()
    for adm in admins:
        db.add(
            models.Notificacion(
                usuario_id=adm.id,
                titulo=titulo_admin,
                mensaje=mensaje_admin,
            )
        )
        if adm.correo:
            admin_emails_sent.add(adm.correo.lower())

    db.commit()
    db.refresh(user)

    # Correos reales vía Gmail SMTP en segundo plano
    background_tasks.add_task(
        send_gmail_notification,
        user.correo,
        titulo_emp,
        mensaje_emp,
        user.nombre_completo,
    )
    for adm_email in (admin_emails_sent or set(config.ADMIN_EMAILS)):
        background_tasks.add_task(
            send_gmail_notification,
            adm_email,
            titulo_admin,
            mensaje_admin,
            "Coordinación Mesa de Emprendimientos",
        )

    token = create_access_token(user.id, rol_emp.nombre, user.correo)
    return schemas.TokenResponse(
        access_token=token,
        usuario=schemas.UsuarioOut(
            id=user.id,
            nombre_completo=user.nombre_completo,
            correo=user.correo,
            rol=rol_emp.nombre,
            activo=user.activo,
        ),
    )


@router.post("/register-ciudadano", response_model=schemas.TokenResponse, status_code=status.HTTP_201_CREATED)
def register_ciudadano(payload: schemas.RegisterCiudadanoRequest, db: Session = Depends(get_db)):
    correo_norm = payload.correo.strip().lower()
    existing = db.query(models.Usuario).filter(models.Usuario.correo == correo_norm).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ya existe una cuenta registrada con ese correo electrónico.",
        )

    rol_ciud = db.query(models.Rol).filter(models.Rol.nombre == "ciudadano").first()
    if not rol_ciud:
        raise HTTPException(status_code=400, detail="Rol ciudadano no disponible.")

    user = models.Usuario(
        nombre_completo=payload.nombre_completo.strip(),
        correo=correo_norm,
        password_hash=hash_password(payload.password),
        rol_id=rol_ciud.id,
        activo=True,
    )
    db.add(user)
    db.flush()

    db.add(
        models.Notificacion(
            usuario_id=user.id,
            titulo="Bienvenido a la Mesa de Emprendimientos de Loja",
            mensaje="Tu cuenta de ciudadano está activa. Ya puedes explorar el catálogo local y contactar emprendedores.",
        )
    )
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, rol_ciud.nombre, user.correo)
    return schemas.TokenResponse(
        access_token=token,
        usuario=schemas.UsuarioOut(
            id=user.id,
            nombre_completo=user.nombre_completo,
            correo=user.correo,
            rol=rol_ciud.nombre,
            activo=user.activo,
        ),
    )


@router.get("/me")
def get_me(current_user: models.Usuario = Depends(get_current_user), db: Session = Depends(get_db)):
    emp_data = None
    if current_user.emprendimiento:
        e = current_user.emprendimiento
        emp_data = {
            "id": e.id,
            "nombre_comercial": e.nombre_comercial,
            "categoria_id": e.categoria_id,
            "categoria_nombre": e.categoria.nombre if e.categoria else "",
            "descripcion": e.descripcion,
            "sector_canton": e.sector_canton,
            "direccion": e.direccion,
            "horario": e.horario,
            "telefono": e.telefono,
            "whatsapp": e.whatsapp,
            "redes_sociales": e.redes_sociales,
            "latitud": float(e.latitud),
            "longitud": float(e.longitud),
            "estado": e.estado,
            "visitas": e.visitas,
            "clics_contacto": e.clics_contacto,
        }

    notifs = (
        db.query(models.Notificacion)
        .filter(models.Notificacion.usuario_id == current_user.id)
        .order_by(models.Notificacion.creada_en.desc())
        .limit(20)
        .all()
    )
    return {
        "usuario": {
            "id": current_user.id,
            "nombre_completo": current_user.nombre_completo,
            "correo": current_user.correo,
            "rol": current_user.rol.nombre,
            "activo": current_user.activo,
        },
        "emprendimiento": emp_data,
        "notificaciones": [
            {
                "id": n.id,
                "titulo": n.titulo,
                "mensaje": n.mensaje,
                "leida": n.leida,
                "creada_en": n.creada_en.isoformat(),
            }
            for n in notifs
        ],
    }


@router.patch("/notificaciones/{notif_id}/leer")
def mark_notification_read(
    notif_id: int,
    current_user: models.Usuario = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    notif = (
        db.query(models.Notificacion)
        .filter(models.Notificacion.id == notif_id, models.Notificacion.usuario_id == current_user.id)
        .first()
    )
    if not notif:
        raise HTTPException(status_code=404, detail="Notificación no encontrada.")
    notif.leida = True
    db.commit()
    return {"ok": True, "id": notif_id, "leida": True}


@router.get("/mis-datos")
def export_my_personal_data(
    current_user: models.Usuario = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Derechos de Acceso y Portabilidad (Arts. 13 y 17 LOPDP Ecuador)."""
    emp = current_user.emprendimiento
    prods = []
    if emp:
        prods = [
            {
                "id": p.id,
                "nombre": p.nombre,
                "descripcion": p.descripcion,
                "precio": float(p.precio),
                "disponible": p.disponible,
                "creado_en": p.creado_en.isoformat(),
            }
            for p in emp.productos
        ]
    return {
        "normativa": "Ley Orgánica de Protección de Datos Personales del Ecuador (LOPDP — Arts. 13 y 17)",
        "exportado_en": datetime.utcnow().isoformat() + "Z",
        "titular": {
            "id": current_user.id,
            "nombre_completo": current_user.nombre_completo,
            "correo": current_user.correo,
            "rol": current_user.rol.nombre,
            "creado_en": current_user.creado_en.isoformat(),
        },
        "prueba_consentimiento_lopdp": {
            "aceptado": bool(current_user.consentimiento_lopdp),
            "version_politica": current_user.consentimiento_version or "LOPDP-v1.0",
            "fecha_utc": current_user.consentimiento_fecha.isoformat() + "Z" if current_user.consentimiento_fecha else None,
            "ip_registro": current_user.consentimiento_ip,
        },
        "emprendimiento": (
            {
                "nombre_comercial": emp.nombre_comercial,
                "categoria": emp.categoria.nombre if emp.categoria else "",
                "sector_canton": emp.sector_canton,
                "direccion": emp.direccion,
                "latitud": float(emp.latitud),
                "longitud": float(emp.longitud),
                "horario": emp.horario,
                "telefono": emp.telefono,
                "whatsapp": emp.whatsapp,
                "redes_sociales": emp.redes_sociales or "",
                "estado": emp.estado,
            }
            if emp
            else None
        ),
        "productos": prods,
    }


@router.delete("/mi-cuenta")
def delete_my_account(
    current_user: models.Usuario = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Derecho de Eliminación / Supresión y Revocatoria de Consentimiento (Art. 15 LOPDP Ecuador)."""
    if current_user.rol.nombre == "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="La cuenta institucional de Administrador no puede eliminarse desde esta opción.",
        )
    db.delete(current_user)
    db.commit()
    return {
        "ok": True,
        "mensaje": "Tu cuenta, emprendimiento, productos y datos personales fueron eliminados definitivamente conforme al Art. 15 de la LOPDP.",
    }


# Recuperación segura de contraseña con código OTP de 6 dígitos (expira en 15 minutos)
_RESET_CODES: dict[str, dict] = {}
RESET_CODE_TTL_SECONDS = 15 * 60


@router.post("/forgot-password")
def forgot_password(
    payload: schemas.ForgotPasswordRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    import time

    correo_norm = payload.correo.strip().lower()
    user = db.query(models.Usuario).filter(models.Usuario.correo == correo_norm).first()

    # Solo emprendedores activos pueden restablecer contraseña (el admin entra solo por Google)
    if user and user.activo and user.rol.nombre == "emprendedor":
        codigo = f"{secrets.randbelow(900000) + 100000}"
        _RESET_CODES[correo_norm] = {
            "code_hash": hash_password(codigo),
            "expires_at": time.time() + RESET_CODE_TTL_SECONDS,
            "attempts": 0,
        }
        cuerpo = (
            f"Recibimos una solicitud para restablecer la contraseña de tu cuenta en la Mesa de Emprendimientos de la Ciudad de Loja.\n\n"
            f"Tu código de verificación de un solo uso es: {codigo}\n\n"
            "Este código vence en 15 minutos. Si no solicitaste este cambio, puedes ignorar este correo de forma segura."
        )
        background_tasks.add_task(
            send_gmail_notification,
            user.correo,
            "Código de recuperación de contraseña",
            cuerpo,
            user.nombre_completo,
        )

    # Respuesta neutra anti-enumeración de cuentas (OWASP ASVS)
    return {
        "ok": True,
        "mensaje": "Si el correo pertenece a un emprendedor registrado, te enviamos un código de 6 dígitos válido por 15 minutos.",
    }


@router.post("/reset-password")
def reset_password(
    payload: schemas.ResetPasswordRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    import time

    correo_norm = payload.correo.strip().lower()
    entry = _RESET_CODES.get(correo_norm)
    if not entry or time.time() > entry["expires_at"]:
        _RESET_CODES.pop(correo_norm, None)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El código de verificación expiró o no existe. Solicita uno nuevo.",
        )

    if entry["attempts"] >= 5:
        _RESET_CODES.pop(correo_norm, None)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Demasiados intentos con el código. Solicita un nuevo código de recuperación.",
        )

    if not verify_password(payload.codigo.strip(), entry["code_hash"]):
        entry["attempts"] += 1
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El código de 6 dígitos es incorrecto.",
        )

    validate_password_strength(payload.nueva_password)

    user = db.query(models.Usuario).filter(models.Usuario.correo == correo_norm).first()
    if not user or user.rol.nombre != "emprendedor":
        raise HTTPException(status_code=400, detail="No se pudo actualizar la contraseña para esta cuenta.")

    user.password_hash = hash_password(payload.nueva_password)
    db.commit()
    _RESET_CODES.pop(correo_norm, None)

    background_tasks.add_task(
        send_gmail_notification,
        user.correo,
        "Contraseña actualizada correctamente",
        "Tu contraseña de acceso a la Mesa de Emprendimientos de la Ciudad de Loja fue actualizada correctamente. Ya puedes iniciar sesión con tu nueva clave.",
        user.nombre_completo,
    )
    return {"ok": True, "mensaje": "Contraseña actualizada correctamente. Ya puedes iniciar sesión."}
