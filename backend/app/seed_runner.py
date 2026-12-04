import secrets
from sqlalchemy.orm import Session
from . import models
from .database import Base, engine, SessionLocal
from .security import hash_password


def init_and_seed():
    """Inicializa tablas, roles RBAC, categorías base y el administrador oficial (sin datos ficticios)."""
    Base.metadata.create_all(bind=engine)
    db: Session = SessionLocal()
    try:
        # 1. Roles RBAC
        roles_data = [
            ("admin", "Administrador institucional de la Mesa de Emprendimientos de Loja"),
            ("emprendedor", "Emprendedor, productor o artesano registrado en la Mesa"),
            ("ciudadano", "Visitante o ciudadano cliente del catálogo web"),
        ]
        role_map = {}
        for rname, rdesc in roles_data:
            role = db.query(models.Rol).filter_by(nombre=rname).first()
            if not role:
                role = models.Rol(nombre=rname, descripcion=rdesc)
                db.add(role)
                db.flush()
            role_map[rname] = role

        # 2. Categorías base (el administrador puede editarlas o agregar nuevas desde /admin)
        cats_data = [
            ("Café y Alimentos", "Café de altura, horchata lojana, lácteos, miel y gastronomía artesanal", "coffee"),
            ("Artesanías", "Cerámica, tallado en madera, bisutería y piezas identitarias de Loja", "palette"),
            ("Textiles y Moda", "Tejidos de Saraguro, prendas bordadas y confección local", "shirt"),
            ("Cosmética Natural", "Jabones botánicos, aceites esenciales y cuidado personal orgánico", "leaf"),
            ("Agroindustria", "Productos procesados del campo lojano con valor agregado", "sprout"),
            ("Servicios Creativos", "Diseño, fotografía, turismo comunitario y servicios locales", "sparkles"),
        ]
        for cname, cdesc, cicon in cats_data:
            cat = db.query(models.Categoria).filter_by(nombre=cname).first()
            if not cat:
                db.add(models.Categoria(nombre=cname, descripcion=cdesc, icono=cicon))
                db.flush()

        # 3. Administrador oficial (acceso exclusivo vía Google OAuth con mesaemprendimientosloja@gmail.com)
        admin_email = "mesaemprendimientosloja@gmail.com"
        admin_user = db.query(models.Usuario).filter_by(correo=admin_email).first()
        if not admin_user:
            admin_user = models.Usuario(
                nombre_completo="Coordinación Mesa de Emprendimientos Loja",
                correo=admin_email,
                password_hash=hash_password(secrets.token_urlsafe(32)),
                rol_id=role_map["admin"].id,
                activo=True,
            )
            db.add(admin_user)
            db.flush()

        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()
