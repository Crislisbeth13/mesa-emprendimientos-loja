from datetime import datetime
from sqlalchemy import (
    Column, Integer, String, Text, Boolean, DateTime, Numeric, ForeignKey, UniqueConstraint, LargeBinary
)
from sqlalchemy.orm import relationship
from .database import Base


class Rol(Base):
    __tablename__ = "roles"

    id = Column(Integer, primary_key=True, autoincrement=True)
    nombre = Column(String(40), nullable=False, unique=True)
    descripcion = Column(String(200), nullable=False)

    usuarios = relationship("Usuario", back_populates="rol")


class Usuario(Base):
    __tablename__ = "usuarios"

    id = Column(Integer, primary_key=True, autoincrement=True)
    nombre_completo = Column(String(120), nullable=False)
    correo = Column(String(150), nullable=False, unique=True, index=True)
    password_hash = Column(String(255), nullable=False)
    rol_id = Column(Integer, ForeignKey("roles.id"), nullable=False)
    activo = Column(Boolean, nullable=False, default=True)
    consentimiento_lopdp = Column(Boolean, nullable=False, default=False)
    consentimiento_fecha = Column(DateTime, nullable=True)
    consentimiento_ip = Column(String(64), nullable=True)
    consentimiento_version = Column(String(30), nullable=True)
    creado_en = Column(DateTime, nullable=False, default=datetime.utcnow)

    rol = relationship("Rol", back_populates="usuarios")
    emprendimiento = relationship("Emprendimiento", back_populates="usuario", uselist=False, cascade="all, delete-orphan")
    notificaciones = relationship("Notificacion", back_populates="usuario", cascade="all, delete-orphan")
    favoritos = relationship("Favorito", back_populates="usuario", cascade="all, delete-orphan")


class Categoria(Base):
    __tablename__ = "categorias"

    id = Column(Integer, primary_key=True, autoincrement=True)
    nombre = Column(String(80), nullable=False, unique=True)
    descripcion = Column(String(200), nullable=True)
    icono = Column(String(40), nullable=False, default="store")

    emprendimientos = relationship("Emprendimiento", back_populates="categoria")
    productos = relationship("Producto", back_populates="categoria")


class Emprendimiento(Base):
    __tablename__ = "emprendimientos"

    id = Column(Integer, primary_key=True, autoincrement=True)
    usuario_id = Column(Integer, ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=False, unique=True)
    categoria_id = Column(Integer, ForeignKey("categorias.id"), nullable=False)
    nombre_comercial = Column(String(140), nullable=False)
    descripcion = Column(Text, nullable=False)
    sector_canton = Column(String(100), nullable=False, default="Loja - Centro")
    direccion = Column(String(200), nullable=False)
    latitud = Column(Numeric(10, 7), nullable=False, default=-3.9931300)
    longitud = Column(Numeric(10, 7), nullable=False, default=-79.2042200)
    horario = Column(String(120), nullable=False, default="Lun–Sáb 09:00–18:00")
    telefono = Column(String(30), nullable=False)
    whatsapp = Column(String(30), nullable=False)
    redes_sociales = Column(String(200), nullable=True)
    logo_url = Column(String(300), nullable=True)
    estado = Column(String(20), nullable=False, default="pendiente", index=True)
    visitas = Column(Integer, nullable=False, default=0)
    clics_contacto = Column(Integer, nullable=False, default=0)
    creado_en = Column(DateTime, nullable=False, default=datetime.utcnow)
    actualizado_en = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    usuario = relationship("Usuario", back_populates="emprendimiento")
    categoria = relationship("Categoria", back_populates="emprendimientos")
    productos = relationship("Producto", back_populates="emprendimiento", cascade="all, delete-orphan")
    inscripciones = relationship("InscripcionEvento", back_populates="emprendimiento", cascade="all, delete-orphan")
    favoritos = relationship("Favorito", back_populates="emprendimiento", cascade="all, delete-orphan")


