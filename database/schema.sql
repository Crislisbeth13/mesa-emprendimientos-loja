-- ============================================================================
-- Base de Datos: Mesa de Emprendimientos de la Ciudad de Loja
-- Motor: MySQL 8.0+ (UTF8MB4, 3FN, Integridad Referencial)
-- Autora: Cristina Lisbeth Orellana Esparza (UIDE - Loja)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS mesa_emprendimientos_loja
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE mesa_emprendimientos_loja;

-- 1. Roles del sistema (RBAC)
CREATE TABLE IF NOT EXISTS roles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(40) NOT NULL UNIQUE,
  descripcion VARCHAR(200) NOT NULL
) ENGINE=InnoDB;

-- 2. Usuarios autenticados
CREATE TABLE IF NOT EXISTS usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre_completo VARCHAR(120) NOT NULL,
  correo VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  rol_id INT NOT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_usuarios_rol FOREIGN KEY (rol_id) REFERENCES roles(id)
) ENGINE=InnoDB;

-- 3. Categorías de emprendimientos y productos
CREATE TABLE IF NOT EXISTS categorias (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(80) NOT NULL UNIQUE,
  descripcion VARCHAR(200) NULL,
  icono VARCHAR(40) NOT NULL DEFAULT 'store'
) ENGINE=InnoDB;

-- 4. Emprendimientos registrados en la Mesa de Loja
CREATE TABLE IF NOT EXISTS emprendimientos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NOT NULL UNIQUE,
  categoria_id INT NOT NULL,
  nombre_comercial VARCHAR(140) NOT NULL,
  descripcion TEXT NOT NULL,
  sector_canton VARCHAR(100) NOT NULL DEFAULT 'Loja - Centro',
  direccion VARCHAR(200) NOT NULL,
  latitud DECIMAL(10, 7) NOT NULL DEFAULT -3.9931300,
  longitud DECIMAL(10, 7) NOT NULL DEFAULT -79.2042200,
  horario VARCHAR(120) NOT NULL DEFAULT 'Lun–Sáb 09:00–18:00',
  telefono VARCHAR(30) NOT NULL,
  whatsapp VARCHAR(30) NOT NULL,
  redes_sociales VARCHAR(200) NULL,
  logo_url VARCHAR(300) NULL,
  estado ENUM('pendiente', 'aprobado', 'rechazado', 'suspendido') NOT NULL DEFAULT 'pendiente',
  visitas INT NOT NULL DEFAULT 0,
  clics_contacto INT NOT NULL DEFAULT 0,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_emp_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
  CONSTRAINT fk_emp_categoria FOREIGN KEY (categoria_id) REFERENCES categorias(id),
  INDEX idx_emp_estado (estado),
  INDEX idx_emp_sector (sector_canton)
) ENGINE=InnoDB;

-- 5. Catálogo de productos y servicios
CREATE TABLE IF NOT EXISTS productos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  emprendimiento_id INT NOT NULL,
  categoria_id INT NOT NULL,
  nombre VARCHAR(140) NOT NULL,
  descripcion TEXT NOT NULL,
  precio DECIMAL(10, 2) NOT NULL,
  imagen_url VARCHAR(400) NULL,
  disponible TINYINT(1) NOT NULL DEFAULT 1,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_prod_emp FOREIGN KEY (emprendimiento_id) REFERENCES emprendimientos(id) ON DELETE CASCADE,
  CONSTRAINT fk_prod_cat FOREIGN KEY (categoria_id) REFERENCES categorias(id),
  INDEX idx_prod_disponible (disponible)
) ENGINE=InnoDB;

-- 6. Ferias, capacitaciones y convocatorias de la Mesa
CREATE TABLE IF NOT EXISTS eventos_ferias (
  id INT AUTO_INCREMENT PRIMARY KEY,
  titulo VARCHAR(160) NOT NULL,
  tipo ENUM('feria', 'capacitacion', 'convocatoria') NOT NULL DEFAULT 'feria',
  descripcion TEXT NOT NULL,
  fecha_inicio DATETIME NOT NULL,
  fecha_fin DATETIME NOT NULL,
  lugar VARCHAR(180) NOT NULL,
  latitud DECIMAL(10, 7) NOT NULL DEFAULT -3.9967000,
  longitud DECIMAL(10, 7) NOT NULL DEFAULT -79.2016000,
  cupos_max INT NOT NULL DEFAULT 40,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 7. Inscripciones de emprendedores a ferias y talleres
CREATE TABLE IF NOT EXISTS inscripciones_eventos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  evento_id INT NOT NULL,
  emprendimiento_id INT NOT NULL,
  fecha_inscripcion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  estado ENUM('confirmada', 'cancelada') NOT NULL DEFAULT 'confirmada',
  CONSTRAINT fk_insc_evento FOREIGN KEY (evento_id) REFERENCES eventos_ferias(id) ON DELETE CASCADE,
  CONSTRAINT fk_insc_emp FOREIGN KEY (emprendimiento_id) REFERENCES emprendimientos(id) ON DELETE CASCADE,
  UNIQUE KEY uq_evento_emprendimiento (evento_id, emprendimiento_id)
) ENGINE=InnoDB;

-- 8. Notificaciones internas del aplicativo web
CREATE TABLE IF NOT EXISTS notificaciones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NOT NULL,
  titulo VARCHAR(140) NOT NULL,
  mensaje TEXT NOT NULL,
  leida TINYINT(1) NOT NULL DEFAULT 0,
  creada_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notif_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB;
