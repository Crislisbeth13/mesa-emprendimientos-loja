import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Crosshair, ExternalLink, MapPin } from "lucide-react";

const SECTORES_LOJA = [
  { nombre: "Loja - Centro Histórico", lat: -3.99313, lng: -79.20422 },
  { nombre: "Loja - San Sebastián", lat: -3.9974, lng: -79.2016 },
  { nombre: "Loja - El Valle", lat: -3.9848, lng: -79.1989 },
  { nombre: "Loja - Puerta de la Ciudad", lat: -3.9866, lng: -79.2045 },
  { nombre: "Loja - La Pradera", lat: -4.0124, lng: -79.2055 },
  { nombre: "Loja - Jipiro", lat: -3.9722, lng: -79.2036 },
  { nombre: "Loja - Zamora Huayco", lat: -4.0068, lng: -79.1932 },
  { nombre: "Loja - Sauces Norte", lat: -3.9635, lng: -79.2115 },
  { nombre: "Loja - Vilcabamba", lat: -4.2608, lng: -79.2227 },
  { nombre: "Catamayo", lat: -3.9864, lng: -79.3592 },
  { nombre: "Malacatos", lat: -4.2194, lng: -79.2615 },
];

function findNearestSector(lat, lng) {
  let best = SECTORES_LOJA[0];
  let bestDist = Infinity;
  for (const s of SECTORES_LOJA) {
    const d = (s.lat - lat) ** 2 + (s.lng - lng) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return best.nombre;
}

async function reverseGeocode(lat, lng) {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=es`,
      { headers: { Accept: "application/json" } }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const a = data.address || {};
    const ciudad = a.city || a.town || a.village || a.county || "Loja";
    const lugar = data.name || a.leisure || a.amenity || a.tourism || "";
    const barrio =
      a.neighbourhood || a.suburb || a.quarter || a.city_district || a.hamlet || "";
    const calle = a.road || a.pedestrian || "";

    const etiquetaSector = lugar || barrio || calle;
    const sectorDetectado = etiquetaSector
      ? `${ciudad} - ${etiquetaSector}`
      : findNearestSector(lat, lng);

    const partesDir = [
      lugar,
      calle && calle !== lugar ? calle : "",
      a.house_number || "",
      barrio && barrio !== lugar ? barrio : "",
    ].filter(Boolean);
    const direccionDetectada =
      partesDir.length > 0
        ? partesDir.join(", ")
        : data.display_name?.split(",").slice(0, 2).join(", ") || "";

    return { sectorDetectado, direccionDetectada };
  } catch {
    return null;
  }
}

function createPinIcon() {
  return L.divIcon({
    className: "loja-map-pin-wrapper",
    html: `<div style="
      width: 28px;
      height: 28px;
      background: #e86f15;
      border: 3px solid #ffffff;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      box-shadow: 0 4px 12px rgba(21, 49, 61, 0.35);
    "></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
  });
}

