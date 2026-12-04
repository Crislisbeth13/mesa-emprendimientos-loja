import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ allowedRoles, children }) {
  const { usuario, loading } = useAuth();

  if (loading) {
    return (
      <div className="container section" style={{ textAlign: "center" }}>
        <p style={{ color: "var(--muted)" }}>Verificando sesión segura...</p>
      </div>
    );
  }

  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(usuario.rol)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
