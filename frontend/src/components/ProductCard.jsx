import React from "react";
import { Clock, Heart, Image as ImageIcon, MapPin, MessageCircle, Phone } from "lucide-react";
import { apiFetch, buildWhatsAppUrl, resolveMediaUrl } from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function ProductCard({ producto }) {
  const { favoritosIds, toggleFavorito } = useAuth();
  const isFav = favoritosIds.includes(producto.emprendimiento_id);

  const registerContact = () => {
    if (producto.emprendimiento_id) {
      apiFetch(`/api/emprendimientos/${producto.emprendimiento_id}/contacto`, { method: "POST" }).catch(() => {});
    }
  };

  const waUrl = buildWhatsAppUrl(
    producto.whatsapp,
    `Hola ${producto.emprendimiento_nombre}, vi "${producto.nombre}" ($${Number(producto.precio).toFixed(2)}) en la Mesa de Emprendimientos de Loja.`
  );

  const telHref = producto.telefono ? `tel:${producto.telefono.replace(/\s+/g, "")}` : null;

  return (
    <article className="card">
      <div className="product-img-wrap">
        {producto.imagen_url ? (
          <img
            src={resolveMediaUrl(producto.imagen_url)}
            alt={producto.nombre}
            loading="lazy"
          />
        ) : (
          <div
            style={{
              width: "100%",
              height: "100%",
              minHeight: 200,
              background: "linear-gradient(135deg, #f3f7f9 0%, #e9f2f5 100%)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              color: "#6b7f8a",
              fontSize: "0.82rem",
              fontWeight: 500,
            }}
          >
            <ImageIcon size={28} strokeWidth={1.6} color="#007c9b" />
            <span>Sin fotografía</span>
          </div>
        )}
        <span className="product-cat-float">{producto.categoria || "General"}</span>
        {producto.emprendimiento_id && (
          <button
            type="button"
            className={`product-fav-float ${isFav ? "active" : ""}`}
            onClick={() => toggleFavorito(producto.emprendimiento_id)}
            title={isFav ? "Quitar de favoritos" : "Guardar en favoritos"}
            aria-label={isFav ? "Quitar de favoritos" : "Guardar en favoritos"}
          >
            <Heart size={13} fill={isFav ? "#e86f15" : "none"} />
            {isFav ? "Guardado" : "Favorito"}
          </button>
        )}
      </div>

      <div className="card-body">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, marginBottom: 4 }}>
          <h3 style={{ fontSize: "1.06rem", lineHeight: 1.25 }}>{producto.nombre}</h3>
          <strong style={{ fontSize: "1.06rem", color: "var(--teal-dark)", whiteSpace: "nowrap", fontFamily: "'Playfair Display', serif" }}>
            ${Number(producto.precio).toFixed(2)}
          </strong>
        </div>

        <div style={{ fontSize: "0.82rem", color: "var(--orange)", fontWeight: 600, marginBottom: 8 }}>
          {producto.emprendimiento_nombre}
        </div>

        <p style={{ fontSize: "0.84rem", color: "var(--muted)", marginBottom: 12, minHeight: 38 }}>
          {producto.descripcion}
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: 4, marginBottom: 14 }}>
          <div className="product-meta-row">
            <MapPin size={13} color="#007c9b" />
            <span>{producto.sector_canton}</span>
          </div>
          {producto.horario && (
            <div className="product-meta-row">
              <Clock size={13} color="#e86f15" />
              <span>{producto.horario}</span>
            </div>
          )}
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={registerContact}
            className="btn btn-whatsapp btn-sm"
            style={{ flex: 1 }}
          >
            <MessageCircle size={15} />
            WhatsApp
          </a>
          {telHref && (
            <a href={telHref} onClick={registerContact} className="btn btn-outline btn-sm">
              <Phone size={14} />
              Llamar
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