export default function SelectorUbicacionMapa({
  sector,
  latitud,
  longitud,
  onChangeUbicacion,
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const onChangeRef = useRef(onChangeUbicacion);
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    onChangeRef.current = onChangeUbicacion;
  }, [onChangeUbicacion]);

  const applyCoordinates = async (lat, lng, autoDetectSector = true) => {
    const rLat = Number(lat.toFixed(5));
    const rLng = Number(lng.toFixed(5));
    const nearest = findNearestSector(rLat, rLng);

    if (autoDetectSector) {
      onChangeRef.current({ latitud: rLat, longitud: rLng, sector_canton: nearest });
      setStatusMsg("Detectando sector y calle...");
      const geo = await reverseGeocode(rLat, rLng);
      if (geo) {
        const patch = {
          latitud: rLat,
          longitud: rLng,
          sector_canton: geo.sectorDetectado || nearest,
        };
        if (geo.direccionDetectada) {
          patch.direccion = geo.direccionDetectada;
        }
        onChangeRef.current(patch);
        setStatusMsg(`Sector detectado: ${patch.sector_canton}`);
      } else {
        setStatusMsg(`Sector cercano: ${nearest}`);
      }
    } else {
      onChangeRef.current({ latitud: rLat, longitud: rLng });
    }
  };

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [latitud, longitud],
      zoom: 15,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}", {
      attribution: "&copy; Google Maps · Loja",
      maxZoom: 20,
    }).addTo(map);

    const marker = L.marker([latitud, longitud], {
      draggable: true,
      icon: createPinIcon(),
    }).addTo(map);

    map.on("click", (e) => {
      marker.setLatLng([e.latlng.lat, e.latlng.lng]);
      applyCoordinates(e.latlng.lat, e.latlng.lng, true);
    });

    marker.on("dragend", () => {
      const pos = marker.getLatLng();
      applyCoordinates(pos.lat, pos.lng, true);
    });

    mapInstanceRef.current = map;
    markerRef.current = marker;

    setTimeout(() => map.invalidateSize(), 150);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!mapInstanceRef.current || !markerRef.current) return;
    const cur = markerRef.current.getLatLng();
    if (Math.abs(cur.lat - latitud) > 0.00001 || Math.abs(cur.lng - longitud) > 0.00001) {
      markerRef.current.setLatLng([latitud, longitud]);
      mapInstanceRef.current.setView([latitud, longitud], 15, { animate: true });
    }
  }, [latitud, longitud]);

  const handleSelectSector = (e) => {
    const val = e.target.value;
    const found = SECTORES_LOJA.find((s) => s.nombre === val);
    if (found) {
      setStatusMsg("");
      onChangeUbicacion({
        sector_canton: found.nombre,
        latitud: found.lat,
        longitud: found.lng,
      });
    } else {
      onChangeUbicacion({ sector_canton: val });
    }
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setStatusMsg("Tu navegador no soporta geolocalización.");
      return;
    }
    setStatusMsg("Obteniendo tu ubicación GPS...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        applyCoordinates(pos.coords.latitude, pos.coords.longitude, true);
      },
      () => {
        setStatusMsg("No se pudo obtener el GPS. Haz clic directamente en el mapa.");
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const gmapsLink = `https://www.google.com/maps/search/?api=1&query=${latitud},${longitud}`;

  return (
    <div
      style={{
        background: "var(--surface-alt)",
        border: "1px solid var(--border)",
        borderRadius: 14,
        padding: 14,
        marginBottom: 14,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 8,
          marginBottom: 10,
        }}
      >
        <div>
          <strong style={{ fontSize: "0.88rem", color: "var(--teal-deep)", display: "flex", alignItems: "center", gap: 6 }}>
            <MapPin size={15} color="var(--orange)" />
            Ubicación exacta en el mapa de Loja
          </strong>
          <span style={{ fontSize: "0.77rem", color: "var(--muted)" }}>
            Haz clic en el mapa o arrastra el marcador naranja: el sector y la dirección se actualizan solos.
          </span>
        </div>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={handleUseGps}
          style={{ fontSize: "0.76rem", padding: "5px 11px" }}
        >
          <Crosshair size={13} />
          Usar mi ubicación
        </button>
      </div>

      <div className="form-group" style={{ marginBottom: 10 }}>
        <label htmlFor="sector_canton">Ubicación del emprendimiento</label>
        <input
          id="sector_canton"
          list="sectores-loja-list"
          className="input"
          name="sector_canton"
          placeholder="Selecciona una ubicación o haz clic en el mapa..."
          value={sector}
          onChange={handleSelectSector}
          required
        />
        <datalist id="sectores-loja-list">
          {SECTORES_LOJA.map((s) => (
            <option key={s.nombre} value={s.nombre} />
          ))}
        </datalist>
      </div>

      <div
        ref={mapContainerRef}
        style={{
          width: "100%",
          height: 250,
          borderRadius: 12,
          border: "1px solid var(--border)",
          overflow: "hidden",
          zIndex: 1,
        }}
      />

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 8,
          marginTop: 8,
          fontSize: "0.76rem",
          color: "var(--muted)",
        }}
      >
        <span>
          Coordenadas fijadas:{" "}
          <strong style={{ color: "var(--teal-deep)" }}>
            {latitud.toFixed(5)}, {longitud.toFixed(5)}
          </strong>
          {statusMsg ? ` · ${statusMsg}` : ""}
        </span>
        <a
          href={gmapsLink}
          target="_blank"
          rel="noreferrer"
          style={{
            color: "var(--teal)",
            fontWeight: 600,
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
          }}
        >
          Ver punto en Google Maps
          <ExternalLink size={12} />
        </a>
      </div>
    </div>
  );
}
