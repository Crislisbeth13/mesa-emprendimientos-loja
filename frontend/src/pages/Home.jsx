import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Calendar, MapPin, Search } from "lucide-react";
import { apiFetch } from "../api/client";
import ProductCard from "../components/ProductCard";

const CATEGORY_PHOTOS = {
  "Café y Alimentos": "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=500&q=80",
  "Artesanías": "/images/hero-loja.jpg",
  "Textiles y Moda": "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=500&q=80",
  "Cosmética Natural": "/images/jabon-artesanal.jpg",
  "Agroindustria": "/images/miel-abeja.jpg",
  "Servicios Creativos": "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=500&q=80",
};

const HERO_PHOTOS = [
  {
    src: "/images/hero-loja.jpg",
    tag: "Café, cerámica y artesanías de Loja",
  },
  {
    src: "/images/miel-abeja.jpg",
    tag: "Agroindustria y productos naturales",
  },
  {
    src: "/images/jabon-artesanal.jpg",
    tag: "Cosmética natural hecha a mano",
  },
];

export default function Home() {
  const [slideIdx, setSlideIdx] = useState(0);
  const [query, setQuery] = useState("");
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [emprendimientos, setEmprendimientos] = useState([]);
  const [eventos, setEventos] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      apiFetch("/api/productos"),
      apiFetch("/api/categorias"),
      apiFetch("/api/emprendimientos"),
      apiFetch("/api/eventos"),
    ])
      .then(([p, c, emps, evs]) => {
        setProductos(p);
        setCategorias(c);
        setEmprendimientos(emps);
        setEventos(evs);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const t = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_PHOTOS.length);
    }, 6000);
    return () => clearInterval(t);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/catalogo?q=${encodeURIComponent(query)}`);
  };

  const activePhoto = HERO_PHOTOS[slideIdx];

  return (
    <div>
      {/* 1. BANNER FOTOGRÁFICO DE ANCHO COMPLETO CON CARRUSEL (SOLO HERO, RESTO INTACTO) */}
      <section
        className="boutique-photo-hero"
        style={{ backgroundImage: `url("${activePhoto.src}")` }}
      >
        <div className="container boutique-photo-hero-inner">
          <div className="boutique-photo-hero-content">
            <span className="boutique-photo-kicker">
              Mesa Provincial del Emprendimiento · Loja
            </span>
            <h1>Talento local de los emprendedores de Loja</h1>
            <p>
              Descubre productos artesanales, alimentos, cosmética natural y ferias ciudadanas
              verificadas. Contacta directo por WhatsApp sin intermediarios.
            </p>

            <form onSubmit={handleSearch} className="boutique-search">
              <Search size={18} color="#007c9b" style={{ flexShrink: 0 }} />
              <input
                type="text"
                placeholder="Buscar café, miel, jabones, artesanías..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button type="submit" className="btn btn-orange btn-sm">
                Buscar
              </button>
            </form>

            <div className="boutique-hero-links">
              <Link to="/catalogo" className="btn btn-primary btn-sm">
                Ver catálogo ({productos.length})
              </Link>
              <Link to="/mapa" className="btn btn-hero-light btn-sm">
                <MapPin size={14} />
                Ferias en Google Maps
              </Link>
            </div>
          </div>

          <div className="boutique-hero-controls">
            <span className="boutique-hero-caption">{activePhoto.tag}</span>
            <div style={{ display: "flex", gap: 6 }}>
              {HERO_PHOTOS.map((ph, idx) => (
                <button
                  key={ph.src}
                  type="button"
                  className={`boutique-dot ${idx === slideIdx ? "active" : ""}`}
                  onClick={() => setSlideIdx(idx)}
                  aria-label={`Ver foto ${idx + 1}`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. CATEGORÍAS CIRCULARES CON FOTOGRAFÍA (ESTILO TIENDA BOUTIQUE) */}
      <section className="section" style={{ paddingTop: 26, paddingBottom: 24 }}>
        <div className="container">
          <div style={{ textAlign: "center", marginBottom: 24 }}>
            <h2 style={{ fontSize: "1.45rem", marginBottom: 4 }}>Explora por categoría</h2>
            <p style={{ color: "var(--muted)", fontSize: "0.88rem" }}>
              {emprendimientos.length} emprendimientos verificados en toda la ciudad de Loja
            </p>
          </div>

          <div className="circle-cat-row">
            {categorias.map((c) => {
              const photo = CATEGORY_PHOTOS[c.nombre] || "/images/hero-loja.jpg";
              return (
                <Link key={c.id} to={`/catalogo?categoria=${c.id}`} className="circle-cat-item">
                  <div className="circle-cat-img">
                    <img src={photo} alt={c.nombre} loading="lazy" />
                  </div>
                  <span>{c.nombre}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. PRODUCTOS DESTACADOS (PROTAGONISTAS EN FONDO BLANCO LIMPIO) */}
      <section className="section" style={{ paddingTop: 14 }}>
        <div className="container">
          <div className="section-header">
            <div>
              <h2>Productos hechos en Loja</h2>
              <p>Compra directo al emprendedor y guarda tus favoritos para volver cuando quieras</p>
            </div>
            <Link to="/catalogo" className="btn btn-outline btn-sm">
              Ver todos <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid-3">
            {productos.slice(0, 6).map((p) => (
              <ProductCard key={p.id} producto={p} />
            ))}
          </div>
        </div>
      </section>

      {/* 4. FERIAS Y UBICACIÓN EN GOOGLE MAPS (TARJETA LUMINOSA EN TURQUESA SUAVE) */}
      <section className="section" style={{ paddingTop: 6 }}>
        <div className="container">
          <div className="boutique-map-card">
            <div>
              <span className="boutique-kicker">Agenda ciudadana · Google Maps</span>
              <h2 style={{ fontSize: "1.55rem", marginBottom: 8 }}>
                Próximas ferias y puntos de venta en Loja
              </h2>
              <p style={{ color: "var(--muted)", fontSize: "0.9rem", marginBottom: 18 }}>
                Ubica negocios locales y ferias activas en Google Maps con indicaciones directas
                desde tu celular o computadora.
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
                {eventos.slice(0, 3).map((ev) => (
                  <div key={ev.id} className="boutique-event-row">
                    <div className="boutique-event-date">
                      <Calendar size={14} color="#e86f15" />
                      <span>
                        {new Date(ev.fecha_inicio).toLocaleDateString("es-EC", {
                          day: "2-digit",
                          month: "short",
                        })}
                      </span>
                    </div>
                    <div style={{ flex: 1 }}>
                      <strong style={{ fontSize: "0.9rem", color: "var(--teal-deep)", display: "block" }}>
                        {ev.titulo}
                      </strong>
                      <span style={{ fontSize: "0.79rem", color: "var(--muted)" }}>{ev.lugar}</span>
                    </div>
                    <span className="badge badge-blue">
                      {ev.inscritos_count}/{ev.cupos_max}
                    </span>
                  </div>
                ))}
              </div>

              <Link to="/mapa" className="btn btn-primary btn-sm">
                <MapPin size={15} />
                Abrir mapa interactivo de Loja
              </Link>
            </div>

            <div className="boutique-map-frame">
              <iframe
                title="Google Maps — Ciudad de Loja"
                src="https://maps.google.com/maps?q=-3.99313,-79.20422&z=14&hl=es&output=embed"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 5. INVITACIÓN CÁLIDA A EMPRENDEDORES */}
      <section className="section" style={{ paddingTop: 4 }}>
        <div className="container">
          <div className="boutique-cta">
            <div>
              <h2>¿Tienes un emprendimiento en Loja?</h2>
              <p>
                Crea tu perfil con tu cuenta Gmail para publicar productos con fotos, aparecer en
                Google Maps, postular a ferias y recibir avisos oficiales.
              </p>
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <Link to="/registro" className="btn btn-orange">
                Registrar mi emprendimiento
              </Link>
              <Link to="/login" className="btn btn-outline">
                Ya tengo cuenta
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
