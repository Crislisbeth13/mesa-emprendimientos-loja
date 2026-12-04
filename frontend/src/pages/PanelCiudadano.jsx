
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import { apiFetch, buildWhatsAppUrl } from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function PanelCiudadano() {
  const { favoritosIds, toggleFavorito } = useAuth();
  const [tab, setTab] = useState("favoritos");
  const [emprendimientos, setEmprendimientos] = useState([]);
  const [busqueda, setBusqueda] = useState("");

  useEffect(() => {
    apiFetch("/api/emprendimientos")
      .then(setEmprendimientos)
      .catch(() => setEmprendimientos([]));
  }, []);

  const abrirWhatsApp = (emp) => {
    apiFetch(`/api/emprendimientos/${emp.id}/contacto`, { method: "POST" }).catch(() => { });
    const url = buildWhatsAppUrl(
      emp.whatsapp,
      `Hola ${emp.nombre_comercial}, encontré su emprendimiento en la Mesa de Emprendimientos de Loja.`
    );
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const favoritosList = useMemo(
    () => emprendimientos.filter((e) => favoritosIds.includes(e.id)),
    [emprendimientos, favoritosIds]
  );

  const directorioFiltrado = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return emprendimientos;
    return emprendimientos.filter(
      (e) =>
        e.nombre_comercial.toLowerCase().includes(q) ||
        e.categoria.toLowerCase().includes(q) ||
        e.sector_canton.toLowerCase().includes(q)
    );
  }, [emprendimientos, busqueda]);

  const renderTable = (rows, emptyText) => (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Emprendimiento</th>
            <th>Categoría</th>
            <th>Sector / Dirección</th>
            <th>Horario</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={5} style={{ textAlign: "center", color: "var(--muted)", padding: 24 }}>
                {emptyText}
              </td>
            </tr>
          ) : (
            rows.map((e) => {
              const isFav = favoritosIds.includes(e.id);
              const telHref = e.telefono ? `tel:${e.telefono.replace(/\s+/g, "")}` : null;
              return (
                <tr key={e.id}>
                  <td>
                    <strong>{e.nombre_comercial}</strong>
                    <div style={{ fontSize: "0.78rem", color: "var(--muted)" }}>{e.descripcion?.slice(0, 75)}</div>
                  </td>
                  <td><span className="badge badge-gray">{e.categoria}</span></td>
                  <td>
                    <div>{e.sector_canton}</div>
                    <div style={{ fontSize: "0.78rem", color: "var(--muted)" }}>{e.direccion}</div>
                  </td>
                  <td style={{ fontSize: "0.82rem" }}>{e.horario}</td>
                  <td>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className={`btn-fav ${isFav ? "active" : ""}`}
                        onClick={() => toggleFavorito(e.id)}
                      >
                        {isFav ? "★ Guardado" : "☆ Favorito"}
                      </button>
                      <button type="button" className="btn btn-whatsapp btn-sm" onClick={() => abrirWhatsApp(e)}>
                        WhatsApp
                      </button>
                      {telHref && (
                        <a href={telHref} className="btn btn-outline btn-sm">
                          Llamar
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );

  return (
    <div>
      <div className="page-banner">
        <div className="container page-banner-inner">
          <div>
            <div className="page-banner-eyebrow">Acceso ciudadano libre sin cuenta</div>
            <h1>Mis Favoritos y Directorio de Loja</h1>
            <p>Tus emprendimientos favoritos se guardan automáticamente en este dispositivo para tu próxima visita.</p>
          </div>
          <span className="badge badge-warn" style={{ padding: "6px 14px", fontSize: "0.82rem" }}>
            <Heart size={13} fill="#b4863c" style={{ marginRight: 5 }} />
            {favoritosList.length} guardados
          </span>
        </div>
      </div>

      <div className="container section">

        <div style={{ display: "flex", gap: 10, marginBottom: 18, flexWrap: "wrap" }}>
          <Link to="/catalogo" className="btn btn-primary btn-sm">
            Explorar catálogo de productos
          </Link>
          <Link to="/mapa" className="btn btn-outline btn-sm">
            Ver ferias en Google Maps
          </Link>
        </div>

        <div className="tabs">
          <button type="button" className={`tab-btn ${tab === "favoritos" ? "active" : ""}`} onClick={() => setTab("favoritos")}>
            Mis favoritos ({favoritosList.length})
          </button>
          <button type="button" className={`tab-btn ${tab === "directorio" ? "active" : ""}`} onClick={() => setTab("directorio")}>
            Directorio completo ({emprendimientos.length})
          </button>
        </div>

        {tab === "favoritos" &&
          renderTable(
            favoritosList,
            "Aún no has marcado emprendimientos favoritos. Pulsa '☆ Favorito' en el catálogo o en la pestaña Directorio completo y quedarán guardados para cuando vuelvas."
          )}

        {tab === "directorio" && (
          <div>
            <div style={{ marginBottom: 12, maxWidth: 420 }}>
              <input
                className="input"
                placeholder="Filtrar directorio por nombre, categoría o sector..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />
            </div>
            {renderTable(directorioFiltrado, "No hay emprendimientos que coincidan con tu búsqueda.")}
          </div>
        )}
      </div>
    </div>
  );
}
