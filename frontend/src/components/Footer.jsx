import React from "react";
import { Link } from "react-router-dom";
import { Mail, MapPin, ShieldCheck } from "lucide-react";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <img
              src="/images/logo-mesa-loja.png"
              alt="Logo Oficial Mesa Provincial del Emprendimiento de Loja"
              style={{ height: 56, width: "auto", display: "block", marginBottom: 12 }}
            />
            <p style={{ maxWidth: 350, lineHeight: 1.6, color: "var(--muted)" }}>
              Plataforma web responsiva de la Mesa de Emprendimientos de la Ciudad de Loja para
              impulsar la visibilidad digital y las ferias locales.
            </p>
          </div>

          <div>
            <h4>Explorar</h4>
            <div className="footer-links">
              <Link to="/">Inicio</Link>
              <Link to="/catalogo">Catálogo de productos</Link>
              <Link to="/mapa">Ferias y Google Maps</Link>
              <Link to="/favoritos">Mis favoritos</Link>
              <Link to="/registro">Registrar emprendimiento</Link>
              <Link to="/privacidad">Política de Privacidad (LOPDP)</Link>
            </div>
          </div>

          <div>
            <h4>Contacto</h4>
            <div style={{ display: "flex", flexDirection: "column", gap: 9, color: "var(--muted)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <MapPin size={15} color="#007c9b" />
                <span>Loja, Provincia de Loja, Ecuador</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Mail size={15} color="#e86f15" />
                <span>mesaemprendimientosloja@gmail.com</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <ShieldCheck size={15} color="#007c9b" />
                <span>Acceso ciudadano libre · Sin instalación</span>
              </div>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 Mesa de Emprendimientos de la Ciudad de Loja</span>
          <span>UIDE · Ingeniería en Tecnologías de la Información</span>
        </div>
      </div>
    </footer>
  );
}
