import React from "react";
import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";

export default function Privacidad() {
  return (
    <div>
      <div className="page-banner">
        <div className="container page-banner-inner">
          <div>
            <div className="page-banner-eyebrow">Cumplimiento Normativo · Ecuador</div>
            <h1>Política de Privacidad y Protección de Datos Personales</h1>
            <p>
              Conforme a la Ley Orgánica de Protección de Datos Personales del Ecuador (LOPDP — R.O.S. 459) · Versión LOPDP-v1.0
            </p>
          </div>
          <span className="badge badge-green" style={{ padding: "6px 14px" }}>
            <ShieldCheck size={14} style={{ marginRight: 5 }} />
            LOPDP Ecuador
          </span>
        </div>
      </div>

      <div className="container section" style={{ maxWidth: 880 }}>
        <div className="card card-body" style={{ padding: 28, lineHeight: 1.7 }}>
          <h2 style={{ fontSize: "1.12rem", marginBottom: 8 }}>1. Responsable del Tratamiento</h2>
          <p style={{ color: "var(--muted)", marginBottom: 16 }}>
            La <strong>Mesa de Emprendimientos de la Ciudad de Loja</strong> (correo oficial:{" "}
            <strong>mesaemprendimientosloja@gmail.com</strong>) es responsable del tratamiento de los datos
            personales y comerciales registrados en esta plataforma web.
          </p>

          <h2 style={{ fontSize: "1.12rem", marginBottom: 8 }}>2. Finalidad y Minimización de Datos</h2>
          <p style={{ color: "var(--muted)", marginBottom: 16 }}>
            Recopilamos únicamente los datos estrictamente necesarios para: (a) validar y publicar el directorio
            comercial de emprendimientos de la ciudad de Loja; (b) mostrar la ubicación comercial en Google Maps y
            facilitar el contacto directo ciudadano vía WhatsApp o llamada; (c) gestionar postulaciones a ferias y
            enviar notificaciones institucionales por correo electrónico. Los ciudadanos visitantes pueden explorar
            el catálogo y guardar favoritos en su navegador <strong>sin crear cuenta ni entregar datos personales</strong>.
          </p>

          <h2 style={{ fontSize: "1.12rem", marginBottom: 8 }}>3. Consentimiento Informado (Art. 8 LOPDP)</h2>
          <p style={{ color: "var(--muted)", marginBottom: 16 }}>
            El registro de emprendedores requiere la aceptación libre, específica, informada e inequívoca de esta
            política mediante casilla no premarcada. El sistema almacena evidencia verificable de la fecha, hora,
            dirección IP y versión de la política aceptada (`LOPDP-v1.0`).
          </p>

          <h2 style={{ fontSize: "1.12rem", marginBottom: 8 }}>4. Medidas Técnicas de Seguridad</h2>
          <ul style={{ color: "var(--muted)", paddingLeft: 20, marginBottom: 16 }}>
            <li>Cifrado irreversible de contraseñas con <strong>bcrypt (12 rondas)</strong> y validación de robustez (OWASP ASVS / NIST SP 800-63B).</li>
            <li>Autenticación mediante tokens <strong>JWT firmados</strong> con control de acceso basado en roles (RBAC) y acceso exclusivo de Administración vía Google OAuth 2.0.</li>
            <li>Protección contra fuerza bruta (límite de intentos fallidos en inicio de sesión), cabeceras de seguridad HTTP (OWASP A05) y aislamiento de sesiones por pestaña.</li>
          </ul>

          <h2 style={{ fontSize: "1.12rem", marginBottom: 8 }}>5. Derechos ARCO+ de los Titulares (Arts. 13 al 20 LOPDP)</h2>
          <p style={{ color: "var(--muted)", marginBottom: 10 }}>
            Todo emprendedor registrado puede ejercer directamente desde su panel (<strong>Mi Perfil Comercial → Privacidad y Derechos LOPDP</strong>) los siguientes derechos:
          </p>
          <ul style={{ color: "var(--muted)", paddingLeft: 20, marginBottom: 16 }}>
            <li><strong>Acceso y Portabilidad (Arts. 13 y 17):</strong> Descargar en cualquier momento una copia estructurada en formato JSON de todos sus datos personales, comerciales y prueba de consentimiento.</li>
            <li><strong>Rectificación y Actualización (Art. 14):</strong> Editar directamente su correo electrónico, perfil comercial, teléfono, horario y ubicación.</li>
            <li><strong>Eliminación / Supresión y Revocatoria (Art. 15):</strong> Eliminar de forma permanente su cuenta, emprendimiento y productos publicados.</li>
            <li><strong>Oposición y consultas (Art. 16):</strong> Escribir a <strong>mesaemprendimientosloja@gmail.com</strong> (plazo legal de atención: máximo <strong>10 días término</strong>).</li>
          </ul>

          <div style={{ marginTop: 18 }}>
            <Link to="/" className="btn btn-outline btn-sm">
              ← Volver al inicio
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
