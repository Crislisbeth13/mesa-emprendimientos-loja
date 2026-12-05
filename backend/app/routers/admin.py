import csv
import io
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from .. import models, schemas
from ..database import get_db
from ..email_service import send_gmail_notification
from ..security import require_role
from .emprendimientos import serialize_emp
from .eventos import serialize_evento

router = APIRouter(prefix="/api/admin", tags=["Administración Mesa de Emprendimientos"])


@router.get("/dashboard")
def get_admin_dashboard(
    current_user: models.Usuario = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    emps = db.query(models.Emprendimiento).order_by(models.Emprendimiento.creado_en.desc()).all()
    prods = db.query(models.Producto).all()
    evs = db.query(models.EventoFeria).filter(models.EventoFeria.activo == True).all()

    return {
        "kpis": {
            "total_emprendimientos": len(emps),
            "aprobados": sum(1 for e in emps if e.estado == "aprobado"),
            "pendientes": sum(1 for e in emps if e.estado == "pendiente"),
            "total_productos": len(prods),
            "eventos_activos": len(evs),
            "visitas_totales": sum(e.visitas for e in emps),
            "clics_whatsapp": sum(e.clics_contacto for e in emps),
        },
        "emprendimientos": [serialize_emp(e, include_products=False) for e in emps],
        "eventos": [serialize_evento(ev) for ev in evs],
    }


@router.patch("/emprendimientos/{emp_id}/estado")
def update_emprendimiento_estado(
    emp_id: int,
    payload: schemas.EstadoEmprendimientoUpdate,
    background_tasks: BackgroundTasks,
    current_user: models.Usuario = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    emp = db.query(models.Emprendimiento).filter(models.Emprendimiento.id == emp_id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Emprendimiento no encontrado.")

    emp.estado = payload.estado
    if payload.estado == "aprobado":
        titulo_notif = f"¡Emprendimiento aprobado! — {emp.nombre_comercial}"
        msg = (
            f"¡Felicitaciones! Tu emprendimiento '{emp.nombre_comercial}' fue APROBADO por la Mesa de Emprendimientos de la Ciudad de Loja.\n\n"
            "A partir de este momento ya puedes ingresar a Mi Panel, subir fotografías reales de tus productos, publicarlos en el catálogo público e inscribirte en las ferias ciudadanas."
        )
    elif payload.estado == "rechazado":
        titulo_notif = f"Solicitud rechazada — {emp.nombre_comercial}"
        msg = f"Tu solicitud de registro para '{emp.nombre_comercial}' fue marcada como RECHAZADA por la coordinación de la Mesa."
    elif payload.estado == "suspendido":
        titulo_notif = f"Emprendimiento suspendido — {emp.nombre_comercial}"
        msg = f"Tu emprendimiento '{emp.nombre_comercial}' fue SUSPENDIDO temporalmente del catálogo público."
    else:
        titulo_notif = f"Actualización de estado: {payload.estado.capitalize()}"
        msg = f"El estado de '{emp.nombre_comercial}' cambió a: {payload.estado.upper()}."

    if payload.observacion:
        msg += f"\n\nObservación del coordinador: {payload.observacion}"

    db.add(
        models.Notificacion(
            usuario_id=emp.usuario_id,
            titulo=titulo_notif,
            mensaje=msg,
        )
    )
    db.commit()
    db.refresh(emp)
    if emp.usuario and emp.usuario.correo:
        background_tasks.add_task(
            send_gmail_notification,
            emp.usuario.correo,
            titulo_notif,
            msg,
            emp.usuario.nombre_completo,
        )
    return serialize_emp(emp, include_products=False)


@router.delete("/emprendimientos/{emp_id}")
def delete_emprendimiento_admin(
    emp_id: int,
    current_user: models.Usuario = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    emp = db.query(models.Emprendimiento).filter(models.Emprendimiento.id == emp_id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Emprendimiento no encontrado.")

    owner = emp.usuario
    if owner and owner.rol.nombre == "admin":
        raise HTTPException(status_code=403, detail="No se puede eliminar la cuenta de Administrador.")

    # Borra imágenes subidas por este emprendedor y luego elimina usuario + emprendimiento + productos en cascada
    if owner:
        db.query(models.ImagenProducto).filter(models.ImagenProducto.usuario_id == owner.id).delete()
        db.delete(owner)
    else:
        db.delete(emp)
    db.commit()
    return {"ok": True, "deleted_id": emp_id}


@router.post("/eventos", status_code=status.HTTP_201_CREATED)
def create_evento(
    payload: schemas.EventoCreate,
    current_user: models.Usuario = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    ev = models.EventoFeria(
        titulo=payload.titulo.strip(),
        tipo=payload.tipo,
        descripcion=payload.descripcion.strip(),
        fecha_inicio=payload.fecha_inicio,
        fecha_fin=payload.fecha_fin,
        lugar=payload.lugar.strip(),
        latitud=payload.latitud,
        longitud=payload.longitud,
        cupos_max=payload.cupos_max,
        activo=True,
    )
    db.add(ev)
    db.commit()
    db.refresh(ev)
    return serialize_evento(ev)


@router.get("/exportar-csv")
def export_emprendimientos_csv(
    current_user: models.Usuario = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    emps = db.query(models.Emprendimiento).order_by(models.Emprendimiento.id.asc()).all()
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow([
        "ID", "Nombre Comercial", "Responsable", "Categoría", "Sector/Cantón",
        "Dirección", "Teléfono", "WhatsApp", "Estado", "Productos", "Visitas", "Clics Contacto"
    ])
    for e in emps:
        writer.writerow([
            e.id,
            e.nombre_comercial,
            e.usuario.nombre_completo if e.usuario else "",
            e.categoria.nombre if e.categoria else "",
            e.sector_canton,
            e.direccion,
            e.telefono,
            e.whatsapp,
            e.estado,
            len(e.productos),
            e.visitas,
            e.clics_contacto,
        ])
    buf.seek(0)
    return StreamingResponse(
        iter(["\ufeff" + buf.getvalue()]),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": "attachment; filename=directorio_mesa_emprendimientos_loja.csv"},
    )


@router.post("/notificaciones", status_code=status.HTTP_201_CREATED)
def send_admin_notification(
    payload: schemas.NotificacionAdminCreate,
    background_tasks: BackgroundTasks,
    current_user: models.Usuario = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    target_users = []
    if payload.destino == "individual":
        if not payload.usuario_id:
            raise HTTPException(status_code=400, detail="Debes seleccionar un usuario destinatario.")
        u = db.query(models.Usuario).filter(models.Usuario.id == payload.usuario_id).first()
        if not u:
            raise HTTPException(status_code=404, detail="Usuario destinatario no encontrado.")
        target_users = [u]
    else:
        q = db.query(models.Emprendimiento)
        if payload.destino == "aprobados":
            q = q.filter(models.Emprendimiento.estado == "aprobado")
        elif payload.destino == "pendientes":
            q = q.filter(models.Emprendimiento.estado == "pendiente")
        seen = set()
        for e in q.all():
            if e.usuario and e.usuario.id not in seen:
                seen.add(e.usuario.id)
                target_users.append(e.usuario)

    titulo_clean = payload.titulo.strip()
    mensaje_clean = payload.mensaje.strip()
    for u in target_users:
        db.add(
            models.Notificacion(
                usuario_id=u.id,
                titulo=titulo_clean,
                mensaje=mensaje_clean,
            )
        )
    db.commit()
    for u in target_users:
        background_tasks.add_task(
            send_gmail_notification,
            u.correo,
            titulo_clean,
            mensaje_clean,
            u.nombre_completo,
        )
    return {"ok": True, "enviadas": len(target_users)}


@router.post("/categorias", status_code=status.HTTP_201_CREATED)
def create_categoria(
    payload: schemas.CategoriaCreate,
    current_user: models.Usuario = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    nombre = payload.nombre.strip()
    if db.query(models.Categoria).filter(models.Categoria.nombre == nombre).first():
        raise HTTPException(status_code=409, detail="Ya existe una categoría con ese nombre.")
    cat = models.Categoria(nombre=nombre, descripcion=(payload.descripcion or "").strip(), icono=payload.icono)
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return {"id": cat.id, "nombre": cat.nombre, "descripcion": cat.descripcion, "icono": cat.icono}


@router.put("/categorias/{cat_id}")
def update_categoria(
    cat_id: int,
    payload: schemas.CategoriaUpdate,
    current_user: models.Usuario = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    cat = db.query(models.Categoria).filter(models.Categoria.id == cat_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Categoría no encontrada.")
    if payload.nombre is not None:
        cat.nombre = payload.nombre.strip()
    if payload.descripcion is not None:
        cat.descripcion = payload.descripcion.strip()
    if payload.icono is not None:
        cat.icono = payload.icono.strip()
    db.commit()
    db.refresh(cat)
    return {"id": cat.id, "nombre": cat.nombre, "descripcion": cat.descripcion, "icono": cat.icono}


@router.delete("/categorias/{cat_id}")
def delete_categoria(
    cat_id: int,
    current_user: models.Usuario = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    cat = db.query(models.Categoria).filter(models.Categoria.id == cat_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Categoría no encontrada.")
    if cat.emprendimientos or cat.productos:
        raise HTTPException(
            status_code=409,
            detail="No se puede eliminar una categoría que tiene emprendimientos o productos asociados.",
        )
    db.delete(cat)
    db.commit()
    return {"ok": True, "deleted_id": cat_id}


@router.get("/productos")
def list_all_productos_admin(
    current_user: models.Usuario = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    prods = db.query(models.Producto).order_by(models.Producto.id.desc()).all()
    return [
        {
            "id": p.id,
            "emprendimiento_id": p.emprendimiento_id,
            "nombre": p.nombre,
            "descripcion": p.descripcion or "",
            "imagen_url": p.imagen_url or "",
            "precio": float(p.precio),
            "disponible": p.disponible,
            "categoria": p.categoria.nombre if p.categoria else "",
            "emprendimiento_nombre": p.emprendimiento.nombre_comercial if p.emprendimiento else "",
            "emprendimiento_estado": p.emprendimiento.estado if p.emprendimiento else "",
            "responsable": p.emprendimiento.usuario.nombre_completo if (p.emprendimiento and p.emprendimiento.usuario) else "",
            "correo": p.emprendimiento.usuario.correo if (p.emprendimiento and p.emprendimiento.usuario) else "",
            "creado_en": p.creado_en.isoformat() if p.creado_en else "",
        }
        for p in prods
    ]


@router.patch("/productos/{prod_id}/disponible")
def moderate_producto(
    prod_id: int,
    payload: schemas.ProductoModeracionUpdate,
    background_tasks: BackgroundTasks,
    current_user: models.Usuario = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    prod = db.query(models.Producto).filter(models.Producto.id == prod_id).first()
    if not prod:
        raise HTTPException(status_code=404, detail="Producto no encontrado.")
    prod.disponible = payload.disponible
    emp = prod.emprendimiento
    if not payload.disponible and emp and emp.usuario:
        motivo_txt = (payload.motivo or "Ocultado temporalmente por revisión de contenido.").strip()
        titulo = f"Producto ocultado por moderación: {prod.nombre}"
        cuerpo = (
            f"Tu producto '{prod.nombre}' ({emp.nombre_comercial}) fue ocultado temporalmente del catálogo público por la coordinación de la Mesa de Emprendimientos.\n\n"
            f"Motivo: {motivo_txt}\n\n"
            "Puedes revisar o corregir la publicación desde Mi Panel."
        )
        db.add(models.Notificacion(usuario_id=emp.usuario_id, titulo=titulo, mensaje=cuerpo))
        db.commit()
        background_tasks.add_task(send_gmail_notification, emp.usuario.correo, titulo, cuerpo, emp.usuario.nombre_completo)
    else:
        db.commit()
    return {"ok": True, "id": prod.id, "disponible": prod.disponible}


@router.delete("/productos/{prod_id}")
def delete_producto_admin(
    prod_id: int,
    payload: schemas.ProductoEliminarAdminRequest,
    background_tasks: BackgroundTasks,
    current_user: models.Usuario = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    prod = db.query(models.Producto).filter(models.Producto.id == prod_id).first()
    if not prod:
        raise HTTPException(status_code=404, detail="Producto no encontrado.")

    emp = prod.emprendimiento
    owner = emp.usuario if emp else None
    prod_nombre = prod.nombre
    emp_nombre = emp.nombre_comercial if emp else ""
    motivo_clean = payload.motivo.strip()

    db.delete(prod)

    if owner:
        titulo = f"Producto eliminado por incumplimiento: {prod_nombre}"
        cuerpo = (
            f"Tu producto '{prod_nombre}' del emprendimiento '{emp_nombre}' fue eliminado del catálogo público por la administración de la Mesa de Emprendimientos de la Ciudad de Loja.\n\n"
            f"Motivo por el cual no cumple: {motivo_clean}\n\n"
            "Si deseas volver a publicarlo, corrige el contenido o fotografía cumpliendo las normas del catálogo institucional."
        )
        db.add(
            models.Notificacion(
                usuario_id=owner.id,
                titulo=titulo,
                mensaje=cuerpo,
            )
        )
        db.commit()
        if owner.correo:
            background_tasks.add_task(
                send_gmail_notification,
                owner.correo,
                titulo,
                cuerpo,
                owner.nombre_completo,
            )
    else:
        db.commit()

    return {"ok": True, "deleted_id": prod_id, "notificado": bool(owner)}
