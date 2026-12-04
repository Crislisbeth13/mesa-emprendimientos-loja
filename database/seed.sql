-- ============================================================================
-- Datos iniciales (Seed) — Mesa de Emprendimientos de la Ciudad de Loja
-- Nota: El script Python `backend/app/seed_runner.py` carga estos mismos datos
-- generando hashes bcrypt reales para las cuentas demo:
--   Admin:        admin@mesaloja.ec        / AdminLoja2026!
--   Emprendedor:  cafe@vilcabamba.ec       / Emprende2026!
--   Pendiente:    ceramica@sansebastian.ec / Emprende2026!
--   Ciudadano:    ciudadano@loja.ec        / Ciudadano2026!
-- ============================================================================

USE mesa_emprendimientos_loja;

INSERT IGNORE INTO roles (id, nombre, descripcion) VALUES
  (1, 'admin', 'Administrador institucional de la Mesa de Emprendimientos de Loja'),
  (2, 'emprendedor', 'Emprendedor, productor o artesano registrado en la Mesa'),
  (3, 'ciudadano', 'Visitante o ciudadano cliente del catálogo web');

INSERT IGNORE INTO categorias (id, nombre, descripcion, icono) VALUES
  (1, 'Café y Alimentos', 'Café de altura, horchata lojana, lácteos, miel y gastronomía artesanal', 'coffee'),
  (2, 'Artesanías', 'Cerámica, tallado en madera, bisutería y piezas identitarias de Loja', 'palette'),
  (3, 'Textiles y Moda', 'Tejidos de Saraguro, prendas bordadas y confección local', 'shirt'),
  (4, 'Cosmética Natural', 'Jabones botánicos, aceites esenciales y cuidado personal orgánico', 'leaf'),
  (5, 'Agroindustria', 'Productos procesados del campo lojano con valor agregado', 'sprout'),
  (6, 'Servicios Creativos', 'Diseño, fotografía, turismo comunitario y servicios locales', 'sparkles');

INSERT IGNORE INTO eventos_ferias (id, titulo, tipo, descripcion, fecha_inicio, fecha_fin, lugar, latitud, longitud, cupos_max, activo) VALUES
  (1, 'Feria Productiva Mesa de Emprendimientos San Sebastián', 'feria', 'Exposición y venta directa de 40 emprendimientos lojanos con degustación de café de altura, textiles y artesanías.', '2026-12-05 09:00:00', '2026-12-06 18:00:00', 'Plaza de San Sebastián, Loja', -3.9977000, -79.2014000, 40, 1),
  (2, 'Taller: Fotografía de Producto y Catálogos Digitales', 'capacitacion', 'Capacitación práctica para mejorar la presentación digital de productos en el catálogo web de la Mesa.', '2026-12-10 15:00:00', '2026-12-10 18:00:00', 'Auditorio Mesa de Emprendimientos, Parque Central de Loja', -3.9931300, -79.2042200, 35, 1),
  (3, 'Feria Navideña Emprende Loja 2026', 'feria', 'Gran vitrina navideña con emprendedores y artesanos de los 16 cantones de la provincia de Loja.', '2026-12-18 10:00:00', '2026-12-20 20:00:00', 'Parque Recreacional Jipiro, Loja', -3.9721000, -79.2028000, 60, 1),
  (4, 'Convocatoria: Sello de Calidad y Formalización 2027', 'convocatoria', 'Postulación abierta para acompañamiento técnico en registro sanitario, marca y comercialización digital.', '2026-12-01 08:00:00', '2026-12-30 17:00:00', 'Dirección de Desarrollo Productivo — Loja', -3.9942000, -79.2051000, 50, 1);
