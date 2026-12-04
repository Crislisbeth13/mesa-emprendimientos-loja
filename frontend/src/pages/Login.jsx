import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiFetch } from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleCfg, setGoogleCfg] = useState({ google_oauth_enabled: false, google_client_id: "", gmail_smtp_enabled: false });
  const googleBtnRef = useRef(null);
  const { login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const redirectByRole = (user) => {
    if (user.rol === "admin") navigate("/admin");
    else navigate("/emprendedor");
  };

  useEffect(() => {
    apiFetch("/api/auth/google-config")
      .then((cfg) => setGoogleCfg(cfg))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!googleCfg.google_oauth_enabled || !googleCfg.google_client_id) return;
    let cancelled = false;

    const initGoogle = () => {
      if (cancelled || !googleBtnRef.current || !window.google?.accounts?.id) return false;
      googleBtnRef.current.innerHTML = "";
      window.google.accounts.id.initialize({
        client_id: googleCfg.google_client_id,
        callback: async (response) => {
          setError("");
          setSubmitting(true);
          try {
            const user = await loginWithGoogle(response.credential);
            redirectByRole(user);
          } catch (err) {
            setError(err.message || "No se pudo iniciar sesión con Google.");
          } finally {
            setSubmitting(false);
          }
        },
      });
      const btnWidth = Math.min(350, Math.max(240, (window.innerWidth || 360) - 72));
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: "outline",
        size: "large",
        width: btnWidth,
        text: "continue_with",
        locale: "es",
      });
      return true;
    };

    if (!initGoogle()) {
      const timer = setInterval(() => {
        if (initGoogle()) clearInterval(timer);
      }, 200);
      return () => {
        cancelled = true;
        clearInterval(timer);
      };
    }
    return () => {
      cancelled = true;
    };
  }, [googleCfg.google_oauth_enabled, googleCfg.google_client_id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setSubmitting(true);
    try {
      const user = await login(correo.trim(), password);
      redirectByRole(user);
    } catch (err) {
      setError(err.message || "Correo o contraseña incorrectos.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div style={{ textAlign: "center", marginBottom: 18 }}>
          <img
            src="/images/logo-mesa-loja.png"
            alt="Logo Oficial Mesa Provincial del Emprendimiento de Loja"
            style={{ height: 74, width: "auto", display: "block", margin: "0 auto 10px" }}
          />
          <h2 style={{ fontSize: "1.38rem", marginBottom: 4 }}>Iniciar sesión</h2>
          <p style={{ color: "var(--muted)", fontSize: "0.83rem" }}>
            Acceso para <strong>Emprendedores</strong> y <strong>Administración</strong>. El acceso de Administrador es exclusivo mediante Google con el correo institucional.
          </p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {info && <div className="alert alert-warn">{info}</div>}

        {/* Acceso con Google (Gmail OAuth 2.0) */}
        {googleCfg.google_oauth_enabled ? (
          <div ref={googleBtnRef} style={{ display: "flex", justifyContent: "center", marginBottom: 6 }} />
        ) : (
          <button
            type="button"
            className="btn btn-google"
            onClick={() =>
              setInfo(
                "Para activar el botón de Google (Gmail), agrega tu GOOGLE_CLIENT_ID en backend/.env y reinicia el servidor."
              )
            }
          >
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.9 2.4 30.4 0 24 0 14.6 0 6.5 5.4 2.6 13.3l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
              <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
              <path fill="#FBBC05" d="M10.5 28.6c-.5-1.5-.8-3-.8-4.6s.3-3.1.8-4.6l-7.9-6.1C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.1z" />
              <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.9l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
            </svg>
            Continuar con Google (Gmail)
          </button>
        )}

        <div className="divider-text">o ingresa con tu correo y contraseña</div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="correo">Correo electrónico</label>
            <input
              id="correo"
              name="correo"
              type="email"
              autoComplete="email"
              className="input"
              placeholder="tu.correo@gmail.com"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <label htmlFor="password">Contraseña</label>
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--primary)",
                  fontSize: "0.78rem",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {showPass ? "Ocultar" : "Mostrar"}
              </button>
            </div>
            <input
              id="password"
              name="password"
              type={showPass ? "text" : "password"}
              autoComplete="current-password"
              className="input"
              placeholder="Ingresa tu contraseña"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div style={{ textAlign: "right", marginTop: -6, marginBottom: 12 }}>
            <Link to="/recuperar" style={{ fontSize: "0.79rem", color: "var(--teal)", fontWeight: 600 }}>
              ¿Olvidaste tu contraseña?
            </Link>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: 6 }} disabled={submitting}>
            {submitting ? "Verificando credenciales..." : "Ingresar"}
          </button>
        </form>

        <div
          style={{
            marginTop: 18,
            paddingTop: 14,
            borderTop: "1px solid var(--border-light)",
            fontSize: "0.83rem",
            color: "var(--muted)",
            textAlign: "center",
          }}
        >
          <p style={{ marginBottom: 8 }}>
            ¿Eres emprendedor y aún no tienes cuenta?{" "}
            <Link to="/registro" style={{ color: "var(--primary)", fontWeight: 600 }}>
              Registrar emprendimiento
            </Link>
          </p>
          <p style={{ fontSize: "0.78rem" }}>
            ¿Eres ciudadano? No necesitas iniciar sesión:{" "}
            <Link to="/catalogo" style={{ color: "var(--navy)", fontWeight: 600 }}>
              ir al catálogo público
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
