import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, Eye, EyeOff, ShieldCheck, X } from "lucide-react";
import { apiFetch } from "../api/client";
import { useAuth } from "../context/AuthContext";
import SelectorUbicacionMapa from "../components/SelectorUbicacionMapa";

function evaluatePassword(pw) {
  return {
    len: pw.length >= 8 && pw.length <= 64,
    upper: /[A-Z]/.test(pw),
    lower: /[a-z]/.test(pw),
    digit: /\d/.test(pw),
    special: /[^A-Za-z0-9]/.test(pw),
  };
}

export default function Registro() {
  const [categorias, setCategorias] = useState([]);
  const [form, setForm] = useState({
    nombre_completo: "",
    correo: "",
    password: "",
    confirm_password: "",
    nombre_comercial: "",
    categoria_id: 1,
    sector_canton: "Loja - San Sebastián",
    direccion: "",
    horario: "Lun–Sáb 09:00–18:00",
    telefono: "",
    whatsapp: "593",
    descripcion: "",
    latitud: -3.9974,
    longitud: -79.2016,
    consentimiento_lopdp: false,
  });
  const [showPass, setShowPass] = useState(false);
  const [showPolicyModal, setShowPolicyModal] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    apiFetch("/api/categorias")
      .then((c) => {
        setCategorias(c);
        if (c.length > 0) setForm((f) => ({ ...f, categoria_id: c[0].id }));
      })
      .catch(() => {});
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : name === "categoria_id" ? Number(value) : value,
    }));
  };

  const pwChecks = evaluatePassword(form.password);
  const pwValid = pwChecks.len && pwChecks.upper && pwChecks.lower && pwChecks.digit && pwChecks.special;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!pwValid) {
      setError("Tu contraseña debe tener mínimo 8 caracteres, 1 mayúscula, 1 minúscula, 1 número y 1 símbolo.");
      return;
    }
    if (form.password !== form.confirm_password) {
      setError("Las contraseñas no coinciden. Verifica ambos campos.");
      return;
    }
    if (!form.consentimiento_lopdp) {
      setError("Debes aceptar la Política de Privacidad y Protección de Datos Personales (LOPDP Ecuador) para continuar.");
      return;
    }

    setSubmitting(true);
    try {
      const ubicacionFinal = (form.sector_canton || "Loja - Centro").trim();
      const { confirm_password, ...payload } = form;
      await register({
        ...payload,
        sector_canton: ubicacionFinal,
        direccion:
          form.direccion && form.direccion.trim().length >= 4
            ? form.direccion.trim()
            : ubicacionFinal,
      });
      navigate("/emprendedor");
    } catch (err) {
      setError(err.message || "Error al completar el registro.");
    } finally {
      setSubmitting(false);
    }
  };

  const ruleStyle = (ok) => ({
    display: "inline-flex",
    alignItems: "center",
    gap: 4,
    fontSize: "0.74rem",
    color: ok ? "#157347" : "var(--muted)",
    fontWeight: ok ? 600 : 400,
  });

  return (
    <div className="container section" style={{ maxWidth: 760 }}>
      <div className="card card-body" style={{ padding: 26, borderTop: "4px solid var(--primary)" }}>
        <h2 style={{ fontSize: "1.28rem", marginBottom: 4 }}>Registro de Emprendimiento</h2>
        <p style={{ color: "var(--muted)", fontSize: "0.86rem", marginBottom: 16 }}>
          Registra tu negocio con tu correo Gmail para publicar productos, postular a ferias y recibir notificaciones oficiales.
          Si eres ciudadano, no necesitas cuenta: puedes explorar el catálogo y guardar tus favoritos libremente.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="grid-2" style={{ gap: 12 }}>
            <div className="form-group">
              <label htmlFor="nombre_completo">Nombre completo del responsable</label>
              <input id="nombre_completo" className="input" name="nombre_completo" value={form.nombre_completo} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label htmlFor="reg_correo">Correo electrónico (recomendado Gmail)</label>
              <input id="reg_correo" className="input" type="email" name="correo" placeholder="tu.correo@gmail.com" value={form.correo} onChange={handleChange} required />
            </div>

            <div className="form-group">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <label htmlFor="reg_password">Contraseña segura</label>
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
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
                  {showPass ? <EyeOff size={13} /> : <Eye size={13} />}
                  {showPass ? "Ocultar" : "Mostrar"}
                </button>
              </div>
              <input
                id="reg_password"
                className="input"
                type={showPass ? "text" : "password"}
                name="password"
                minLength={8}
                maxLength={64}
                placeholder="Ej. LojaSegura2026!"
                value={form.password}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="confirm_password">Confirmar contraseña</label>
              <input
                id="confirm_password"
                className="input"
                type={showPass ? "text" : "password"}
                name="confirm_password"
                minLength={8}
                maxLength={64}
                placeholder="Repite tu contraseña"
                value={form.confirm_password}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          {/* Requisitos visuales de contraseña segura (OWASP ASVS / NIST) */}
          <div
            style={{
              background: "var(--surface-alt)",
              border: "1px solid var(--border)",
              borderRadius: 10,
              padding: "9px 12px",
              marginBottom: 14,
              display: "flex",
              flexWrap: "wrap",
              gap: "6px 14px",
            }}
          >
            <span style={ruleStyle(pwChecks.len)}><Check size={12} /> Mín. 8 caracteres</span>
            <span style={ruleStyle(pwChecks.upper)}><Check size={12} /> 1 mayúscula (A-Z)</span>
            <span style={ruleStyle(pwChecks.lower)}><Check size={12} /> 1 minúscula (a-z)</span>
            <span style={ruleStyle(pwChecks.digit)}><Check size={12} /> 1 número (0-9)</span>
            <span style={ruleStyle(pwChecks.special)}><Check size={12} /> 1 símbolo (!@#$%)</span>
            {form.confirm_password && (
              <span style={ruleStyle(form.password === form.confirm_password)}>
                <Check size={12} /> {form.password === form.confirm_password ? "Coinciden" : "No coinciden"}
              </span>
            )}
          </div>

          <div className="grid-2" style={{ gap: 12 }}>
            <div className="form-group">
              <label htmlFor="nombre_comercial">Nombre comercial</label>
              <input id="nombre_comercial" className="input" name="nombre_comercial" value={form.nombre_comercial} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label htmlFor="categoria_id">Categoría productiva</label>
              <select id="categoria_id" className="select" name="categoria_id" value={form.categoria_id} onChange={handleChange}>
                {categorias.map((c) => (
                  <option key={c.id} value={c.id}>{c.nombre}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="horario">Horario de atención</label>
              <input id="horario" className="input" name="horario" value={form.horario} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label htmlFor="telefono">Teléfono de llamadas</label>
              <input id="telefono" className="input" name="telefono" value={form.telefono} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label htmlFor="whatsapp">WhatsApp (593...)</label>
              <input id="whatsapp" className="input" name="whatsapp" value={form.whatsapp} onChange={handleChange} required />
            </div>
          </div>

          <SelectorUbicacionMapa
            sector={form.sector_canton}
            latitud={form.latitud}
            longitud={form.longitud}
            onChangeUbicacion={(patch) =>
              setForm((prev) => ({
                ...prev,
                ...patch,
                ...(patch.sector_canton ? { direccion: patch.direccion || patch.sector_canton } : {}),
              }))
            }
          />

          <div className="form-group">
            <label htmlFor="descripcion">Descripción del emprendimiento (mín. 5 caracteres)</label>
            <textarea
              id="descripcion"
              className="textarea"
              rows={3}
              minLength={5}
              placeholder="Ej. Venta de libros infantiles, clásicos ilustrados y literatura ecuatoriana en Loja."
              name="descripcion"
              value={form.descripcion}
              onChange={handleChange}
              required
            />
          </div>

          {/* Consentimiento expreso NO premarcado (Art. 8 LOPDP Ecuador) */}
          <div
            style={{
              background: "#f0f9fb",
              border: "1px solid #bae6fd",
              borderRadius: 12,
              padding: "12px 14px",
              marginTop: 12,
              marginBottom: 14,
            }}
          >
            <label
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 10,
                cursor: "pointer",
                fontSize: "0.82rem",
                lineHeight: 1.5,
                color: "var(--teal-deep)",
                fontWeight: 400,
              }}
            >
              <input
                type="checkbox"
                name="consentimiento_lopdp"
                checked={form.consentimiento_lopdp}
                onChange={handleChange}
                style={{ marginTop: 3, width: 16, height: 16, flexShrink: 0 }}
                required
              />
              <span>
                <strong style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <ShieldCheck size={14} color="#007c9b" />
                  Consentimiento informado (LOPDP Ecuador, Art. 8):
                </strong>{" "}
                He leído y acepto la{" "}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setShowPolicyModal(true);
                  }}
                  style={{
                    background: "none",
                    border: "none",
                    padding: 0,
                    color: "var(--teal)",
                    fontWeight: 700,
                    textDecoration: "underline",
                    cursor: "pointer",
                    font: "inherit",
                  }}
                >
                  Política de Privacidad y Protección de Datos Personales
                </button>
                , y autorizo a la Mesa de Emprendimientos de la Ciudad de Loja a validar mi solicitud (plazo máximo 3 días hábiles) y publicar mi información comercial y ubicación en el directorio público. Podré descargar o eliminar mis datos en cualquier momento desde mi perfil.
              </span>
            </label>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 14, flexWrap: "wrap", gap: 10 }}>
            <Link to="/login" style={{ fontSize: "0.85rem", color: "var(--primary)", fontWeight: 600 }}>
              ← Volver a iniciar sesión
            </Link>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Registrando..." : "Registrar emprendimiento"}
            </button>
          </div>
        </form>
      </div>

      {/* Ventana flotante (Modal) de Política de Privacidad LOPDP */}
      {showPolicyModal && (
        <div
          onClick={() => setShowPolicyModal(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 35, 45, 0.55)",
            backdropFilter: "blur(3px)",
            zIndex: 1500,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#ffffff",
              borderRadius: 18,
              maxWidth: 660,
              width: "100%",
              maxHeight: "82vh",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 20px 50px rgba(15, 35, 45, 0.28)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "16px 20px",
                borderBottom: "1px solid var(--border)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "var(--surface-alt)",
              }}
            >
              <strong style={{ fontSize: "1rem", color: "var(--teal-deep)", display: "flex", alignItems: "center", gap: 8 }}>
                <ShieldCheck size={18} color="#007c9b" />
                Política de Privacidad y Protección de Datos (LOPDP Ecuador)
              </strong>
              <button
                type="button"
                onClick={() => setShowPolicyModal(false)}
                aria-label="Cerrar ventana"
                style={{
                  background: "#ffffff",
                  border: "1px solid var(--border)",
                  borderRadius: "50%",
                  width: 32,
                  height: 32,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  color: "var(--teal-deep)",
                }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: "18px 22px", overflowY: "auto", fontSize: "0.86rem", lineHeight: 1.65, color: "var(--muted)" }}>
              <p style={{ marginTop: 0 }}>
                <strong style={{ color: "var(--teal-deep)" }}>1. Responsable del tratamiento:</strong> Mesa de Emprendimientos de la Ciudad de Loja (<code>mesaemprendimientosloja@gmail.com</code>), conforme a la Ley Orgánica de Protección de Datos Personales del Ecuador (LOPDP — R.O.S. 459, versión <code>LOPDP-v1.0</code>).
              </p>
              <p>
                <strong style={{ color: "var(--teal-deep)" }}>2. Finalidad y minimización:</strong> Tus datos se utilizan únicamente para validar tu emprendimiento (plazo máximo <strong>3 días hábiles</strong>), publicar tu catálogo comercial y ubicación en el directorio y mapa de Loja, gestionar postulaciones a ferias y enviarte notificaciones oficiales.
              </p>
              <p>
                <strong style={{ color: "var(--teal-deep)" }}>3. Consentimiento verificable (Art. 8 LOPDP):</strong> Al marcar la casilla, el sistema guarda evidencia auditable de fecha, hora, IP y versión aceptada.
              </p>
              <p>
                <strong style={{ color: "var(--teal-deep)" }}>4. Seguridad técnica:</strong> Contraseñas cifradas con <strong>bcrypt</strong>, tokens <strong>JWT</strong>, control de roles (RBAC), protección contra fuerza bruta y recuperación segura con código OTP por correo.
              </p>
              <p style={{ marginBottom: 0 }}>
                <strong style={{ color: "var(--teal-deep)" }}>5. Derechos ARCO+ (Arts. 13–17 LOPDP):</strong> Desde <strong>Mi Perfil Comercial</strong> puedes en cualquier momento <strong>descargar todos tus datos en JSON</strong> (Acceso/Portabilidad), <strong>editar tu correo y perfil</strong> (Rectificación) o <strong>eliminar definitivamente tu cuenta y datos</strong> (Supresión). Plazo legal para consultas: máximo 10 días término.
              </p>
            </div>

            <div
              style={{
                padding: "12px 20px",
                borderTop: "1px solid var(--border)",
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
                background: "var(--surface-alt)",
              }}
            >
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setShowPolicyModal(false)}
              >
                Cerrar
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setForm((prev) => ({ ...prev, consentimiento_lopdp: true }));
                  setShowPolicyModal(false);
                }}
              >
                Aceptar y cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
