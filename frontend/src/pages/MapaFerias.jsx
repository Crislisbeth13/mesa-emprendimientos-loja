import React, { useEffect, useMemo, useState } from "react";
import { MapPin } from "lucide-react";
import { apiFetch } from "../api/client";
import MapaLoja from "../components/MapaLoja";

export default function MapaFerias() {
  const [eventos, setEventos] = useState([]);
  const [emprendimientos, setEmprendimientos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [capa, setCapa] = useState("todos"); // todos | emprendimientos | ferias
  const [categoriaId, setCategoriaId] = useState("");
  const [selectedItem, setSelectedItem] = useState(null);

  useEffect(() => {
    Promise.all([
      apiFetch("/api/eventos"),
      apiFetch("/api/emprendimientos"),
      apiFetch("/api/categorias"),
    ])
      .then(([evs, emps, cats]) => {
        setEventos(evs);
        setEmprendimientos(emps);
        setCategorias(cats);
        if (emps.length > 0) {
          const e = emps[0];
          setSelectedItem({
            key: `emp-${e.id}`,
            kind: "emprendimiento",
            titulo: e.nombre_comercial,
            subtitulo: `${e.categoria} · ${e.horario}`,
            direccion: `${e.sector_canton} — ${e.direccion}`,
            latitud: e.latitud,
            longitud: e.longitud,
            whatsapp: e.whatsapp,
          });
        }
      })
      .catch(() => {});
  }, []);

  const empFiltrados = useMemo(() => {
    if (capa === "ferias") return [];
    if (!categoriaId) return emprendimientos;
    return emprendimientos.filter((e) => String(e.categoria_id) === String(categoriaId));
  }, [emprendimientos, capa, categoriaId]);

  const evFiltrados = useMemo(() => {
    if (capa === "emprendimientos") return [];
    return eventos;
  }, [eventos, capa]);

  const listaMapa = useMemo(() => {
    const itemsEmp = empFiltrados.map((e) => ({
      key: `emp-${e.id}`,
      kind: "emprendimiento",
      tipo: "emprendimiento",
      titulo: e.nombre_comercial,
      subtitulo: `${e.categoria} · ${e.horario}`,
      direccion: `${e.sector_canton} — ${e.direccion}`,
      latitud: e.latitud,
      longitud: e.longitud,
      whatsapp: e.whatsapp,
    }));
    const itemsEv = evFiltrados.map((ev) => ({
      key: `ev-${ev.id}`,
      kind: "feria",
      tipo: ev.tipo,
      titulo: ev.titulo,
      subtitulo: `${new Date(ev.fecha_inicio).toLocaleDateString("es-EC", { dateStyle: "medium" })} · Cupos ${ev.inscritos_count}/${ev.cupos_max}`,
      direccion: ev.lugar,
      latitud: ev.latitud,
      longitud: ev.longitud,
      whatsapp: "",
    }));
    return [...itemsEmp, ...itemsEv];
  }, [empFiltrados, evFiltrados]);

  return (
    <div>
      <div className="page-banner">
        <div className="container page-banner-inner">
          <div>
            <div className="page-banner-eyebrow">Geolocalización · Google Maps</div>
            <h1>Ubicación y Ferias de Loja</h1>
            <p>Selecciona un emprendimiento o feria para ubicarlo en Google Maps y abrir la ruta paso a paso</p>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <span className="badge badge-green" style={{ padding: "5px 12px" }}>
              <MapPin size={12} style={{ marginRight: 4 }} />
              Emprendimientos ({empFiltrados.length})
            </span>
            <span className="badge badge-warn" style={{ padding: "5px 12px" }}>
              Ferias / Talleres ({evFiltrados.length})
            </span>
          </div>
        </div>
      </div>

      <div className="container section">

      <div className="filters-bar" style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button
            type="button"
            className={`btn btn-sm ${capa === "todos" ? "btn-primary" : "btn-outline"}`}
            onClick={() => setCapa("todos")}
          >
            Ver todos
          </button>
          <button
            type="button"
            className={`btn btn-sm ${capa === "emprendimientos" ? "btn-primary" : "btn-outline"}`}
            onClick={() => setCapa("emprendimientos")}
          >
            Solo emprendimientos
          </button>
          <button
            type="button"
            className={`btn btn-sm ${capa === "ferias" ? "btn-primary" : "btn-outline"}`}
            onClick={() => setCapa("ferias")}
          >
            Solo ferias y talleres
          </button>
        </div>

        <select
          className="select"
          value={categoriaId}
          onChange={(e) => setCategoriaId(e.target.value)}
          disabled={capa === "ferias"}
        >
          <option value="">Todas las categorías de negocios</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
        </select>

        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => {
            setCapa("todos");
            setCategoriaId("");
            setSelectedItem(null);
          }}
        >
          Centrar Loja
        </button>
      </div>

      {/* Layout interactivo: Lista de puntos (izquierda) + Google Maps (derecha) */}
      <div className="gmaps-layout">
        <div className="gmaps-list">
          {listaMapa.length === 0 ? (
            <div style={{ padding: 20, textAlign: "center", color: "var(--muted)", fontSize: "0.86rem" }}>
              No hay ubicaciones para el filtro seleccionado.
            </div>
          ) : (
            listaMapa.map((item) => {
              const isSelected = selectedItem?.key === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  className={`gmaps-item ${isSelected ? "active" : ""}`}
                  onClick={() => setSelectedItem(item)}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, marginBottom: 4 }}>
                    <span className={`badge ${item.kind === "feria" ? "badge-warn" : "badge-green"}`}>
                      {item.kind === "feria" ? item.tipo.toUpperCase() : "NEGOCIO"}
                    </span>
                    <span style={{ fontSize: "0.74rem", color: "var(--primary)", fontWeight: 600 }}>
                      Ver en Maps →
                    </span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "var(--navy)", marginBottom: 2 }}>
                    {item.titulo}
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "var(--muted)" }}>{item.direccion}</div>
                  <div style={{ fontSize: "0.76rem", color: "var(--primary)", marginTop: 2 }}>{item.subtitulo}</div>
                </button>
              );
            })
          )}
        </div>

        <MapaLoja selectedItem={selectedItem} />
      </div>

      <h3 style={{ fontSize: "1.08rem", marginBottom: 12 }}>Agenda de ferias y capacitaciones activas</h3>
      <div className="table-wrap" style={{ marginBottom: 24 }}>
        <table>
          <thead>
            <tr>
              <th>Evento</th>
              <th>Tipo</th>
              <th>Fecha</th>
              <th>Lugar</th>
              <th>Cupos</th>
              <th>Google Maps</th>
            </tr>
          </thead>
          <tbody>
            {eventos.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: "center", color: "var(--muted)", padding: 20 }}>
                  No hay eventos registrados.
                </td>
              </tr>
            ) : (
              eventos.map((ev) => (
                <tr key={ev.id}>
                  <td>
                    <strong>{ev.titulo}</strong>
                    <div style={{ fontSize: "0.79rem", color: "var(--muted)" }}>{ev.descripcion}</div>
                  </td>
                  <td>
                    <span
                      className={`badge ${
                        ev.tipo === "feria"
                          ? "badge-warn"
                          : ev.tipo === "capacitacion"
                          ? "badge-green"
                          : "badge-blue"
                      }`}
                    >
                      {ev.tipo.toUpperCase()}
                    </span>
                  </td>
                  <td>{new Date(ev.fecha_inicio).toLocaleDateString("es-EC", { dateStyle: "medium" })}</td>
                  <td>{ev.lugar}</td>
                  <td>{ev.inscritos_count}/{ev.cupos_max}</td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setCapa("todos");
                        setSelectedItem({
                          key: `ev-${ev.id}`,
                          kind: "feria",
                          tipo: ev.tipo,
                          titulo: ev.titulo,
                          subtitulo: `${new Date(ev.fecha_inicio).toLocaleDateString("es-EC", { dateStyle: "medium" })} · Cupos ${ev.inscritos_count}/${ev.cupos_max}`,
                          direccion: ev.lugar,
                          latitud: ev.latitud,
                          longitud: ev.longitud,
                          whatsapp: "",
                        });
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                    >
                      Ubicar en Maps
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      </div>
    </div>
  );
}
