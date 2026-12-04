import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { SlidersHorizontal } from "lucide-react";
import { apiFetch } from "../api/client";
import { useAuth } from "../context/AuthContext";
import ProductCard from "../components/ProductCard";

export default function Catalogo() {
  const [searchParams] = useSearchParams();
  const { favoritosIds } = useAuth();
  const [q, setQ] = useState(searchParams.get("q") || "");
  const [categoriaId, setCategoriaId] = useState(searchParams.get("categoria") || "");
  const [sector, setSector] = useState("");
  const [precioMax, setPrecioMax] = useState("");
  const [soloFavoritos, setSoloFavoritos] = useState(false);
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [sectoresDisponibles, setSectoresDisponibles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([apiFetch("/api/categorias"), apiFetch("/api/emprendimientos")])
      .then(([cats, emps]) => {
        setCategorias(cats);
        const secs = Array.from(new Set(emps.map((e) => e.sector_canton).filter(Boolean))).sort();
        setSectoresDisponibles(secs);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (categoriaId) params.set("categoria_id", categoriaId);
    if (sector) params.set("sector", sector);
    if (precioMax && !Number.isNaN(Number(precioMax))) params.set("precio_max", precioMax);

    apiFetch(`/api/productos?${params.toString()}`)
      .then(setProductos)
      .catch(() => setProductos([]))
      .finally(() => setLoading(false));
  }, [q, categoriaId, sector, precioMax]);

  const productosVisibles = useMemo(() => {
    if (!soloFavoritos) return productos;
    return productos.filter((p) => favoritosIds.includes(p.emprendimiento_id));
  }, [productos, soloFavoritos, favoritosIds]);

  return (
    <div>
      <div className="page-banner">
        <div className="container page-banner-inner">
          <div>
            <div className="page-banner-eyebrow">Vitrina comercial · Loja</div>
            <h1>Catálogo de Productos</h1>
            <p>Productos locales publicados por emprendedores verificados de la Mesa de Emprendimientos</p>
          </div>
          <span className="badge badge-warn" style={{ padding: "6px 14px", fontSize: "0.82rem" }}>
            <SlidersHorizontal size={13} style={{ marginRight: 5 }} />
            {productosVisibles.length} resultados
          </span>
        </div>
      </div>

      <div className="container section">

      <div className="filters-bar-ext">
        <input
          className="input"
          placeholder="Buscar producto o emprendimiento..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />

        <select className="select" value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}>
          <option value="">Todas las categorías</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
        </select>

        <select className="select" value={sector} onChange={(e) => setSector(e.target.value)}>
          <option value="">Todos los sectores</option>
          {sectoresDisponibles.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <input
          className="input"
          type="number"
          min="0"
          step="0.50"
          placeholder="Precio máx. ($)"
          value={precioMax}
          onChange={(e) => setPrecioMax(e.target.value)}
        />

        <label style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: "0.84rem", cursor: "pointer", whiteSpace: "nowrap" }}>
          <input
            type="checkbox"
            checked={soloFavoritos}
            onChange={(e) => setSoloFavoritos(e.target.checked)}
          />
          Solo favoritos
        </label>

        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => {
            setQ("");
            setCategoriaId("");
            setSector("");
            setPrecioMax("");
            setSoloFavoritos(false);
          }}
        >
          Limpiar
        </button>
      </div>

      {loading ? (
        <p style={{ color: "var(--muted)" }}>Cargando catálogo...</p>
      ) : productosVisibles.length === 0 ? (
        <div className="card card-body" style={{ textAlign: "center", padding: 28 }}>
          <p style={{ color: "var(--muted)" }}>
            {soloFavoritos
              ? "No tienes productos de emprendimientos guardados en favoritos con los filtros actuales."
              : "No se encontraron productos con los filtros seleccionados."}
          </p>
        </div>
      ) : (
        <div className="grid-3">
          {productosVisibles.map((p) => (
            <ProductCard key={p.id} producto={p} />
          ))}
        </div>
      )}
      </div>
    </div>
  );
}
