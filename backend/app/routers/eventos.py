from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from sqlalchemy.orm import Session
from .. import models, schemas
from ..database import get_db
from ..email_service import send_gmail_notification
from ..security import require_role

router = APIRouter(prefix="/api/eventos", tags=["Ferias y Capacitaciones"])


def serialize_evento(ev: models.EventoFeria):
    inscritos = [i for i in ev.inscripciones if i.estado == "confirmada"]
    return {
        "id": ev.id,
        "titulo": ev.titulo,
        "tipo": ev.tipo,
        "descripcion": ev.descripcion,
        "fecha_inicio": ev.fecha_inicio.isoformat(),
        "fecha_fin": ev.fecha_fin.isoformat(),
        "lugar": ev.lugar,
        "latitud": float(ev.latitud),
        "longitud": float(ev.longitud),
        "cupos_max": ev.cupos_max,
        "inscritos_count": len(inscritos),
        "inscritos_ids": [i.emprendimiento_id for i in inscritos],
        "activo": ev.activo,
    }


@router.get("")
def list_eventos(db: Session = Depends(get_db)):
    evs = (
        db.query(models.EventoFeria)
        .filter(models.EventoFeria.activo == True)
        .order_by(models.EventoFeria.fecha_inicio.asc())
        .all()
    )
    return [serialize_evento(e) for e in evs]


@router.post("/{evento_id}/inscribirse", status_code=status.HTTP_201_CREATED)
def inscribirse_evento(
    evento_id: int,
    background_tasks: BackgroundTasks,
    current_user: models.Usuario = Depends(require_role("emprendedor")),
    db: Session = Depends(get_db),
):
    emp = current_user.emprendimiento
    if not emp:
        raise HTTPException(status_code=404, detail="No tienes emprendimiento asociado.")
    if emp.estado != "aprobado":
        raise HTTPException(
            status_code=403,
            detail="Tu emprendimiento debe estar aprobado por la Mesa para inscribirse en ferias o talleres.",
        )

    ev = db.query(models.EventoFeria).filter(models.EventoFeria.id == evento_id, models.EventoFeria.activo == True).first()
    if not ev:
        raise HTTPException(status_code=404, detail="Evento o feria no encontrado.")

    ya = (
        db.query(models.InscripcionEvento)
        .filter_by(evento_id=evento_id, emprendimiento_id=emp.id)
        .first()
    )
    if ya:
        raise HTTPException(status_code=409, detail="Ya estás inscrito en este evento.")

    activos = len([i for i in ev.inscripciones if i.estado == "confirmada"])
    if activos >= ev.cupos_max:
        raise HTTPException(status_code=400, detail="Cupos agotados para este evento.")

    insc = models.InscripcionEvento(evento_id=evento_id, emprendimiento_id=emp.id, estado="confirmada")
    db.add(insc)
    titulo_ev = f"Inscripción confirmada: {ev.titulo}"
    msg_ev = f"Se confirmó el cupo de '{emp.nombre_comercial}' en {ev.lugar}."
    db.add(
        models.Notificacion(
            usuario_id=current_user.id,
            titulo=titulo_ev,
            mensaje=msg_ev,
        )
    )
    db.commit()
    background_tasks.add_task(
        send_gmail_notification,
        current_user.correo,
        titulo_ev,
        msg_ev,
        current_user.nombre_completo,
    )
    return {"ok": True, "mensaje": "Inscripción confirmada correctamente."}
