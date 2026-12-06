import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiFetch, resolveMediaUrl, uploadProductoImage } from "../api/client";
import { useAuth } from "../context/AuthContext";

const SECTORES_LOJA = [
  { label: "Loja - Centro (Parque Central)", lat: -3.99313, lng: -79.20422 },
  { label: "Loja - San Sebastián", lat: -4.00055, lng: -79.20231 },
  { label: "Loja - El Valle", lat: -3.98290, lng: -79.19950 },
  { label: "Loja - Parque Jipiro", lat: -3.97220, lng: -79.20310 },
  { label: "Loja - La Pradera", lat: -4.01140, lng: -79.20550 },
  { label: "Loja - Vilcabamba", lat: -4.26080, lng: -79.22290 },
];

async function compressImageForUpload(file) {
  // Redimensiona y comprime fotos grandes de cámara móvil a JPEG <= 1200px (~200 KB)
  return new Promise((resolve) => {
    const img = new Image();
    const objUrl = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const MAX_DIM = 1200;
        let { width, height } = img;
        if (width > MAX_DIM || height > MAX_DIM) {
          if (width >= height) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          } else {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objUrl);
            if (blob && blob.size > 0) {
              const baseName = (file.name || "producto").replace(/\.[^.]+$/, "");
              resolve(new File([blob], `${baseName}.jpg`, { type: "image/jpeg" }));
            } else {
              resolve(file);
            }
          },
          "image/jpeg",
          0.82
        );
      } catch {
        URL.revokeObjectURL(objUrl);
        resolve(file);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      resolve(file);
    };
    img.src = objUrl;
  });
}

