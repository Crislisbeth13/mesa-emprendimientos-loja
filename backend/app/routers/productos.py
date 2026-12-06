from pathlib import Path
from typing import Optional
from fastapi import APIRouter, Depends, File, HTTPException, Query, Response, UploadFile, status
from sqlalchemy.orm import Session
from .. import models, schemas
from ..database import get_db
from ..security import require_role

router = APIRouter(prefix="/api/productos", tags=["Catálogo de Productos"])

ALLOWED_IMAGE_EXTS = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".jfif": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
}
ALLOWED_MIME_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_IMAGE_BYTES = 8 * 1024 * 1024  # 8 MB


def serialize_product(p: models.Producto):
    emp = p.emprendimiento
    return {
        "id": p.id,
        "nombre": p.nombre,
        "descripcion": p.descripcion,
        "precio": float(p.precio),
        "imagen_url": p.imagen_url or "",
        "disponible": p.disponible,
        "categoria_id": p.categoria_id,
        "categoria": p.categoria.nombre if p.categoria else "",
        "emprendimiento_id": emp.id if emp else None,
        "emprendimiento_nombre": emp.nombre_comercial if emp else "",
        "sector_canton": emp.sector_canton if emp else "",
        "whatsapp": emp.whatsapp if emp else "",
        "telefono": emp.telefono if emp else "",
        "direccion": emp.direccion if emp else "",
        "horario": emp.horario if emp else "",
        "latitud": float(emp.latitud) if emp else -3.99313,
        "longitud": float(emp.longitud) if emp else -79.20422,
    }


@router.get("")
def list_public_productos(
    q: Optional[str] = Query(default=None),
    categoria_id: Optional[int] = Query(default=None),
    sector: Optional[str] = Query(default=None),
    precio_max: Optional[float] = Query(default=None),
    db: Session = Depends(get_db),
):
    query = (
        db.query(models.Producto)
        .join(models.Emprendimiento)
        .filter(models.Emprendimiento.estado == "aprobado", models.Producto.disponible == True)
    )
    if categoria_id:
        query = query.filter(models.Producto.categoria_id == categoria_id)
    if sector:
        query = query.filter(models.Emprendimiento.sector_canton.ilike(f"%{sector}%"))
    if precio_max is not None:
        query = query.filter(models.Producto.precio <= precio_max)

    items = query.order_by(models.Producto.id.desc()).all()
    if q:
        ql = q.strip().lower()
        items = [
            p for p in items
            if ql in p.nombre.lower()
            or ql in p.descripcion.lower()
            or ql in p.emprendimiento.nombre_comercial.lower()
            or ql in p.emprendimiento.sector_canton.lower()
        ]
    return [serialize_product(p) for p in items]


@router.get("/mios")
def list_my_productos(
    current_user: models.Usuario = Depends(require_role("emprendedor")),
    db: Session = Depends(get_db),
):
    emp = current_user.emprendimiento
    if not emp:
        return []
    prods = (
        db.query(models.Producto)
        .filter(models.Producto.emprendimiento_id == emp.id)
        .order_by(models.Producto.id.desc())
        .all()
    )
    return [serialize_product(p) for p in prods]


@router.post("/subir-imagen", status_code=status.HTTP_201_CREATED)
async def upload_producto_image(
    file: UploadFile = File(...),
    current_user: models.Usuario = Depends(require_role("emprendedor")),
    db: Session = Depends(get_db),
):
    emp = current_user.emprendimiento
    if not emp or emp.estado != "aprobado":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Tu emprendimiento aún está pendiente de aprobación (plazo máximo: 3 días hábiles). Podrás subir fotografías en cuanto sea aprobado.",
        )
    ext = Path(file.filename or "").suffix.lower()
    mime = (file.content_type or "").lower().split(";")[0].strip()
    resolved_mime = ALLOWED_IMAGE_EXTS.get(ext) or (mime if mime in ALLOWED_MIME_TYPES else None)
    if not resolved_mime:
        raise HTTPException(
            status_code=400,
            detail="Formato de imagen no permitido. Usa una foto JPG, PNG o WEBP.",
        )
    content = await file.read()
    if len(content) > MAX_IMAGE_BYTES:
        raise HTTPException(
            status_code=400,
            detail="La imagen supera el tamaño máximo permitido de 8 MB.",
        )
    img = models.ImagenProducto(
        usuario_id=current_user.id,
        content_type=resolved_mime,
        datos=content,
    )
    db.add(img)
    db.commit()
    db.refresh(img)
    return {"ok": True, "imagen_url": f"/api/productos/imagen/{img.id}"}


@router.get("/imagen/{img_id}")
def get_producto_image(img_id: int, db: Session = Depends(get_db)):
    img = db.query(models.ImagenProducto).filter(models.ImagenProducto.id == img_id).first()
    if not img:
        raise HTTPException(status_code=404, detail="Imagen no encontrada.")
    return Response(
        content=img.datos,
        media_type=img.content_type,
        headers={"Cache-Control": "public, max-age=86400"},
    )


@router.post("", status_code=status.HTTP_201_CREATED)
def create_producto(
    payload: schemas.ProductoCreate,
    current_user: models.Usuario = Depends(require_role("emprendedor")),
    db: Session = Depends(get_db),
):
    emp = current_user.emprendimiento
    if not emp:
        raise HTTPException(status_code=404, detail="No tienes emprendimiento asociado.")
    if emp.estado != "aprobado":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Tu emprendimiento debe estar APROBADO (plazo máximo de revisión: 3 días hábiles) para publicar productos.",
        )
    prod = models.Producto(
        emprendimiento_id=emp.id,
        categoria_id=payload.categoria_id,
        nombre=payload.nombre.strip(),
        descripcion=payload.descripcion.strip(),
        precio=payload.precio,
        imagen_url=(payload.imagen_url or "").strip() or None,
        disponible=payload.disponible,
    )
    db.add(prod)
    db.commit()
    db.refresh(prod)
    return serialize_product(prod)


@router.put("/{prod_id}")
def update_producto(
    prod_id: int,
    payload: schemas.ProductoUpdate,
    current_user: models.Usuario = Depends(require_role("emprendedor")),
    db: Session = Depends(get_db),
):
    emp = current_user.emprendimiento
    prod = (
        db.query(models.Producto)
        .filter(models.Producto.id == prod_id, models.Producto.emprendimiento_id == emp.id)
        .first()
    )
    if not prod:
        raise HTTPException(status_code=404, detail="Producto no encontrado o no pertenece a tu emprendimiento.")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(prod, field, value)
    db.commit()
    db.refresh(prod)
    return serialize_product(prod)


@router.delete("/{prod_id}")
def delete_producto(
    prod_id: int,
    current_user: models.Usuario = Depends(require_role("emprendedor")),
    db: Session = Depends(get_db),
):
    emp = current_user.emprendimiento
    prod = (
        db.query(models.Producto)
        .filter(models.Producto.id == prod_id, models.Producto.emprendimiento_id == emp.id)
        .first()
    )
    if not prod:
        raise HTTPException(status_code=404, detail="Producto no encontrado.")
    db.delete(prod)
    db.commit()
    return {"ok": True, "deleted_id": prod_id}
