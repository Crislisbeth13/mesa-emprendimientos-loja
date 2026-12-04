import React from "react";
import { buildWhatsAppUrl } from "../api/client";

const LOJA_CENTER = { lat: -3.99313, lng: -79.20422 };

export default function MapaLoja({ selectedItem = null }) {
  const lat = selectedItem?.latitud ?? LOJA_CENTER.lat;
  const lng = selectedItem?.longitud ?? LOJA_CENTER.lng;
  const zoom = selectedItem ? 16 : 14;

  // Google Maps embebido interactivo sin necesidad de tarjeta/API Key (compatible con VITE_GOOGLE_MAPS_API_KEY si se agrega)
  const gmapsKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  const embedSrc = gmapsKey
    ? `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(gmapsKey)}&q=${lat},${lng}&zoom=${zoom}&language=es`
    : `https://maps.google.com/maps?q=${lat},${lng}&z=${zoom}&hl=es&output=embed`;

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  const cleanWa = (selectedItem?.whatsapp || "").replace(/\D/g, "");

  return (
    <div className="gmaps-frame-wrap">
      <iframe
        title={selectedItem ? `Google Maps — ${selectedItem.titulo}` : "Google Maps — Ciudad de Loja"}
        src={embedSrc}
        className="gmaps-iframe"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
      />

      <div className="gmaps-detail-bar">
        <div>
          {selectedItem ? (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 2 }}>
                <span className={`badge ${selectedItem.kind === "feria" ? "badge-warn" : "badge-green"}`}>
                  {selectedItem.kind === "feria" ? selectedItem.tipo.toUpperCase() : "EMPRENDIMIENTO"}
                </span>
                <strong style={{ color: "var(--navy)", fontSize: "0.95rem" }}>{selectedItem.titulo}</strong>
              </div>
              <div style={{ fontSize: "0.81rem", color: "var(--muted)" }}>
                {selectedItem.subtitulo} · {selectedItem.direccion}
              </div>
            </>
          ) : (
            <div>
              <strong style={{ color: "var(--navy)", fontSize: "0.92rem" }}>Ciudad de Loja — Vista general</strong>
              <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>
                Selecciona un emprendimiento o feria de la lista para ubicar su pin exacto en Google Maps.
              </div>
            </div>
          )}
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <a href={directionsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm">
            Cómo llegar en Google Maps
          </a>
          {cleanWa && (
            <a
              href={buildWhatsAppUrl(cleanWa, `Hola ${selectedItem?.nombre || ""}, los encontré en la Mesa de Emprendimientos de Loja.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp btn-sm"
            >
              WhatsApp
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