export default function PanelEmprendedor() {
  const { usuario, emprendimiento, notificaciones, unreadCount, markNotificationRead, refreshSession, updateStoredToken, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState("catalogo");
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [eventos, setEventos] = useState([]);
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState("");

  // Producto crear / editar
  const [editProdId, setEditProdId] = useState(null);
  const [prodForm, setProdForm] = useState({
    nombre: "",
    categoria_id: 1,
    precio: "",
    descripcion: "",
    imagen_url: "",
    disponible: true,
  });

  // Perfil comercial
  const [perfilForm, setPerfilForm] = useState({
    correo: "",
    nombre_comercial: "",
    categoria_id: 1,
    descripcion: "",
    sector_canton: "",
    direccion: "",
    horario: "",
    telefono: "",
    whatsapp: "",
    redes_sociales: "",
    latitud: -3.99313,
    longitud: -79.20422,
  });
  const [consentimientoMapa, setConsentimientoMapa] = useState(true);

  const loadData = async () => {
    try {
      const [prods, cats, evs] = await Promise.all([
        apiFetch("/api/productos/mios"),
        apiFetch("/api/categorias"),
        apiFetch("/api/eventos"),
      ]);
      setProductos(prods);
      setCategorias(cats);
      setEventos(evs);
      if (cats.length > 0 && emprendimiento?.categoria_id && !editProdId) {
        setProdForm((prev) => ({ ...prev, categoria_id: emprendimiento.categoria_id }));
      }
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    loadData();
    const onFocus = () => {
      loadData();
      refreshSession();
    };
    window.addEventListener("focus", onFocus);
    const timer = setInterval(() => {
      loadData();
    }, 6000);
    return () => {
      window.removeEventListener("focus", onFocus);
      clearInterval(timer);
    };
  }, [emprendimiento?.id]);

  useEffect(() => {
    if (emprendimiento) {
      setPerfilForm({
        correo: usuario?.correo || "",
        nombre_comercial: emprendimiento.nombre_comercial || "",
        categoria_id: emprendimiento.categoria_id || 1,
        descripcion: emprendimiento.descripcion || "",
        sector_canton: emprendimiento.sector_canton || "",
        direccion: emprendimiento.direccion || "",
        horario: emprendimiento.horario || "",
        telefono: emprendimiento.telefono || "",
        whatsapp: emprendimiento.whatsapp || "",
        redes_sociales: emprendimiento.redes_sociales || "",
        latitud: emprendimiento.latitud ?? -3.99313,
        longitud: emprendimiento.longitud ?? -79.20422,
      });
    }
  }, [emprendimiento, usuario?.correo]);

  const resetProdForm = () => {
    setEditProdId(null);
    setProdForm({
      nombre: "",
      categoria_id: emprendimiento?.categoria_id || 1,
      precio: "",
      descripcion: "",
      imagen_url: "",
      disponible: true,
    });
  };

  const handleImageFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadErr("");
    setFeedback({ type: "", text: "" });
    try {
      const optimized = await compressImageForUpload(file);
      const res = await uploadProductoImage(optimized);
      setProdForm((prev) => ({ ...prev, imagen_url: res.imagen_url }));
      setFeedback({ type: "success", text: "Foto cargada correctamente. Ahora pulsa Guardar producto." });
    } catch (err) {
      const msg = err.message || "No se pudo subir la fotografía. Intenta con otra imagen JPG o PNG.";
      setUploadErr(msg);
      setFeedback({ type: "error", text: msg });
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", text: "" });
    const payload = {
      ...prodForm,
      precio: parseFloat(prodForm.precio),
    };
    try {
      if (editProdId) {
        await apiFetch(`/api/productos/${editProdId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setFeedback({ type: "success", text: "Producto actualizado correctamente." });
      } else {
        await apiFetch("/api/productos", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setFeedback({ type: "success", text: "Producto guardado correctamente." });
      }
      resetProdForm();
      await loadData();
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    }
  };

  const startEditProduct = (p) => {
    setEditProdId(p.id);
    setProdForm({
      nombre: p.nombre,
      categoria_id: p.categoria_id,
      precio: String(p.precio),
      descripcion: p.descripcion,
      imagen_url: p.imagen_url || "",
      disponible: p.disponible,
    });
    setFeedback({ type: "", text: "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleToggleDisponible = async (p) => {
    try {
      await apiFetch(`/api/productos/${p.id}`, {
        method: "PUT",
        body: JSON.stringify({ disponible: !p.disponible }),
      });
      await loadData();
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    }
  };

  const handleDeleteProduct = async (id) => {
    try {
      await apiFetch(`/api/productos/${id}`, { method: "DELETE" });
      if (editProdId === id) resetProdForm();
      setFeedback({ type: "success", text: "Producto eliminado." });
      await loadData();
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    }
  };

  const handleSavePerfil = async (e) => {
    e.preventDefault();
    if (!consentimientoMapa) {
      setFeedback({ type: "error", text: "Debes autorizar la publicación de tu ubicación y contacto comercial." });
      return;
    }
    setFeedback({ type: "", text: "" });
    try {
      const updated = await apiFetch("/api/mi-emprendimiento", {
        method: "PUT",
        body: JSON.stringify({
          ...perfilForm,
          categoria_id: Number(perfilForm.categoria_id),
          latitud: Number(perfilForm.latitud),
          longitud: Number(perfilForm.longitud),
        }),
      });
      if (updated?.access_token) {
        updateStoredToken(updated.access_token);
      }
      await refreshSession();
      setFeedback({ type: "success", text: "Perfil comercial y correo electrónico actualizados correctamente." });
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    }
  };

  const handleInscribirseFeria = async (eventoId) => {
    setFeedback({ type: "", text: "" });
    try {
      const res = await apiFetch(`/api/eventos/${eventoId}/inscribirse`, { method: "POST" });
      setFeedback({ type: "success", text: res.mensaje || "Postulación confirmada correctamente." });
      await Promise.all([loadData(), refreshSession()]);
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    }
  };

  const handleDownloadMyData = async () => {
    setFeedback({ type: "", text: "" });
    try {
      const data = await apiFetch("/api/auth/mis-datos");
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json;charset=utf-8" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `mis_datos_lopdp_${usuario?.id || "cuenta"}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      setFeedback({ type: "success", text: "Tus datos personales y prueba de consentimiento LOPDP fueron descargados en JSON." });
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    }
  };

  const handleDeleteMyAccount = async () => {
    const ok = window.confirm(
      "¿Estás seguro de eliminar permanentemente tu cuenta, tu emprendimiento y todos tus productos?\n\nEsta acción ejerce tu derecho de supresión (Art. 15 LOPDP Ecuador) y no se puede deshacer."
    );
    if (!ok) return;
    setFeedback({ type: "", text: "" });
    try {
      await apiFetch("/api/auth/mi-cuenta", { method: "DELETE" });
      logout();
      navigate("/");
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    }
  };

  const estado = emprendimiento?.estado || "pendiente";

  return (
    <div>
      <div className="page-banner">
        <div className="container page-banner-inner">
          <div>
            <div className="page-banner-eyebrow">Autogestión comercial · Rol Emprendedor</div>
            <h1>{emprendimiento?.nombre_comercial || usuario?.nombre_completo}</h1>
            <p>{emprendimiento?.sector_canton} · {emprendimiento?.direccion} · {emprendimiento?.horario}</p>
          </div>
          <span
            className={`badge ${estado === "aprobado" ? "badge-green" : estado === "pendiente" ? "badge-warn" : "badge-red"}`}
            style={{ padding: "6px 14px", fontSize: "0.82rem" }}
          >
            Estado: {estado.toUpperCase()}
          </span>
        </div>
      </div>

      <div className="container section">

      {estado === "pendiente" && (
        <div className="alert alert-warn">
          <strong>Solicitud en revisión (plazo máximo: 3 días hábiles):</strong> Tu emprendimiento está pendiente de aprobación por la Mesa de Emprendimientos de Loja. Mientras tanto puedes revisar o editar tu perfil y correo electrónico; la subida de fotografías y publicación de productos se habilitará automáticamente cuando sea aprobado.
        </div>
      )}
      {estado !== "pendiente" && estado !== "aprobado" && (
        <div className="alert alert-error">
          Tu emprendimiento se encuentra en estado <strong>{estado.toUpperCase()}</strong>. Contacta a la coordinación de la Mesa de Emprendimientos para habilitar nuevamente la publicación de productos.
        </div>
      )}

      {feedback.text && (
        <div className={`alert ${feedback.type === "error" ? "alert-error" : "alert-success"}`}>
          {feedback.text}
        </div>
      )}

      <div className="tabs">
        <button type="button" className={`tab-btn ${tab === "catalogo" ? "active" : ""}`} onClick={() => setTab("catalogo")}>
          Catálogo ({productos.length})
        </button>
        <button type="button" className={`tab-btn ${tab === "perfil" ? "active" : ""}`} onClick={() => setTab("perfil")}>
          Mi perfil comercial
        </button>
        <button type="button" className={`tab-btn ${tab === "ferias" ? "active" : ""}`} onClick={() => setTab("ferias")}>
          Ferias y capacitaciones ({eventos.length})
        </button>
        <button type="button" className={`tab-btn ${tab === "notificaciones" ? "active" : ""}`} onClick={() => setTab("notificaciones")}>
          Notificaciones {unreadCount > 0 ? `(${unreadCount})` : ""}
        </button>
      </div>

      {/* TAB 1: CATÁLOGO CRUD + SUBIDA DE FOTO (SOLO HABILITADO SI ESTÁ APROBADO) */}
      {tab === "catalogo" && (
        <div className="grid-2-asym">
          <div className="card card-body">
            {estado !== "aprobado" ? (
              <div style={{ padding: "18px 8px", textAlign: "center" }}>
                <div
                  className="badge badge-warn"
                  style={{ padding: "6px 14px", fontSize: "0.8rem", marginBottom: 12 }}
                >
                  Subida de fotos y productos bloqueada hasta aprobación
                </div>
                <h3 style={{ fontSize: "1.05rem", marginBottom: 8 }}>
                  Tu emprendimiento está en proceso de validación
                </h3>
                <p style={{ color: "var(--muted)", fontSize: "0.86rem", lineHeight: 1.55, marginBottom: 16 }}>
                  La coordinación de la Mesa de Emprendimientos revisa cada solicitud en un plazo máximo de{" "}
                  <strong>3 días hábiles</strong>. Te avisaremos por correo electrónico y en la campana de
                  notificaciones en cuanto tu cuenta sea aprobada para subir fotografías y publicar productos.
                </p>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setTab("perfil")}>
                  Revisar o editar mi perfil y correo
                </button>
              </div>
            ) : (
            <>
            <h3 style={{ fontSize: "1.02rem", marginBottom: 12 }}>
              {editProdId ? "Editar producto" : "Nuevo producto"}
            </h3>
            <form onSubmit={handleSaveProduct}>
              <div className="form-group">
                <label>Nombre del producto</label>
                <input
                  className="input"
                  value={prodForm.nombre}
                  onChange={(e) => setProdForm({ ...prodForm, nombre: e.target.value })}
                  required
                />
              </div>

              <div className="grid-2" style={{ gap: 10 }}>
                <div className="form-group">
                  <label>Precio (USD)</label>
                  <input
                    className="input"
                    type="number"
                    step="0.01"
                    min="0"
                    value={prodForm.precio}
                    onChange={(e) => setProdForm({ ...prodForm, precio: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Categoría</label>
                  <select
                    className="select"
                    value={prodForm.categoria_id}
                    onChange={(e) => setProdForm({ ...prodForm, categoria_id: Number(e.target.value) })}
                  >
                    {categorias.map((c) => (
                      <option key={c.id} value={c.id}>{c.nombre}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Subir foto desde tu celular o computadora (se optimiza automáticamente)</label>
                <input
                  type="file"
                  accept="image/*"
                  className="input"
                  onChange={handleImageFileChange}
                  disabled={uploading}
                />
                {uploading && (
                  <span style={{ fontSize: "0.78rem", color: "var(--teal)", fontWeight: 600 }}>
                    Optimizando y subiendo imagen, espera un momento...
                  </span>
                )}
                {uploadErr && (
                  <span style={{ fontSize: "0.78rem", color: "#b91c1c", fontWeight: 600, display: "block", marginTop: 4 }}>
                    {uploadErr}
                  </span>
                )}
                {!uploading && !uploadErr && prodForm.imagen_url && (
                  <span style={{ fontSize: "0.78rem", color: "#157347", fontWeight: 600, display: "block", marginTop: 4 }}>
                    ✓ Fotografía cargada correctamente
                  </span>
                )}
              </div>

              <div className="form-group">
                <label>O pegar URL de imagen (opcional)</label>
                <input
                  className="input"
                  placeholder="https://... o /static/uploads/..."
                  value={prodForm.imagen_url}
                  onChange={(e) => setProdForm({ ...prodForm, imagen_url: e.target.value })}
                />
              </div>

              {prodForm.imagen_url && (
                <div style={{ marginBottom: 12 }}>
                  <img
                    src={resolveMediaUrl(prodForm.imagen_url)}
                    alt="Vista previa"
                    style={{ width: "100%", height: 120, objectFit: "cover", borderRadius: 4, border: "1px solid var(--border)" }}
                  />
                </div>
              )}

              <div className="form-group">
                <label>Descripción</label>
                <textarea
                  className="textarea"
                  rows={3}
                  value={prodForm.descripcion}
                  onChange={(e) => setProdForm({ ...prodForm, descripcion: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: "flex", gap: 8 }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={uploading}>
                  {editProdId ? "Actualizar producto" : "Guardar producto"}
                </button>
                {editProdId && (
                  <button type="button" className="btn btn-outline" onClick={resetProdForm}>
                    Cancelar
                  </button>
                )}
              </div>
            </form>
            </>
            )}
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Precio</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {productos.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ textAlign: "center", color: "var(--muted)", padding: 20 }}>
                      No hay productos registrados.
                    </td>
                  </tr>
                ) : (
                  productos.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <strong>{p.nombre}</strong>
                        <div style={{ fontSize: "0.78rem", color: "var(--muted)" }}>{p.categoria} · {p.descripcion.slice(0, 65)}</div>
                      </td>
                      <td>${Number(p.precio).toFixed(2)}</td>
                      <td>
                        <span className={`badge ${p.disponible ? "badge-green" : "badge-gray"}`}>
                          {p.disponible ? "Visible" : "Oculto"}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => startEditProduct(p)}>
                            Editar
                          </button>
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => handleToggleDisponible(p)}>
                            {p.disponible ? "Ocultar" : "Mostrar"}
                          </button>
                          <button type="button" className="btn btn-danger-soft btn-sm" onClick={() => handleDeleteProduct(p.id)}>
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
      )}

      {/* TAB 2: EDITAR PERFIL COMERCIAL (RF-03 / TAREA E3) */}
      {tab === "perfil" && (
        <div className="card card-body">
          <h3 style={{ fontSize: "1.05rem", marginBottom: 12 }}>Editar perfil comercial y ubicación en Loja</h3>
          <form onSubmit={handleSavePerfil}>
            <div className="form-group">
              <label>Correo electrónico (para acceso y notificaciones oficiales)</label>
              <input
                className="input"
                type="email"
                value={perfilForm.correo}
                onChange={(e) => setPerfilForm({ ...perfilForm, correo: e.target.value })}
                required
              />
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label>Nombre comercial</label>
                <input
                  className="input"
                  value={perfilForm.nombre_comercial}
                  onChange={(e) => setPerfilForm({ ...perfilForm, nombre_comercial: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Categoría productiva</label>
                <select
                  className="select"
                  value={perfilForm.categoria_id}
                  onChange={(e) => setPerfilForm({ ...perfilForm, categoria_id: Number(e.target.value) })}
                >
                  {categorias.map((c) => (
                    <option key={c.id} value={c.id}>{c.nombre}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label>Horario de atención</label>
                <input
                  className="input"
                  placeholder="Ej: Lun–Sáb 09:00–18:00"
                  value={perfilForm.horario}
                  onChange={(e) => setPerfilForm({ ...perfilForm, horario: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Sector / Parroquia en Loja</label>
                <input
                  className="input"
                  value={perfilForm.sector_canton}
                  onChange={(e) => setPerfilForm({ ...perfilForm, sector_canton: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label>Teléfono de llamadas</label>
                <input
                  className="input"
                  value={perfilForm.telefono}
                  onChange={(e) => setPerfilForm({ ...perfilForm, telefono: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Número de WhatsApp (con código 593)</label>
                <input
                  className="input"
                  placeholder="593991234567"
                  value={perfilForm.whatsapp}
                  onChange={(e) => setPerfilForm({ ...perfilForm, whatsapp: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label>Dirección comercial</label>
                <input
                  className="input"
                  value={perfilForm.direccion}
                  onChange={(e) => setPerfilForm({ ...perfilForm, direccion: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Redes sociales (opcional)</label>
                <input
                  className="input"
                  placeholder="Facebook / Instagram"
                  value={perfilForm.redes_sociales}
                  onChange={(e) => setPerfilForm({ ...perfilForm, redes_sociales: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Descripción del emprendimiento</label>
              <textarea
                className="textarea"
                rows={3}
                value={perfilForm.descripcion}
                onChange={(e) => setPerfilForm({ ...perfilForm, descripcion: e.target.value })}
                required
              />
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label>Referencia rápida de sector en el mapa (Loja)</label>
                <select
                  className="select"
                  defaultValue=""
                  onChange={(e) => {
                    const sel = SECTORES_LOJA[Number(e.target.value)];
                    if (sel) {
                      setPerfilForm((prev) => ({
                        ...prev,
                        sector_canton: sel.label.split(" (")[0],
                        latitud: sel.lat,
                        longitud: sel.lng,
                      }));
                    }
                  }}
                >
                  <option value="">Seleccionar sector para autocompletar coordenadas...</option>
                  {SECTORES_LOJA.map((s, idx) => (
                    <option key={s.label} value={idx}>{s.label}</option>
                  ))}
                </select>
              </div>
              <div className="grid-2" style={{ gap: 10 }}>
                <div className="form-group">
                  <label>Latitud</label>
                  <input
                    className="input"
                    type="number"
                    step="0.00001"
                    value={perfilForm.latitud}
                    onChange={(e) => setPerfilForm({ ...perfilForm, latitud: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Longitud</label>
                  <input
                    className="input"
                    type="number"
                    step="0.00001"
                    value={perfilForm.longitud}
                    onChange={(e) => setPerfilForm({ ...perfilForm, longitud: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.85rem", marginBottom: 14, cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={consentimientoMapa}
                onChange={(e) => setConsentimientoMapa(e.target.checked)}
              />
              Autorizo publicar mi ubicación comercial aproximada, horario y contacto en la plataforma de la Mesa de Emprendimientos (RNF-05).
            </label>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <button type="submit" className="btn btn-primary">
                Guardar cambios del perfil
              </button>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${perfilForm.latitud},${perfilForm.longitud}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline btn-sm"
              >
                Previsualizar ubicación en Google Maps
              </a>
            </div>
          </form>

          {/* Derechos ARCO+ (Ley Orgánica de Protección de Datos Personales del Ecuador) */}
          <div
            style={{
              marginTop: 24,
              paddingTop: 18,
              borderTop: "1px solid var(--border)",
            }}
          >
            <h4 style={{ fontSize: "0.96rem", marginBottom: 6, color: "var(--teal-deep)" }}>
              Privacidad y Derechos de Protección de Datos (LOPDP Ecuador)
            </h4>
            <p style={{ fontSize: "0.82rem", color: "var(--muted)", marginBottom: 12 }}>
              Conforme a los Arts. 13, 15 y 17 de la LOPDP, puedes descargar una copia estructurada de tus datos y prueba de consentimiento, o eliminar tu cuenta y datos de forma definitiva.{" "}
              <Link to="/privacidad" style={{ color: "var(--teal)", fontWeight: 600 }}>
                Ver Política de Privacidad
              </Link>
            </p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleDownloadMyData}>
                Descargar mis datos (JSON)
              </button>
              <button type="button" className="btn btn-danger-soft btn-sm" onClick={handleDeleteMyAccount}>
                Eliminar mi cuenta y datos
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: FERIAS Y POSTULACIÓN (RF-08 / TAREA E4) */}
      {tab === "ferias" && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Feria / Capacitación</th>
                <th>Tipo</th>
                <th>Fecha</th>
                <th>Lugar</th>
                <th>Cupos</th>
                <th>Postulación</th>
              </tr>
            </thead>
            <tbody>
              {eventos.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", color: "var(--muted)", padding: 20 }}>
                    No hay ferias o talleres activos en este momento.
                  </td>
                </tr>
              ) : (
                eventos.map((ev) => {
                  const yaInscrito = (ev.inscritos_ids || []).includes(emprendimiento?.id);
                  const lleno = ev.inscritos_count >= ev.cupos_max;
                  return (
                    <tr key={ev.id}>
                      <td>
                        <strong>{ev.titulo}</strong>
                        <div style={{ fontSize: "0.78rem", color: "var(--muted)" }}>{ev.descripcion}</div>
                      </td>
                      <td>
                        <span className={`badge ${ev.tipo === "feria" ? "badge-warn" : "badge-green"}`}>
                          {ev.tipo.toUpperCase()}
                        </span>
                      </td>
                      <td>{new Date(ev.fecha_inicio).toLocaleDateString("es-EC", { dateStyle: "medium" })}</td>
                      <td>{ev.lugar}</td>
                      <td>{ev.inscritos_count}/{ev.cupos_max}</td>
                      <td>
                        {yaInscrito ? (
                          <span className="badge badge-green">Inscrito</span>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={lleno || estado !== "aprobado"}
                            onClick={() => handleInscribirseFeria(ev.id)}
                          >
                            {lleno ? "Cupos llenos" : "Postularme"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 4: NOTIFICACIONES (RF-09) */}
      {tab === "notificaciones" && (
        <div className="notif-list">
          {notificaciones.length === 0 ? (
            <div className="card card-body" style={{ textAlign: "center", color: "var(--muted)" }}>
              No tienes notificaciones registradas.
            </div>
          ) : (
            notificaciones.map((n) => (
              <div key={n.id} className={`notif-item ${!n.leida ? "unread" : ""}`}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                    <strong>{n.titulo}</strong>
                    {!n.leida && <span className="badge badge-blue">Nueva</span>}
                  </div>
                  <p style={{ fontSize: "0.86rem", color: "var(--text)", marginBottom: 4 }}>{n.mensaje}</p>
                  <span style={{ fontSize: "0.75rem", color: "var(--muted)" }}>
                    {new Date(n.creada_en).toLocaleString("es-EC")}
                  </span>
                </div>
                {!n.leida && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => markNotificationRead(n.id)}
                  >
                    Marcar leída
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}
      </div>
    </div>
  );
}
