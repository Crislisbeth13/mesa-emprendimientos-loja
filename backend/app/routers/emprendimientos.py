from typing import Optional
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from .. import config, models, schemas
from ..database import get_db
from ..email_service import send_gmail_notification
from ..security import create_access_token, require_role

router = APIRouter(prefix="/api", tags=["Catálogo y Emprendimientos"])


def serialize_emp(e: models.Emprendimiento, include_products: bool = False):
    data = {
        "id": e.id,
        "usuario_id": e.usuario_id,
        "nombre_comercial": e.nombre_comercial,
        "categoria_id": e.categoria_id,
        "categoria": e.categoria.nombre if e.categoria else "",
        "descripcion": e.descripcion,
        "sector_canton": e.sector_canton,
        "direccion": e.direccion,
        "latitud": float(e.latitud),
        "longitud": float(e.longitud),
        "horario": e.horario,
        "telefono": e.telefono,
        "whatsapp": e.whatsapp,
        "redes_sociales": e.redes_sociales or "",
        "estado": e.estado,
        "visitas": e.visitas,
        "clics_contacto": e.clics_contacto,
        "responsable": e.usuario.nombre_completo if e.usuario else "",
        "correo": e.usuario.correo if e.usuario else "",
        "total_productos": len([p for p in e.productos if p.disponible]),
    }
    if include_products:
        data["productos"] = [
            {
                "id": p.id,
                "nombre": p.nombre,
                "descripcion": p.descripcion,
                "precio": float(p.precio),
                "imagen_url": p.imagen_url,
                "disponible": p.disponible,
                "categoria": p.categoria.nombre if p.categoria else "",
            }
            for p in e.productos
            if p.disponible
        ]
    return data


@router.get("/categorias")
def list_categorias(db: Session = Depends(get_db)):
    cats = db.query(models.Categoria).order_by(models.Categoria.id).all()
    return [{"id": c.id, "nombre": c.nombre, "descripcion": c.descripcion, "icono": c.icono} for c in cats]


@router.get("/emprendimientos")
def list_public_emprendimientos(
    q: Optional[str] = Query(default=None),
    categoria_id: Optional[int] = Query(default=None),
    sector: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    query = db.query(models.Emprendimiento).filter(models.Emprendimiento.estado == "aprobado")
    if categoria_id:
        query = query.filter(models.Emprendimiento.categoria_id == categoria_id)
    if sector:
        query = query.filter(models.Emprendimiento.sector_canton.ilike(f"%{sector}%"))
    items = query.order_by(models.Emprendimiento.visitas.desc()).all()

    if q:
        ql = q.strip().lower()
        items = [
            e for e in items
            if ql in e.nombre_comercial.lower()
            or ql in e.descripcion.lower()
            or ql in e.sector_canton.lower()
            or any(ql in p.nombre.lower() for p in e.productos)
        ]

    return [serialize_emp(e, include_products=True) for e in items]


@router.post("/emprendimientos/{emp_id}/contacto")
def register_contact_click(emp_id: int, db: Session = Depends(get_db)):
    emp = db.query(models.Emprendimiento).filter(models.Emprendimiento.id == emp_id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Emprendimiento no encontrado.")
    emp.clics_contacto += 1
    db.commit()
    return {"ok": True, "clics_contacto": emp.clics_contacto}


@router.put("/mi-emprendimiento")
def update_my_emprendimiento(
    payload: schemas.EmprendimientoUpdate,
    background_tasks: BackgroundTasks,
    current_user: models.Usuario = Depends(require_role("emprendedor")),
    db: Session = Depends(get_db),
):
    emp = current_user.emprendimiento
    if not emp:
        raise HTTPException(status_code=404, detail="No tienes un perfil de emprendimiento asociado.")

    updates = payload.model_dump(exclude_unset=True)
    new_token = None
    email_changed = False
    if "correo" in updates:
        nuevo_correo = (updates.pop("correo") or "").strip().lower()
        if not nuevo_correo or "@" not in nuevo_correo or "." not in nuevo_correo.split("@")[-1]:
            raise HTTPException(status_code=400, detail="Ingresa un correo electrónico válido.")
        if nuevo_correo != current_user.correo.lower():
            if nuevo_correo in config.ADMIN_EMAILS:
                raise HTTPException(status_code=400, detail="Ese correo está reservado para administración institucional.")
            other = (
                db.query(models.Usuario)
                .filter(models.Usuario.correo == nuevo_correo, models.Usuario.id != current_user.id)
                .first()
            )
            if other:
                raise HTTPException(status_code=409, detail="Ya existe otra cuenta registrada con ese correo electrónico.")
            current_user.correo = nuevo_correo
            new_token = create_access_token(current_user.id, current_user.rol.nombre, current_user.correo)
            email_changed = True

    for field, value in updates.items():
        setattr(emp, field, value)

    if email_changed:
        estado_msg = (
            "Tu emprendimiento se encuentra APROBADO y listo para publicar productos en el catálogo."
            if emp.estado == "aprobado"
            else "Tu emprendimiento se encuentra en estado PENDIENTE de revisión (plazo máximo: 3 días hábiles). Recibirás un correo aquí en cuanto sea aprobado."
            if emp.estado == "pendiente"
            else f"El estado actual de tu emprendimiento es: {emp.estado.upper()}."
        )
        titulo_mail = "Correo electrónico actualizado — Mesa de Emprendimientos de Loja"
        cuerpo_mail = (
            f"Confirmamos que actualizaste tu correo electrónico de contacto para '{emp.nombre_comercial}' a: {current_user.correo}.\n\n"
            f"{estado_msg}\n\n"
            "A partir de ahora todas las notificaciones oficiales de la Mesa de Emprendimientos llegarán a esta dirección."
        )
        db.add(
            models.Notificacion(
                usuario_id=current_user.id,
                titulo=titulo_mail,
                mensaje=cuerpo_mail,
            )
        )
        db.commit()
        db.refresh(emp)
        background_tasks.add_task(
            send_gmail_notification,
            current_user.correo,
            titulo_mail,
            cuerpo_mail,
            current_user.nombre_completo,
        )
    else:
        db.commit()
        db.refresh(emp)

    result = serialize_emp(emp, include_products=True)
    if new_token:
        result["access_token"] = new_token
    return result
