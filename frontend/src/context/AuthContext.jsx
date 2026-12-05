import React, { createContext, useContext, useEffect, useState } from "react";
import { apiFetch } from "../api/client";

const AuthContext = createContext(null);
const FAVS_STORAGE_KEY = "mesa_loja_favoritos";

function readStoredFavs() {
  try {
    const raw = localStorage.getItem(FAVS_STORAGE_KEY) || localStorage.getItem("mesa_loja_favoritos_guest");
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.map(Number).filter(Boolean) : [];
  } catch {
    return [];
  }
}

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [emprendimiento, setEmprendimiento] = useState(null);
  const [notificaciones, setNotificaciones] = useState([]);
  const [favoritosIds, setFavoritosIds] = useState(readStoredFavs);
  const [loading, setLoading] = useState(true);

  const loadSession = async () => {
    const token = sessionStorage.getItem("mesa_loja_token");
    if (!token) {
      setUsuario(null);
      setEmprendimiento(null);
      setNotificaciones([]);
      setLoading(false);
      return;
    }
    try {
      const data = await apiFetch("/api/auth/me");
      setUsuario(data.usuario);
      setEmprendimiento(data.emprendimiento);
      setNotificaciones(data.notificaciones || []);
    } catch {
      sessionStorage.removeItem("mesa_loja_token");
      setUsuario(null);
      setEmprendimiento(null);
      setNotificaciones([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSession();
  }, []);

  // Auto-refresco cada 6 s y al volver a la pestaña para notificaciones y cambios de estado en tiempo real
  useEffect(() => {
    if (!usuario) return;
    const onFocus = () => loadSession();
    window.addEventListener("focus", onFocus);
    const timer = setInterval(() => {
      loadSession();
    }, 6000);
    return () => {
      window.removeEventListener("focus", onFocus);
      clearInterval(timer);
    };
  }, [usuario?.id]);

  const login = async (correo, password) => {
    const data = await apiFetch("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ correo, password }),
    });
    sessionStorage.setItem("mesa_loja_token", data.access_token);
    await loadSession();
    return data.usuario;
  };

  const loginWithGoogle = async (credential) => {
    const data = await apiFetch("/api/auth/google", {
      method: "POST",
      body: JSON.stringify({ credential }),
    });
    sessionStorage.setItem("mesa_loja_token", data.access_token);
    await loadSession();
    return data.usuario;
  };

  const register = async (formPayload) => {
    const data = await apiFetch("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(formPayload),
    });
    sessionStorage.setItem("mesa_loja_token", data.access_token);
    await loadSession();
    return data.usuario;
  };

  const logout = () => {
    sessionStorage.removeItem("mesa_loja_token");
    setUsuario(null);
    setEmprendimiento(null);
    setNotificaciones([]);
  };

  // Favoritos ciudadanos: acceso público sin login, persistentes entre visitas en localStorage
  const toggleFavorito = (empId) => {
    if (!empId) return false;
    let added = false;
    setFavoritosIds((prev) => {
      const exists = prev.includes(empId);
      const next = exists ? prev.filter((id) => id !== empId) : [...prev, empId];
      added = !exists;
      try {
        localStorage.setItem(FAVS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* ignore storage quota */
      }
      return next;
    });
    return added;
  };

  const markNotificationRead = async (notifId) => {
    await apiFetch(`/api/auth/notificaciones/${notifId}/leer`, { method: "PATCH" });
    setNotificaciones((prev) =>
      prev.map((n) => (n.id === notifId ? { ...n, leida: true } : n))
    );
  };

  const unreadCount = notificaciones.filter((n) => !n.leida).length;

  const updateStoredToken = (newToken) => {
    if (newToken) {
      sessionStorage.setItem("mesa_loja_token", newToken);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        usuario,
        emprendimiento,
        notificaciones,
        unreadCount,
        favoritosIds,
        loading,
        login,
        loginWithGoogle,
        register,
        logout,
        toggleFavorito,
        markNotificationRead,
        refreshSession: loadSession,
        updateStoredToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
