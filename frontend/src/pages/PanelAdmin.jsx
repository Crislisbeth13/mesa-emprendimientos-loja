import React, { useEffect, useState } from "react";
import { Download, Eye, Trash2, X } from "lucide-react";
import { apiFetch, downloadCsvAdmin, resolveMediaUrl } from "../api/client";

const MOTIVOS_MODERACION = [
  "La fotografía es borrosa o no corresponde al producto ofrecido.",
  "Contenido inapropiado o fuera de las normas del catálogo institucional.",
  "Información incompleta, descripción confusa o precio incorrecto.",
  "Producto duplicado o no pertenece a producción local / emprendimiento autorizado.",
];

export default function PanelAdmin() {
  const [tab, setTab] = useState("emprendimientos");
  const [data, setData] = useState(null);
  const [categorias, setCategorias] = useState([]);
  const [productosAdmin, setProductosAdmin] = useState([]);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [observacion, setObservacion] = useState("");

  // Form crear feria (RF-08 / A2)
  const [evForm, setEvForm] = useState({
    titulo: "",
    tipo: "feria",
    fecha_inicio: "",
    fecha_fin: "",
    lugar: "Plaza de San Sebastián, Loja",
    latitud: -4.00055,
    longitud: -79.20231,
    cupos_max: 40,
    descripcion: "",
  });

  // Form notificación oficial (RF-09 / A3)
  const [notifForm, setNotifForm] = useState({
    destino: "todos",
    usuario_id: "",
    titulo: "",
    mensaje: "",
  });

  // Form categoría (RF-10)
  const [catForm, setCatForm] = useState({ nombre: "", descripcion: "" });

  // Modales de ficha de emprendimiento, inspección y eliminación de productos con motivo
  const [selectedEmpId, setSelectedEmpId] = useState(null);
  const [previewProd, setPreviewProd] = useState(null);
  const [deleteModalProd, setDeleteModalProd] = useState(null);
  const [deleteMotivo, setDeleteMotivo] = useState("");
  const [deletingProd, setDeletingProd] = useState(false);

  const loadAll = async () => {
    try {
      const [dash, cats, prods] = await Promise.all([
        apiFetch("/api/admin/dashboard"),
        apiFetch("/api/categorias"),
        apiFetch("/api/admin/productos"),
      ]);
      setData(dash);
      setCategorias(cats);
      setProductosAdmin(prods);
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    }
  };

  useEffect(() => {
    loadAll();
    const onFocus = () => loadAll();
    window.addEventListener("focus", onFocus);
    const timer = setInterval(() => {
      loadAll();
    }, 6000);
    return () => {
      window.removeEventListener("focus", onFocus);
      clearInterval(timer);
    };
  }, []);

  const cambiarEstado = async (empId, nuevoEstado) => {
    setMsg({ type: "", text: "" });
    try {
      await apiFetch(`/api/admin/emprendimientos/${empId}/estado`, {
        method: "PATCH",
        body: JSON.stringify({ estado: nuevoEstado, observacion: observacion.trim() || null }),
      });
      setObservacion("");
      setMsg({ type: "success", text: `Estado actualizado a ${nuevoEstado.toUpperCase()} y notificación enviada.` });
      await loadAll();
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    }
  };

  const handleDeleteEmprendimiento = async (emp) => {
    const ok = window.confirm(
      `¿Eliminar definitivamente "${emp.nombre_comercial}"?\n\nSe borrarán de la base de datos el emprendimiento, todos sus productos, fotografías y su cuenta asociada (${emp.correo || emp.responsable}). Esta acción no se puede deshacer.`
    );
    if (!ok) return;
    setMsg({ type: "", text: "" });
    try {
      await apiFetch(`/api/admin/emprendimientos/${emp.id}`, { method: "DELETE" });
      if (selectedEmpId === emp.id) setSelectedEmpId(null);
      setMsg({
        type: "success",
        text: `Emprendimiento "${emp.nombre_comercial}" y todos sus productos fueron eliminados de la base de datos.`,
      });
      await loadAll();
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    }
  };

  const handleExportCsv = async () => {
    setMsg({ type: "", text: "" });
    try {
      await downloadCsvAdmin();
      setMsg({ type: "success", text: "Reporte CSV descargado correctamente." });
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    }
  };

  const handleCreateEvento = async (e) => {
    e.preventDefault();
    setMsg({ type: "", text: "" });
    try {
      await apiFetch("/api/admin/eventos", {
        method: "POST",
        body: JSON.stringify({
          ...evForm,
          cupos_max: Number(evForm.cupos_max),
          latitud: Number(evForm.latitud),
          longitud: Number(evForm.longitud),
        }),
      });
      setEvForm({
        titulo: "",
        tipo: "feria",
        fecha_inicio: "",
        fecha_fin: "",
        lugar: "Plaza de San Sebastián, Loja",
        latitud: -4.00055,
        longitud: -79.20231,
        cupos_max: 40,
        descripcion: "",
      });
      setMsg({ type: "success", text: "Feria o capacitación creada y publicada en el mapa." });
      await loadAll();
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    }
  };

  const handleSendNotif = async (e) => {
    e.preventDefault();
    setMsg({ type: "", text: "" });
    try {
      const res = await apiFetch("/api/admin/notificaciones", {
        method: "POST",
        body: JSON.stringify({
          titulo: notifForm.titulo,
          mensaje: notifForm.mensaje,
          destino: notifForm.destino,
          usuario_id: notifForm.destino === "individual" ? Number(notifForm.usuario_id) : null,
        }),
      });
      setNotifForm({ destino: "todos", usuario_id: "", titulo: "", mensaje: "" });
      setMsg({ type: "success", text: `Notificación oficial enviada a ${res.enviadas} emprendedor(es).` });
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    }
  };

  const handleCreateCategoria = async (e) => {
    e.preventDefault();
    setMsg({ type: "", text: "" });
    try {
      await apiFetch("/api/admin/categorias", {
        method: "POST",
        body: JSON.stringify(catForm),
      });
      setCatForm({ nombre: "", descripcion: "" });
      setMsg({ type: "success", text: "Categoría creada correctamente." });
      await loadAll();
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    }
  };

  const handleDeleteCategoria = async (catId) => {
    setMsg({ type: "", text: "" });
    try {
      await apiFetch(`/api/admin/categorias/${catId}`, { method: "DELETE" });
      setMsg({ type: "success", text: "Categoría eliminada." });
      await loadAll();
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    }
  };

  const handleModerateProducto = async (prod) => {
    setMsg({ type: "", text: "" });
    try {
      await apiFetch(`/api/admin/productos/${prod.id}/disponible`, {
        method: "PATCH",
        body: JSON.stringify({ disponible: !prod.disponible }),
      });
      setMsg({
        type: "success",
        text: `Producto "${prod.nombre}" marcado como ${!prod.disponible ? "visible" : "oculto"}.`,
      });
      await loadAll();
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    }
  };

  const handleConfirmDeleteProducto = async (e) => {
    e.preventDefault();
    if (!deleteModalProd) return;
    if (deleteMotivo.trim().length < 5) {
      setMsg({ type: "error", text: "Debes indicar el motivo (mínimo 5 caracteres) para notificar al emprendedor." });
      return;
    }
    setDeletingProd(true);
    setMsg({ type: "", text: "" });
    try {
      await apiFetch(`/api/admin/productos/${deleteModalProd.id}`, {
        method: "DELETE",
        body: JSON.stringify({ motivo: deleteMotivo.trim() }),
      });
      setMsg({
        type: "success",
        text: `Producto "${deleteModalProd.nombre}" eliminado y notificación enviada al emprendedor (${deleteModalProd.correo || deleteModalProd.emprendimiento_nombre}).`,
      });
      setDeleteModalProd(null);
      setDeleteMotivo("");
      await loadAll();
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    } finally {
      setDeletingProd(false);
    }
  };

  if (!data) {
    return (
      <div className="container section">
        <p style={{ color: "var(--muted)" }}>Cargando panel de administración...</p>
      </div>
    );
  }

  const { kpis, emprendimientos, eventos } = data;

  return (
    <div>
      <div className="page-banner">
        <div className="container page-banner-inner">
          <div>
            <div className="page-banner-eyebrow">Gobernanza institucional · Rol Administrador</div>
            <h1>Administración — Mesa de Emprendimientos</h1>
            <p>Validación de emprendedores, gestión de ferias, notificaciones oficiales a Gmail y reportes</p>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            style={{ background: "var(--gold)", color: "var(--forest-deep)", borderColor: "var(--gold)" }}
            onClick={handleExportCsv}
          >
            <Download size={15} />
            Exportar reporte CSV
          </button>
        </div>
      </div>

      <div className="container section">

      {msg.text && (
        <div className={`alert ${msg.type === "error" ? "alert-error" : "alert-success"}`}>{msg.text}</div>
      )}

      {/* INDICADORES COMPLETOS (RF-12) */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <span>Total emprendimientos</span>
          <strong>{kpis.total_emprendimientos}</strong>
        </div>
        <div className="kpi-card">
          <span>Aprobados</span>
          <strong>{kpis.aprobados}</strong>
        </div>
        <div className="kpi-card">
          <span>Pendientes</span>
          <strong>{kpis.pendientes}</strong>
        </div>
        <div className="kpi-card">
          <span>Productos</span>
          <strong>{kpis.total_productos}</strong>
        </div>
        <div className="kpi-card">
          <span>Eventos activos</span>
          <strong>{kpis.eventos_activos}</strong>
        </div>
        <div className="kpi-card">
          <span>Clics WhatsApp</span>
          <strong>{kpis.clics_whatsapp}</strong>
        </div>
      </div>

      <div className="tabs">
        <button type="button" className={`tab-btn ${tab === "emprendimientos" ? "active" : ""}`} onClick={() => setTab("emprendimientos")}>
          Emprendimientos ({emprendimientos.length})
        </button>
        <button type="button" className={`tab-btn ${tab === "ferias" ? "active" : ""}`} onClick={() => setTab("ferias")}>
          Ferias y talleres ({eventos.length})
        </button>
        <button type="button" className={`tab-btn ${tab === "notificaciones" ? "active" : ""}`} onClick={() => setTab("notificaciones")}>
          Enviar notificación
        </button>
        <button type="button" className={`tab-btn ${tab === "moderacion" ? "active" : ""}`} onClick={() => setTab("moderacion")}>
          Categorías y moderación
        </button>
      </div>

      {/* TAB 1: VALIDACIÓN DE EMPRENDEDORES (RF-02 / TAREA A1) */}
      {tab === "emprendimientos" && (
        <div>
          <div style={{ marginBottom: 12, maxWidth: 520 }}>
            <input
              className="input"
              placeholder="Observación opcional antes de aprobar, rechazar o suspender..."
              value={observacion}
              onChange={(e) => setObservacion(e.target.value)}
            />
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Emprendimiento</th>
                  <th>Responsable</th>
                  <th>Categoría / Sector</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {emprendimientos.map((e) => {
                  const prodsCount = productosAdmin.filter(
                    (p) => p.emprendimiento_id === e.id || p.emprendimiento_nombre === e.nombre_comercial
                  ).length;
                  return (
                  <tr key={e.id}>
                    <td>
                      <button
                        type="button"
                        onClick={() => setSelectedEmpId(e.id)}
                        style={{
                          background: "none",
                          border: "none",
                          padding: 0,
                          textAlign: "left",
                          cursor: "pointer",
                          color: "var(--teal-deep)",
                          fontWeight: 700,
                          fontSize: "0.94rem",
                          textDecoration: "underline",
                          textUnderlineOffset: 3,
                        }}
                        title="Clic para ver ficha completa y productos subidos"
                      >
                        {e.nombre_comercial}
                      </button>
                      <div style={{ fontSize: "0.78rem", color: "var(--muted)" }}>
                        {e.direccion} · <strong>{prodsCount} producto(s)</strong>
                      </div>
                    </td>
                    <td>
                      {e.responsable}
                      {e.correo && <div style={{ fontSize: "0.75rem", color: "var(--muted)" }}>{e.correo}</div>}
                    </td>
                    <td>
                      <span className="badge badge-gray">{e.categoria}</span>
                      <div style={{ fontSize: "0.78rem", color: "var(--muted)", marginTop: 2 }}>{e.sector_canton}</div>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          e.estado === "aprobado"
                            ? "badge-green"
                            : e.estado === "pendiente"
                            ? "badge-warn"
                            : "badge-red"
                        }`}
                      >
                        {e.estado.toUpperCase()}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setSelectedEmpId(e.id)}
                        >
                          <Eye size={13} />
                          Ver ficha ({prodsCount})
                        </button>
                        {e.estado !== "aprobado" && (
                          <button type="button" className="btn btn-whatsapp btn-sm" onClick={() => cambiarEstado(e.id, "aprobado")}>
                            Aprobar
                          </button>
                        )}
                        {e.estado !== "rechazado" && (
                          <button type="button" className="btn btn-danger-soft btn-sm" onClick={() => cambiarEstado(e.id, "rechazado")}>
                            Rechazar
                          </button>
                        )}
                        {e.estado === "aprobado" && (
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => cambiarEstado(e.id, "suspendido")}>
                            Suspender
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-danger-soft btn-sm"
                          onClick={() => handleDeleteEmprendimiento(e)}
                          title="Eliminar emprendimiento y sus productos de la base de datos"
                        >
                          <Trash2 size={13} />
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: GESTIÓN DE FERIAS Y TALLERES (RF-08 / TAREA A2) */}
      {tab === "ferias" && (
        <div className="grid-2-asym">
          <div className="card card-body">
            <h3 style={{ fontSize: "1.02rem", marginBottom: 12 }}>Crear nueva feria o capacitación</h3>
            <form onSubmit={handleCreateEvento}>
              <div className="form-group">
                <label>Título del evento</label>
                <input
                  className="input"
                  placeholder="Ej: Feria Artesanal San Sebastián"
                  value={evForm.titulo}
                  onChange={(e) => setEvForm({ ...evForm, titulo: e.target.value })}
                  required
                />
              </div>
              <div className="grid-2" style={{ gap: 10 }}>
                <div className="form-group">
                  <label>Tipo</label>
                  <select className="select" value={evForm.tipo} onChange={(e) => setEvForm({ ...evForm, tipo: e.target.value })}>
                    <option value="feria">Feria</option>
                    <option value="capacitacion">Capacitación</option>
                    <option value="convocatoria">Convocatoria</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Cupos máximos</label>
                  <input
                    className="input"
                    type="number"
                    min="1"
                    value={evForm.cupos_max}
                    onChange={(e) => setEvForm({ ...evForm, cupos_max: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="grid-2" style={{ gap: 10 }}>
                <div className="form-group">
                  <label>Fecha y hora inicio</label>
                  <input
                    className="input"
                    type="datetime-local"
                    value={evForm.fecha_inicio}
                    onChange={(e) => setEvForm({ ...evForm, fecha_inicio: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Fecha y hora fin</label>
                  <input
                    className="input"
                    type="datetime-local"
                    value={evForm.fecha_fin}
                    onChange={(e) => setEvForm({ ...evForm, fecha_fin: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Lugar / Sede en Loja</label>
                <input
                  className="input"
                  value={evForm.lugar}
                  onChange={(e) => setEvForm({ ...evForm, lugar: e.target.value })}
                  required
                />
              </div>
              <div className="grid-2" style={{ gap: 10 }}>
                <div className="form-group">
                  <label>Latitud</label>
                  <input
                    className="input"
                    type="number"
                    step="0.00001"
                    value={evForm.latitud}
                    onChange={(e) => setEvForm({ ...evForm, latitud: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Longitud</label>
                  <input
                    className="input"
                    type="number"
                    step="0.00001"
                    value={evForm.longitud}
                    onChange={(e) => setEvForm({ ...evForm, longitud: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Descripción</label>
                <textarea
                  className="textarea"
                  rows={3}
                  value={evForm.descripcion}
                  onChange={(e) => setEvForm({ ...evForm, descripcion: e.target.value })}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: "100%" }}>
                Publicar evento
              </button>
            </form>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Evento</th>
                  <th>Fecha</th>
                  <th>Lugar</th>
                  <th>Inscritos</th>
                </tr>
              </thead>
              <tbody>
                {eventos.map((ev) => (
                  <tr key={ev.id}>
                    <td>
                      <strong>{ev.titulo}</strong>
                      <div><span className="badge badge-gray">{ev.tipo.toUpperCase()}</span></div>
                    </td>
                    <td>{new Date(ev.fecha_inicio).toLocaleDateString("es-EC", { dateStyle: "medium" })}</td>
                    <td>{ev.lugar}</td>
                    <td><strong>{ev.inscritos_count}/{ev.cupos_max}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: ENVIAR NOTIFICACIÓN OFICIAL (RF-09 / TAREA A3) */}
      {tab === "notificaciones" && (
        <div className="card card-body" style={{ maxWidth: 640 }}>
          <h3 style={{ fontSize: "1.02rem", marginBottom: 12 }}>Enviar notificación oficial a emprendedores</h3>
          <form onSubmit={handleSendNotif}>
            <div className="form-group">
              <label>Destinatarios</label>
              <select
                className="select"
                value={notifForm.destino}
                onChange={(e) => setNotifForm({ ...notifForm, destino: e.target.value })}
              >
                <option value="todos">Todos los emprendedores registrados</option>
                <option value="aprobados">Solo emprendedores aprobados</option>
                <option value="pendientes">Solo emprendedores pendientes</option>
                <option value="individual">Un emprendimiento específico</option>
              </select>
            </div>

            {notifForm.destino === "individual" && (
              <div className="form-group">
                <label>Seleccionar emprendimiento</label>
                <select
                  className="select"
                  value={notifForm.usuario_id}
                  onChange={(e) => setNotifForm({ ...notifForm, usuario_id: e.target.value })}
                  required
                >
                  <option value="">Selecciona un destinatario...</option>
                  {emprendimientos.map((e) => (
                    <option key={e.id} value={e.usuario_id}>
                      {e.nombre_comercial} ({e.responsable})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="form-group">
              <label>Título del aviso</label>
              <input
                className="input"
                placeholder="Ej: Convocatoria abierta — Feria de Diciembre"
                value={notifForm.titulo}
                onChange={(e) => setNotifForm({ ...notifForm, titulo: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>Mensaje</label>
              <textarea
                className="textarea"
                rows={4}
                placeholder="Redacta los detalles de fechas, horarios o requisitos..."
                value={notifForm.mensaje}
                onChange={(e) => setNotifForm({ ...notifForm, mensaje: e.target.value })}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary">
              Enviar notificación
            </button>
          </form>
        </div>
      )}

      {/* TAB 4: CATEGORÍAS Y MODERACIÓN DE PRODUCTOS (RF-10) */}
      {tab === "moderacion" && (
        <div className="grid-2-asym">
          <div className="card card-body">
            <h3 style={{ fontSize: "1.02rem", marginBottom: 12 }}>Categorías productivas</h3>
            <form onSubmit={handleCreateCategoria} style={{ marginBottom: 16 }}>
              <div className="form-group">
                <label>Nueva categoría</label>
                <input
                  className="input"
                  placeholder="Ej: Tecnología local"
                  value={catForm.nombre}
                  onChange={(e) => setCatForm({ ...catForm, nombre: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Descripción breve</label>
                <input
                  className="input"
                  value={catForm.descripcion}
                  onChange={(e) => setCatForm({ ...catForm, descripcion: e.target.value })}
                />
              </div>
              <button type="submit" className="btn btn-primary btn-sm" style={{ width: "100%" }}>
                Agregar categoría
              </button>
            </form>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Categoría</th>
                    <th>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {categorias.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <strong>{c.nombre}</strong>
                        <div style={{ fontSize: "0.76rem", color: "var(--muted)" }}>{c.descripcion}</div>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-danger-soft btn-sm"
                          onClick={() => handleDeleteCategoria(c.id)}
                        >
                          Eliminar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h3 style={{ fontSize: "1.02rem", marginBottom: 10 }}>
              Moderación de productos publicados ({productosAdmin.length})
            </h3>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Foto y Producto</th>
                    <th>Emprendimiento</th>
                    <th>Precio</th>
                    <th>Estado</th>
                    <th>Moderación</th>
                  </tr>
                </thead>
                <tbody>
                  {productosAdmin.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: "center", color: "var(--muted)", padding: 20 }}>
                        Todavía no hay productos subidos por emprendedores.
                      </td>
                    </tr>
                  ) : (
                    productosAdmin.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <img
                              src={resolveMediaUrl(p.imagen_url)}
                              alt={p.nombre}
                              onClick={() => setPreviewProd(p)}
                              style={{
                                width: 48,
                                height: 48,
                                objectFit: "cover",
                                borderRadius: 8,
                                border: "1px solid var(--border)",
                                cursor: "pointer",
                                flexShrink: 0,
                              }}
                              title="Clic para ampliar y revisar"
                            />
                            <div>
                              <strong>{p.nombre}</strong>
                              <div style={{ fontSize: "0.75rem", color: "var(--muted)" }}>
                                {p.categoria} · {(p.descripcion || "").slice(0, 60)}
                                {(p.descripcion || "").length > 60 ? "..." : ""}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <strong>{p.emprendimiento_nombre}</strong>
                          {p.correo && (
                            <div style={{ fontSize: "0.74rem", color: "var(--muted)" }}>{p.correo}</div>
                          )}
                        </td>
                        <td>${Number(p.precio).toFixed(2)}</td>
                        <td>
                          <span className={`badge ${p.disponible ? "badge-green" : "badge-gray"}`}>
                            {p.disponible ? "Visible" : "Oculto"}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => setPreviewProd(p)}
                              title="Ver detalle y foto"
                            >
                              <Eye size={13} />
                              Ver
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => handleModerateProducto(p)}
                            >
                              {p.disponible ? "Ocultar" : "Habilitar"}
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger-soft btn-sm"
                              onClick={() => {
                                setDeleteModalProd(p);
                                setDeleteMotivo("");
                              }}
                              title="Eliminar producto indicando motivo"
                            >
                              <Trash2 size={13} />
                              Eliminar
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Carta / Ficha completa del Emprendimiento con toda su información y productos */}
      {(() => {
        const emp = selectedEmpId ? emprendimientos.find((item) => item.id === selectedEmpId) : null;
        if (!emp) return null;
        const empProds = productosAdmin.filter(
          (p) => p.emprendimiento_id === emp.id || p.emprendimiento_nombre === emp.nombre_comercial
        );
        return (
          <div
            onClick={() => setSelectedEmpId(null)}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(15, 35, 45, 0.58)",
              backdropFilter: "blur(3px)",
              zIndex: 1450,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 16,
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                background: "#ffffff",
                borderRadius: 20,
                maxWidth: 820,
                width: "100%",
                maxHeight: "88vh",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                boxShadow: "0 24px 60px rgba(15, 35, 45, 0.3)",
              }}
            >
              {/* Encabezado de la carta */}
              <div
                style={{
                  padding: "16px 22px",
                  borderBottom: "1px solid var(--border)",
                  background: "var(--surface-alt)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <h3 style={{ margin: 0, fontSize: "1.18rem", color: "var(--teal-deep)" }}>
                      {emp.nombre_comercial}
                    </h3>
                    <span
                      className={`badge ${
                        emp.estado === "aprobado"
                          ? "badge-green"
                          : emp.estado === "pendiente"
                          ? "badge-warn"
                          : "badge-red"
                      }`}
                    >
                      {emp.estado.toUpperCase()}
                    </span>
                    <span className="badge badge-gray">{emp.categoria}</span>
                  </div>
                  <div style={{ fontSize: "0.8rem", color: "var(--muted)", marginTop: 3 }}>
                    Responsable: <strong>{emp.responsable}</strong> {emp.correo ? `· ${emp.correo}` : ""}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedEmpId(null)}
                  aria-label="Cerrar ficha"
                  style={{
                    background: "#ffffff",
                    border: "1px solid var(--border)",
                    borderRadius: "50%",
                    width: 34,
                    height: 34,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    flexShrink: 0,
                  }}
                >
                  <X size={16} />
                </button>
              </div>

              {/* Cuerpo con scroll: información + productos */}
              <div style={{ padding: "18px 22px", overflowY: "auto" }}>
                <div
                  style={{
                    background: "#f8fafc",
                    border: "1px solid var(--border)",
                    borderRadius: 14,
                    padding: 14,
                    marginBottom: 18,
                  }}
                >
                  <p style={{ marginTop: 0, marginBottom: 12, fontSize: "0.88rem", color: "var(--teal-deep)", lineHeight: 1.55 }}>
                    {emp.descripcion}
                  </p>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                      gap: "8px 16px",
                      fontSize: "0.81rem",
                      color: "var(--muted)",
                    }}
                  >
                    <div><strong>Ubicación / Sector:</strong> {emp.sector_canton}</div>
                    <div><strong>Dirección:</strong> {emp.direccion}</div>
                    <div><strong>Horario:</strong> {emp.horario}</div>
                    <div><strong>Teléfono:</strong> {emp.telefono}</div>
                    <div><strong>WhatsApp:</strong> {emp.whatsapp}</div>
                    <div><strong>Visitas / Clics WA:</strong> {emp.visitas} / {emp.clics_contacto}</div>
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${emp.latitud},${emp.longitud}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline btn-sm"
                    >
                      Ver ubicación en Google Maps
                    </a>
                    {emp.estado !== "aprobado" && (
                      <button type="button" className="btn btn-whatsapp btn-sm" onClick={() => cambiarEstado(emp.id, "aprobado")}>
                        Aprobar emprendimiento
                      </button>
                    )}
                    {emp.estado !== "rechazado" && (
                      <button type="button" className="btn btn-danger-soft btn-sm" onClick={() => cambiarEstado(emp.id, "rechazado")}>
                        Rechazar
                      </button>
                    )}
                    {emp.estado === "aprobado" && (
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => cambiarEstado(emp.id, "suspendido")}>
                        Suspender
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-danger-soft btn-sm"
                      onClick={() => handleDeleteEmprendimiento(emp)}
                    >
                      <Trash2 size={13} />
                      Eliminar emprendimiento
                    </button>
                  </div>
                </div>

                {/* Lista de productos de este emprendimiento con foto y moderación */}
                <h4 style={{ fontSize: "0.98rem", marginBottom: 12, color: "var(--teal-deep)" }}>
                  Productos publicados por este emprendimiento ({empProds.length})
                </h4>

                {empProds.length === 0 ? (
                  <div
                    style={{
                      padding: 20,
                      textAlign: "center",
                      border: "1px dashed var(--border)",
                      borderRadius: 12,
                      color: "var(--muted)",
                      fontSize: "0.84rem",
                    }}
                  >
                    Este emprendimiento todavía no ha subido productos.
                  </div>
                ) : (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))",
                      gap: 14,
                    }}
                  >
                    {empProds.map((p) => (
                      <div
                        key={p.id}
                        style={{
                          border: "1px solid var(--border)",
                          borderRadius: 14,
                          overflow: "hidden",
                          background: "#ffffff",
                          display: "flex",
                          flexDirection: "column",
                        }}
                      >
                        <img
                          src={resolveMediaUrl(p.imagen_url)}
                          alt={p.nombre}
                          onClick={() => setPreviewProd(p)}
                          style={{
                            width: "100%",
                            height: 140,
                            objectFit: "cover",
                            cursor: "pointer",
                            display: "block",
                          }}
                          title="Clic para ampliar fotografía"
                        />
                        <div style={{ padding: 12, flex: 1, display: "flex", flexDirection: "column" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 6, marginBottom: 4 }}>
                            <strong style={{ fontSize: "0.88rem", color: "var(--teal-deep)" }}>{p.nombre}</strong>
                            <strong style={{ fontSize: "0.88rem", color: "var(--orange)", whiteSpace: "nowrap" }}>
                              ${Number(p.precio).toFixed(2)}
                            </strong>
                          </div>
                          <p style={{ fontSize: "0.77rem", color: "var(--muted)", margin: "0 0 10px", lineHeight: 1.45, flex: 1 }}>
                            {p.descripcion}
                          </p>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, marginBottom: 8 }}>
                            <span className={`badge ${p.disponible ? "badge-green" : "badge-gray"}`}>
                              {p.disponible ? "Visible" : "Oculto"}
                            </span>
                            <span style={{ fontSize: "0.72rem", color: "var(--muted)" }}>{p.categoria}</span>
                          </div>
                          <div style={{ display: "flex", gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              style={{ flex: 1, fontSize: "0.74rem", padding: "5px 8px" }}
                              onClick={() => handleModerateProducto(p)}
                            >
                              {p.disponible ? "Ocultar" : "Habilitar"}
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger-soft btn-sm"
                              style={{ fontSize: "0.74rem", padding: "5px 8px" }}
                              onClick={() => {
                                setDeleteModalProd(p);
                                setDeleteMotivo("");
                              }}
                            >
                              <Trash2 size={12} />
                              Eliminar
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div
                style={{
                  padding: "12px 22px",
                  borderTop: "1px solid var(--border)",
                  background: "var(--surface-alt)",
                  display: "flex",
                  justifyContent: "flex-end",
                }}
              >
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelectedEmpId(null)}>
                  Cerrar ficha
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Modal: Ver foto y detalle completo del producto subido */}
      {previewProd && (
        <div
          onClick={() => setPreviewProd(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 35, 45, 0.55)",
            backdropFilter: "blur(3px)",
            zIndex: 1500,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#ffffff",
              borderRadius: 18,
              maxWidth: 560,
              width: "100%",
              overflow: "hidden",
              boxShadow: "0 20px 50px rgba(15, 35, 45, 0.28)",
            }}
          >
            <div
              style={{
                padding: "14px 18px",
                borderBottom: "1px solid var(--border)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "var(--surface-alt)",
              }}
            >
              <strong style={{ fontSize: "0.98rem", color: "var(--teal-deep)" }}>
                Revisión de producto
              </strong>
              <button
                type="button"
                onClick={() => setPreviewProd(null)}
                aria-label="Cerrar"
                style={{
                  background: "#ffffff",
                  border: "1px solid var(--border)",
                  borderRadius: "50%",
                  width: 30,
                  height: 30,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <X size={15} />
              </button>
            </div>

            <div style={{ padding: 18 }}>
              <img
                src={resolveMediaUrl(previewProd.imagen_url)}
                alt={previewProd.nombre}
                style={{
                  width: "100%",
                  maxHeight: 280,
                  objectFit: "cover",
                  borderRadius: 12,
                  marginBottom: 14,
                  border: "1px solid var(--border)",
                }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 6 }}>
                <h3 style={{ fontSize: "1.12rem", margin: 0 }}>{previewProd.nombre}</h3>
                <strong style={{ color: "var(--teal-dark)", fontSize: "1.08rem" }}>
                  ${Number(previewProd.precio).toFixed(2)}
                </strong>
              </div>
              <div style={{ fontSize: "0.82rem", color: "var(--orange)", fontWeight: 600, marginBottom: 8 }}>
                {previewProd.emprendimiento_nombre} · {previewProd.categoria}
              </div>
              <p style={{ fontSize: "0.86rem", color: "var(--muted)", lineHeight: 1.55, marginBottom: 14 }}>
                {previewProd.descripcion}
              </p>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setPreviewProd(null)}>
                  Cerrar
                </button>
                <button
                  type="button"
                  className="btn btn-danger-soft btn-sm"
                  onClick={() => {
                    const target = previewProd;
                    setPreviewProd(null);
                    setDeleteModalProd(target);
                    setDeleteMotivo("");
                  }}
                >
                  <Trash2 size={13} />
                  Eliminar por incumplimiento
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Eliminar producto ingresando motivo obligatorio + notificación al emprendedor */}
      {deleteModalProd && (
        <div
          onClick={() => !deletingProd && setDeleteModalProd(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 35, 45, 0.55)",
            backdropFilter: "blur(3px)",
            zIndex: 1600,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#ffffff",
              borderRadius: 18,
              maxWidth: 540,
              width: "100%",
              overflow: "hidden",
              boxShadow: "0 20px 50px rgba(15, 35, 45, 0.28)",
            }}
          >
            <div
              style={{
                padding: "14px 18px",
                borderBottom: "1px solid var(--border)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "#fef2f2",
              }}
            >
              <strong style={{ fontSize: "0.96rem", color: "#991b1b" }}>
                Eliminar producto y notificar al emprendedor
              </strong>
              <button
                type="button"
                onClick={() => !deletingProd && setDeleteModalProd(null)}
                aria-label="Cerrar"
                style={{
                  background: "#ffffff",
                  border: "1px solid #fecaca",
                  borderRadius: "50%",
                  width: 30,
                  height: 30,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  color: "#991b1b",
                }}
              >
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleConfirmDeleteProducto} style={{ padding: 18 }}>
              <p style={{ fontSize: "0.85rem", color: "var(--muted)", marginTop: 0, marginBottom: 12 }}>
                Vas a eliminar <strong>"{deleteModalProd.nombre}"</strong> de{" "}
                <strong>{deleteModalProd.emprendimiento_nombre}</strong>. Indica claramente{" "}
                <strong>por qué no cumple</strong>; el motivo se enviará automáticamente al emprendedor en su campana y por correo electrónico.
              </p>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
                {MOTIVOS_MODERACION.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setDeleteMotivo(m)}
                    style={{
                      fontSize: "0.73rem",
                      padding: "4px 9px",
                      borderRadius: 99,
                      border: "1px solid var(--border)",
                      background: deleteMotivo === m ? "var(--teal-soft)" : "var(--surface-alt)",
                      color: "var(--teal-deep)",
                      cursor: "pointer",
                    }}
                  >
                    {m}
                  </button>
                ))}
              </div>

              <div className="form-group">
                <label htmlFor="motivo_elim">Motivo de eliminación (obligatorio)</label>
                <textarea
                  id="motivo_elim"
                  className="textarea"
                  rows={3}
                  minLength={5}
                  placeholder="Explica por qué este producto no cumple con las normas del catálogo..."
                  value={deleteMotivo}
                  onChange={(e) => setDeleteMotivo(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setDeleteModalProd(null)}
                  disabled={deletingProd}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-danger-soft btn-sm" disabled={deletingProd}>
                  {deletingProd ? "Eliminando y notificando..." : "Eliminar y notificar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