class Producto(Base):
    __tablename__ = "productos"

    id = Column(Integer, primary_key=True, autoincrement=True)
    emprendimiento_id = Column(Integer, ForeignKey("emprendimientos.id", ondelete="CASCADE"), nullable=False)
    categoria_id = Column(Integer, ForeignKey("categorias.id"), nullable=False)
    nombre = Column(String(140), nullable=False)
    descripcion = Column(Text, nullable=False)
    precio = Column(Numeric(10, 2), nullable=False)
    imagen_url = Column(String(400), nullable=True)
    disponible = Column(Boolean, nullable=False, default=True, index=True)
    creado_en = Column(DateTime, nullable=False, default=datetime.utcnow)

    emprendimiento = relationship("Emprendimiento", back_populates="productos")
    categoria = relationship("Categoria", back_populates="productos")


class EventoFeria(Base):
    __tablename__ = "eventos_ferias"

    id = Column(Integer, primary_key=True, autoincrement=True)
    titulo = Column(String(160), nullable=False)
    tipo = Column(String(30), nullable=False, default="feria")
    descripcion = Column(Text, nullable=False)
    fecha_inicio = Column(DateTime, nullable=False)
    fecha_fin = Column(DateTime, nullable=False)
    lugar = Column(String(180), nullable=False)
    latitud = Column(Numeric(10, 7), nullable=False, default=-3.9967000)
    longitud = Column(Numeric(10, 7), nullable=False, default=-79.2016000)
    cupos_max = Column(Integer, nullable=False, default=40)
    activo = Column(Boolean, nullable=False, default=True)
    creado_en = Column(DateTime, nullable=False, default=datetime.utcnow)

    inscripciones = relationship("InscripcionEvento", back_populates="evento", cascade="all, delete-orphan")


class InscripcionEvento(Base):
    __tablename__ = "inscripciones_eventos"
    __table_args__ = (UniqueConstraint("evento_id", "emprendimiento_id", name="uq_evento_emprendimiento"),)

    id = Column(Integer, primary_key=True, autoincrement=True)
    evento_id = Column(Integer, ForeignKey("eventos_ferias.id", ondelete="CASCADE"), nullable=False)
    emprendimiento_id = Column(Integer, ForeignKey("emprendimientos.id", ondelete="CASCADE"), nullable=False)
    fecha_inscripcion = Column(DateTime, nullable=False, default=datetime.utcnow)
    estado = Column(String(20), nullable=False, default="confirmada")

    evento = relationship("EventoFeria", back_populates="inscripciones")
    emprendimiento = relationship("Emprendimiento", back_populates="inscripciones")


class Notificacion(Base):
    __tablename__ = "notificaciones"

    id = Column(Integer, primary_key=True, autoincrement=True)
    usuario_id = Column(Integer, ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=False)
    titulo = Column(String(140), nullable=False)
    mensaje = Column(Text, nullable=False)
    leida = Column(Boolean, nullable=False, default=False)
    creada_en = Column(DateTime, nullable=False, default=datetime.utcnow)

    usuario = relationship("Usuario", back_populates="notificaciones")


class Favorito(Base):
    __tablename__ = "favoritos"
    __table_args__ = (UniqueConstraint("usuario_id", "emprendimiento_id", name="uq_usuario_emp_fav"),)

    id = Column(Integer, primary_key=True, autoincrement=True)
    usuario_id = Column(Integer, ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=False)
    emprendimiento_id = Column(Integer, ForeignKey("emprendimientos.id", ondelete="CASCADE"), nullable=False)
    creado_en = Column(DateTime, nullable=False, default=datetime.utcnow)

    usuario = relationship("Usuario", back_populates="favoritos")
    emprendimiento = relationship("Emprendimiento", back_populates="favoritos")


class ImagenProducto(Base):
    """Almacenamiento persistente en MySQL para fotografías subidas (evita pérdida en reinicios de nube)."""
    __tablename__ = "imagenes_productos"

    id = Column(Integer, primary_key=True, autoincrement=True)
    usuario_id = Column(Integer, ForeignKey("usuarios.id", ondelete="SET NULL"), nullable=True)
    content_type = Column(String(60), nullable=False, default="image/jpeg")
    datos = Column(LargeBinary(length=16777215), nullable=False)
    creado_en = Column(DateTime, nullable=False, default=datetime.utcnow)
