from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    correo: str = Field(..., min_length=5, max_length=150)
    password: str = Field(..., min_length=6, max_length=100)


class GoogleLoginRequest(BaseModel):
    credential: str = Field(..., min_length=20)


class ForgotPasswordRequest(BaseModel):
    correo: str = Field(..., min_length=5, max_length=150)


class ResetPasswordRequest(BaseModel):
    correo: str = Field(..., min_length=5, max_length=150)
    codigo: str = Field(..., min_length=6, max_length=6)
    nueva_password: str = Field(..., min_length=8, max_length=64)


class RegisterCiudadanoRequest(BaseModel):
    nombre_completo: str = Field(..., min_length=3, max_length=120)
    correo: str = Field(..., min_length=5, max_length=150)
    password: str = Field(..., min_length=6, max_length=100)


class RegisterEmprendedorRequest(BaseModel):
    nombre_completo: str = Field(..., min_length=3, max_length=120)
    correo: str = Field(..., min_length=5, max_length=150)
    password: str = Field(..., min_length=8, max_length=64)
    nombre_comercial: str = Field(..., min_length=2, max_length=140)
    categoria_id: int
    descripcion: str = Field(..., min_length=10)
    sector_canton: str = Field(default="Loja - Centro", max_length=100)
    direccion: str = Field(..., min_length=4, max_length=200)
    horario: str = Field(default="Lun–Sáb 09:00–18:00", max_length=120)
    telefono: str = Field(..., min_length=7, max_length=30)
    whatsapp: str = Field(..., min_length=7, max_length=30)
    latitud: float = -3.99313
    longitud: float = -79.20422
    consentimiento_lopdp: bool = False


class UsuarioOut(BaseModel):
    id: int
    nombre_completo: str
    correo: str
    rol: str
    activo: bool


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    usuario: UsuarioOut


class EmprendimientoUpdate(BaseModel):
    correo: Optional[str] = None
    nombre_comercial: Optional[str] = None
    categoria_id: Optional[int] = None
    descripcion: Optional[str] = None
    sector_canton: Optional[str] = None
    direccion: Optional[str] = None
    horario: Optional[str] = None
    telefono: Optional[str] = None
    whatsapp: Optional[str] = None
    redes_sociales: Optional[str] = None
    latitud: Optional[float] = None
    longitud: Optional[float] = None


class ProductoCreate(BaseModel):
    nombre: str = Field(..., min_length=2, max_length=140)
    categoria_id: int
    descripcion: str = Field(..., min_length=5)
    precio: float = Field(..., ge=0)
    imagen_url: Optional[str] = None
    disponible: bool = True


class ProductoUpdate(BaseModel):
    nombre: Optional[str] = None
    categoria_id: Optional[int] = None
    descripcion: Optional[str] = None
    precio: Optional[float] = Field(default=None, ge=0)
    imagen_url: Optional[str] = None
    disponible: Optional[bool] = None


class EventoCreate(BaseModel):
    titulo: str = Field(..., min_length=4, max_length=160)
    tipo: str = Field(default="feria")
    descripcion: str = Field(..., min_length=10)
    fecha_inicio: datetime
    fecha_fin: datetime
    lugar: str = Field(..., min_length=4, max_length=180)
    latitud: float = -3.9977
    longitud: float = -79.2014
    cupos_max: int = Field(default=40, ge=1)


class EstadoEmprendimientoUpdate(BaseModel):
    estado: str = Field(..., pattern="^(pendiente|aprobado|rechazado|suspendido)$")
    observacion: Optional[str] = None


class CategoriaCreate(BaseModel):
    nombre: str = Field(..., min_length=2, max_length=80)
    descripcion: Optional[str] = Field(default="", max_length=200)
    icono: str = Field(default="store", max_length=40)


class CategoriaUpdate(BaseModel):
    nombre: Optional[str] = Field(default=None, min_length=2, max_length=80)
    descripcion: Optional[str] = Field(default=None, max_length=200)
    icono: Optional[str] = Field(default=None, max_length=40)


class NotificacionAdminCreate(BaseModel):
    titulo: str = Field(..., min_length=3, max_length=140)
    mensaje: str = Field(..., min_length=5, max_length=1000)
    destino: str = Field(default="todos", pattern="^(todos|aprobados|pendientes|individual)$")
    usuario_id: Optional[int] = None


class FavoritoCreate(BaseModel):
    emprendimiento_id: int


class ProductoModeracionUpdate(BaseModel):
    disponible: bool
    motivo: Optional[str] = None


class ProductoEliminarAdminRequest(BaseModel):
    motivo: str = Field(..., min_length=5, max_length=500)
