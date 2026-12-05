const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

export function resolveMediaUrl(url) {
  if (!url) return "/images/hero-loja.jpg";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) {
    return url;
  }
  if (url.startsWith("/api/") || url.startsWith("/static/")) {
    return `${API_BASE}${url}`;
  }
  return url;
}

export function getStoredToken() {
  return sessionStorage.getItem("mesa_loja_token");
}

export async function apiFetch(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let errMsg = `Error ${res.status}`;
    try {
      const data = await res.json();
      if (typeof data.detail === "string") {
        errMsg = data.detail;
      } else if (Array.isArray(data.detail) && data.detail.length > 0) {
        errMsg = data.detail
          .map((item) => {
            const field = Array.isArray(item.loc) ? item.loc[item.loc.length - 1] : "";
            const msg = item.msg || "Dato inválido";
            return field ? `Campo '${field}': ${msg}` : msg;
          })
          .join(" · ");
      }
    } catch {
      /* ignore */
    }
    throw new Error(errMsg);
  }

  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) {
    return res.json();
  }
  return res.text();
}

export async function downloadCsvAdmin() {
  const token = getStoredToken();
  const res = await fetch(`${API_BASE}/api/admin/exportar-csv`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("No se pudo exportar el archivo CSV.");
  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "directorio_mesa_emprendimientos_loja.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

export async function uploadProductoImage(file) {
  const token = getStoredToken();
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${API_BASE}/api/productos/subir-imagen`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });
  if (!res.ok) {
    let errMsg = `Error ${res.status}`;
    try {
      const data = await res.json();
      if (typeof data.detail === "string") {
        errMsg = data.detail;
      } else if (Array.isArray(data.detail) && data.detail.length > 0) {
        errMsg = data.detail
          .map((item) => {
            const field = Array.isArray(item.loc) ? item.loc[item.loc.length - 1] : "";
            const msg = item.msg || "Dato inválido";
            return field ? `Campo '${field}': ${msg}` : msg;
          })
          .join(" · ");
      }
    } catch {
      /* ignore */
    }
    throw new Error(errMsg);
  }
  return res.json();
}

export function buildWhatsAppUrl(rawPhone, message = "") {
  let digits = String(rawPhone || "").replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 10) {
    digits = `593${digits.slice(1)}`;
  } else if (digits.startsWith("5930") && digits.length === 13) {
    digits = `593${digits.slice(4)}`;
  }
  const encoded = message ? `&text=${encodeURIComponent(message)}` : "";
  const isMobile =
    typeof navigator !== "undefined" &&
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  const base = isMobile ? "https://api.whatsapp.com/send" : "https://web.whatsapp.com/send";
  return `${base}?phone=${digits}${encoded}`;
}
