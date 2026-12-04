from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from .. import models, schemas
from ..database import get_db
from ..security import get_current_user
from .emprendimientos import serialize_emp

router = APIRouter(prefix="/api/favoritos", tags=["Favoritos del Ciudadano"])


@router.get("")
def list_favoritos(
    current_user: models.Usuario = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    favs = (
        db.query(models.Favorito)
        .filter(models.Favorito.usuario_id == current_user.id)
        .order_by(models.Favorito.creado_en.desc())
        .all()
    )
    items = []
    for f in favs:
        if f.emprendimiento and f.emprendimiento.estado == "aprobado":
            data = serialize_emp(f.emprendimiento, include_products=False)
            data["favorito_id"] = f.id
            items.append(data)
    return items


@router.post("", status_code=status.HTTP_201_CREATED)
def add_favorito(
    payload: schemas.FavoritoCreate,
    current_user: models.Usuario = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    emp = (
        db.query(models.Emprendimiento)
        .filter(models.Emprendimiento.id == payload.emprendimiento_id, models.Emprendimiento.estado == "aprobado")
        .first()
    )
    if not emp:
        raise HTTPException(status_code=404, detail="Emprendimiento no encontrado o no disponible.")

    existing = (
        db.query(models.Favorito)
        .filter_by(usuario_id=current_user.id, emprendimiento_id=emp.id)
        .first()
    )
    if existing:
        return {"ok": True, "id": existing.id, "emprendimiento_id": emp.id, "ya_existia": True}

    fav = models.Favorito(usuario_id=current_user.id, emprendimiento_id=emp.id)
    db.add(fav)
    db.commit()
    db.refresh(fav)
    return {"ok": True, "id": fav.id, "emprendimiento_id": emp.id, "ya_existia": False}


@router.delete("/{emp_id}")
def remove_favorito(
    emp_id: int,
    current_user: models.Usuario = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    fav = (
        db.query(models.Favorito)
        .filter_by(usuario_id=current_user.id, emprendimiento_id=emp_id)
        .first()
    )
    if not fav:
        raise HTTPException(status_code=404, detail="Favorito no encontrado.")
    db.delete(fav)
    db.commit()
    return {"ok": True, "deleted_emprendimiento_id": emp_id}
