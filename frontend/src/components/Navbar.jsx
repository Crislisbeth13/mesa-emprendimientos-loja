import React, { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Bell, Check, Menu, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const {
    usuario,
    notificaciones,
    unreadCount,
    favoritosIds,
    logout,
    markNotificationRead,
    refreshSession,
  } = useAuth();
  const [bellOpen, setBellOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const bellRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onDocClick = (e) => {
      if (bellRef.current && !bellRef.current.contains(e.target)) {
        setBellOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const handleLogout = () => {
    setBellOpen(false);
    setMobileOpen(false);
    logout();
    navigate("/");
  };

  const handleToggleBell = () => {
    const next = !bellOpen;
    setBellOpen(next);
    if (next) refreshSession();
  };

  const handleMarkAllRead = async () => {
    const unread = notificaciones.filter((n) => !n.leida);
    for (const n of unread) {
      try {
        await markNotificationRead(n.id);
      } catch {
        /* ignore */
      }
    }
  };

  const panelPath = usuario?.rol === "admin" ? "/admin" : "/emprendedor";
  const rolLabel = usuario?.rol === "admin" ? "Admin" : "Emprendedor";

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand" style={{ gap: 12 }}>
          <img
            src="/images/logo-mesa-loja.png"
            alt="Logo Mesa Provincial del Emprendimiento de Loja"
            style={{ height: 48, width: "auto", display: "block" }}
          />
          <span
            style={{
              borderLeft: "1px solid var(--border)",
              paddingLeft: 12,
              display: "flex",
              flexDirection: "column",
              lineHeight: 1.15,
            }}
          >
            <strong style={{ fontSize: "0.94rem", color: "var(--teal-deep)", fontWeight: 700 }}>
              Mesa de Emprendimientos
            </strong>
            <span style={{ fontSize: "0.72rem", color: "var(--teal)", fontWeight: 600 }}>
              Ciudad de Loja
            </span>
          </span>
        </Link>

        <nav className="nav-links" aria-label="Navegación principal">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
            Inicio
          </NavLink>
          <NavLink to="/catalogo" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
            Catálogo
          </NavLink>
          <NavLink to="/mapa" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
            Ferias y Mapa
          </NavLink>
          <NavLink to="/favoritos" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
            Favoritos
            {favoritosIds.length > 0 && <span className="unread-pill">{favoritosIds.length}</span>}
          </NavLink>
          {usuario?.rol === "emprendedor" && (
            <NavLink to="/emprendedor" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
              Mi Panel
            </NavLink>
          )}
          {usuario?.rol === "admin" && (
            <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
              Administración
            </NavLink>
          )}
        </nav>

        <div className="nav-actions">
          {usuario && (
            /* Campana de notificaciones en tiempo real (visible siempre en PC y móvil) */
            <div ref={bellRef} style={{ position: "relative" }}>
              <button
                type="button"
                onClick={handleToggleBell}
                aria-label="Notificaciones"
                title="Notificaciones"
                style={{
                  position: "relative",
                  width: 38,
                  height: 38,
                  borderRadius: "50%",
                  border: "1px solid var(--border)",
                  background: bellOpen ? "var(--teal-soft)" : "#ffffff",
                  color: "var(--teal-deep)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span
                    style={{
                      position: "absolute",
                      top: -4,
                      right: -4,
                      minWidth: 18,
                      height: 18,
                      padding: "0 5px",
                      borderRadius: 99,
                      background: "var(--orange)",
                      color: "#ffffff",
                      fontSize: "0.68rem",
                      fontWeight: 700,
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      border: "2px solid #ffffff",
                    }}
                  >
                    {unreadCount}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div
                  style={{
                    position: "absolute",
                    top: 46,
                    right: 0,
                    width: 340,
                    maxWidth: "88vw",
                    background: "#ffffff",
                    border: "1px solid var(--border)",
                    borderRadius: 16,
                    boxShadow: "0 16px 40px rgba(21, 49, 61, 0.16)",
                    zIndex: 1200,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      padding: "12px 14px",
                      borderBottom: "1px solid var(--border)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      background: "var(--surface-alt)",
                    }}
                  >
                    <strong style={{ fontSize: "0.86rem", color: "var(--teal-deep)" }}>
                      Notificaciones ({unreadCount} nuevas)
                    </strong>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        style={{
                          background: "none",
                          border: "none",
                          color: "var(--teal)",
                          fontSize: "0.75rem",
                          fontWeight: 600,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        <Check size={13} />
                        Marcar leídas
                      </button>
                    )}
                  </div>

                  <div style={{ maxHeight: 320, overflowY: "auto" }}>
                    {notificaciones.length === 0 ? (
                      <div style={{ padding: 20, textAlign: "center", fontSize: "0.82rem", color: "var(--muted)" }}>
                        No tienes notificaciones todavía.
                      </div>
                    ) : (
                      notificaciones.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => {
                            if (!n.leida) markNotificationRead(n.id);
                            setBellOpen(false);
                            navigate(panelPath);
                          }}
                          style={{
                            padding: "11px 14px",
                            borderBottom: "1px solid #f1f5f9",
                            background: n.leida ? "#ffffff" : "#f0f9fb",
                            cursor: "pointer",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 3 }}>
                            <strong style={{ fontSize: "0.81rem", color: "var(--teal-deep)" }}>
                              {n.titulo}
                            </strong>
                            {!n.leida && (
                              <span
                                style={{
                                  width: 8,
                                  height: 8,
                                  borderRadius: "50%",
                                  background: "var(--orange)",
                                  flexShrink: 0,
                                  marginTop: 5,
                                }}
                              />
                            )}
                          </div>
                          <p
                            style={{
                              fontSize: "0.76rem",
                              color: "var(--muted)",
                              margin: 0,
                              lineHeight: 1.4,
                              whiteSpace: "pre-line",
                            }}
                          >
                            {n.mensaje}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="nav-actions-desktop">
            {!usuario ? (
              <>
                <Link to="/login" className="btn btn-outline btn-sm">
                  Iniciar sesión
                </Link>
                <Link to="/registro" className="btn btn-orange btn-sm">
                  Registrar emprendimiento
                </Link>
              </>
            ) : (
              <>
                <Link to={panelPath} className="badge badge-blue" style={{ padding: "6px 12px" }}>
                  {rolLabel}: {usuario.nombre_completo.split(" ")[0]}
                </Link>
                <button type="button" onClick={handleLogout} className="btn btn-outline btn-sm">
                  Salir
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Menú desplegable responsivo para teléfonos y tablets */}
      {mobileOpen && (
        <div className="mobile-drawer">
          <div className="container mobile-drawer-inner">
            <NavLink to="/" end onClick={() => setMobileOpen(false)} className={({ isActive }) => `mobile-nav-link ${isActive ? "active" : ""}`}>
              Inicio
            </NavLink>
            <NavLink to="/catalogo" onClick={() => setMobileOpen(false)} className={({ isActive }) => `mobile-nav-link ${isActive ? "active" : ""}`}>
              Catálogo
            </NavLink>
            <NavLink to="/mapa" onClick={() => setMobileOpen(false)} className={({ isActive }) => `mobile-nav-link ${isActive ? "active" : ""}`}>
              Ferias y Mapa
            </NavLink>
            <NavLink to="/favoritos" onClick={() => setMobileOpen(false)} className={({ isActive }) => `mobile-nav-link ${isActive ? "active" : ""}`}>
              Favoritos {favoritosIds.length > 0 ? `(${favoritosIds.length})` : ""}
            </NavLink>
            {usuario?.rol === "emprendedor" && (
              <NavLink to="/emprendedor" onClick={() => setMobileOpen(false)} className={({ isActive }) => `mobile-nav-link ${isActive ? "active" : ""}`}>
                Mi Panel
              </NavLink>
            )}
            {usuario?.rol === "admin" && (
              <NavLink to="/admin" onClick={() => setMobileOpen(false)} className={({ isActive }) => `mobile-nav-link ${isActive ? "active" : ""}`}>
                Administración
              </NavLink>
            )}

            <div className="mobile-drawer-actions">
              {!usuario ? (
                <>
                  <Link to="/login" onClick={() => setMobileOpen(false)} className="btn btn-outline btn-sm" style={{ flex: 1 }}>
                    Iniciar sesión
                  </Link>
                  <Link to="/registro" onClick={() => setMobileOpen(false)} className="btn btn-orange btn-sm" style={{ flex: 1 }}>
                    Registrar emprendimiento
                  </Link>
                </>
              ) : (
                <>
                  <Link to={panelPath} onClick={() => setMobileOpen(false)} className="badge badge-blue" style={{ padding: "8px 12px" }}>
                    {rolLabel}: {usuario.nombre_completo.split(" ")[0]}
                  </Link>
                  <button type="button" onClick={handleLogout} className="btn btn-outline btn-sm">
                    Salir
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
