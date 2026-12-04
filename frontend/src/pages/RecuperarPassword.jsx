import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, Eye, EyeOff, KeyRound } from "lucide-react";
import { apiFetch } from "../api/client";

function evaluatePassword(pw) {
  return {
    len: pw.length >= 8 && pw.length <= 64,
    upper: /[A-Z]/.test(pw),
    lower: /[a-z]/.test(pw),
    digit: /\d/.test(pw),
    special: /[^A-Za-z0-9]/.test(pw),
  };
}

export default function RecuperarPassword() {
  const [step, setStep] = useState(1);
  const [correo, setCorreo] = useState("");
  const [codigo, setCodigo] = useState("");
  const [nuevaPassword, setNuevaPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const pwChecks = evaluatePassword(nuevaPassword);
  const pwValid = pwChecks.len && pwChecks.upper && pwChecks.lower && pwChecks.digit && pwChecks.special;

  const handleRequestCode = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const res = await apiFetch("/api/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ correo: correo.trim() }),
      });
      setSuccess(res.mensaje);
      setStep(2);
    } catch (err) {
      setError(err.message || "No se pudo enviar el código de recuperación.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!pwValid) {
      setError("La nueva contraseña debe cumplir todos los requisitos de seguridad.");
      return;
    }
    if (nuevaPassword !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch("/api/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({
          correo: correo.trim(),
          codigo: codigo.trim(),
          nueva_password: nuevaPassword,
        }),
      });
      setSuccess(res.mensaje);
      setTimeout(() => navigate("/login"), 2000);
    } catch (err) {
      setError(err.message || "No se pudo actualizar la contraseña.");
    } finally {
      setLoading(false);
    }
  };

  const ruleStyle = (ok) => ({
    display: "inline-flex",
    alignItems: "center",
    gap: 4,
    fontSize: "0.73rem",
    color: ok ? "#157347" : "var(--muted)",
    fontWeight: ok ? 600 : 400,
  });

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div style={{ textAlign: "center", marginBottom: 18 }}>
          <img
            src="/images/logo-mesa-loja.png"
            alt="Logo Oficial Mesa Provincial del Emprendimiento de Loja"
            style={{ height: 68, width: "auto", display: "block", margin: "0 auto 10px" }}
          />
          <h2 style={{ fontSize: "1.3rem", marginBottom: 4, display: "inline-flex", alignItems: "center", gap: 6 }}>
            <KeyRound size={18} color="#007c9b" />
            Recuperar contraseña
          </h2>
          <p style={{ color: "var(--muted)", fontSize: "0.83rem" }}>
            {step === 1
              ? "Ingresa el correo con el que registraste tu emprendimiento y te enviaremos un código de 6 dígitos."
              : "Revisa tu bandeja de entrada (o Spam) e ingresa el código de 6 dígitos junto con tu nueva contraseña."}
          </p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        {step === 1 ? (
          <form onSubmit={handleRequestCode}>
            <div className="form-group">
              <label htmlFor="rec_correo">Correo electrónico registrado</label>
              <input
                id="rec_correo"
                type="email"
                className="input"
                placeholder="tu.correo@gmail.com"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: "100%" }} disabled={loading}>
              {loading ? "Enviando código..." : "Enviar código de recuperación"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleReset}>
            <div className="form-group">
              <label htmlFor="rec_codigo">Código de 6 dígitos enviado a {correo}</label>
              <input
                id="rec_codigo"
                type="text"
                inputMode="numeric"
                maxLength={6}
                className="input"
                placeholder="Ej. 482910"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 6))}
                required
              />
            </div>

            <div className="form-group">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <label htmlFor="rec_new_pw">Nueva contraseña segura</label>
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
                id="rec_new_pw"
                type={showPass ? "text" : "password"}
                className="input"
                minLength={8}
                maxLength={64}
                value={nuevaPassword}
                onChange={(e) => setNuevaPassword(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="rec_confirm_pw">Confirmar nueva contraseña</label>
              <input
                id="rec_confirm_pw"
                type={showPass ? "text" : "password"}
                className="input"
                minLength={8}
                maxLength={64}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <div
              style={{
                background: "var(--surface-alt)",
                border: "1px solid var(--border)",
                borderRadius: 10,
                padding: "8px 10px",
                marginBottom: 14,
                display: "flex",
                flexWrap: "wrap",
                gap: "5px 12px",
              }}
            >
              <span style={ruleStyle(pwChecks.len)}><Check size={12} /> Mín. 8 chars</span>
              <span style={ruleStyle(pwChecks.upper)}><Check size={12} /> Mayúscula</span>
              <span style={ruleStyle(pwChecks.lower)}><Check size={12} /> Minúscula</span>
              <span style={ruleStyle(pwChecks.digit)}><Check size={12} /> Número</span>
              <span style={ruleStyle(pwChecks.special)}><Check size={12} /> Símbolo</span>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: "100%" }} disabled={loading}>
              {loading ? "Actualizando..." : "Guardar nueva contraseña"}
            </button>

            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ width: "100%", marginTop: 8 }}
              onClick={() => {
                setStep(1);
                setError("");
                setSuccess("");
              }}
            >
              Solicitar otro código
            </button>
          </form>
        )}

        <div style={{ textAlign: "center", marginTop: 16, fontSize: "0.84rem" }}>
          <Link to="/login" style={{ color: "var(--teal)", fontWeight: 600 }}>
            ← Volver a iniciar sesión
          </Link>
        </div>
      </div>
    </div>
  );
}
