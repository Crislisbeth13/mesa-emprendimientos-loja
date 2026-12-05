from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
import smtplib
import httpx
from . import config


def is_smtp_configured() -> bool:
    return bool(config.BREVO_API_KEY or (config.SMTP_USER and config.SMTP_PASSWORD))


def send_gmail_notification(to_email: str, subject: str, message_body: str, recipient_name: str = "") -> bool:
    """
    Envía un correo electrónico real:
    1) Si BREVO_API_KEY está configurado (recomendado en Render/nube donde SMTP 587 está bloqueado),
       envía vía API HTTPS de Brevo (puerto 443, nunca bloqueado).
    2) Si no, envía vía Gmail SMTP (STARTTLS puerto 587, ideal en local).
    """
    if not to_email or "@" not in to_email:
        return False

    if not is_smtp_configured():
        print(f"[EMAIL-PENDING-CONFIG] Para={to_email} | Asunto='{subject}'", flush=True)
        return False

    saludo = f"Hola {recipient_name}," if recipient_name else "Estimado/a usuario/a,"
    full_subject = f"[Mesa de Emprendimientos Loja] {subject}"
    plain_text = (
        f"{saludo}\n\n"
        f"{message_body}\n\n"
        "—\n"
        f"{config.SMTP_FROM_NAME}\n"
        "Plataforma Web — Ciudad de Loja, Ecuador\n"
    )
    html_body = f"""
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
      <div style="height: 5px; background: #e86f15;"></div>
      <div style="background: #007c9b; color: #ffffff; padding: 18px 22px;">
        <h2 style="margin: 0; font-size: 17px; font-weight: 700;">{config.SMTP_FROM_NAME}</h2>
        <div style="font-size: 12px; opacity: 0.9; margin-top: 3px;">Notificación oficial · Ciudad de Loja</div>
      </div>
      <div style="padding: 22px; background: #ffffff; color: #1f2937; line-height: 1.6; font-size: 14px;">
        <p style="margin-top: 0;"><strong>{saludo}</strong></p>
        <p style="white-space: pre-line;">{message_body}</p>
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 18px 0;" />
        <p style="font-size: 12px; color: #64748b; margin-bottom: 0;">
          Este mensaje fue enviado automáticamente por la Plataforma Web de la Mesa de Emprendimientos de la Ciudad de Loja.
        </p>
      </div>
    </div>
    """

    # 1. Envío vía Brevo HTTPS API (puerto 443 — funciona 100 % en Render Free)
    if config.BREVO_API_KEY:
        sender_email = config.SMTP_USER or "mesaemprendimientosloja@gmail.com"
        try:
            resp = httpx.post(
                "https://api.brevo.com/v3/smtp/email",
                headers={
                    "api-key": config.BREVO_API_KEY,
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                },
                json={
                    "sender": {"name": config.SMTP_FROM_NAME, "email": sender_email},
                    "to": [{"email": to_email, "name": recipient_name or to_email}],
                    "subject": full_subject,
                    "htmlContent": html_body,
                    "textContent": plain_text,
                },
                timeout=15.0,
            )
            if 200 <= resp.status_code < 300:
                print(f"[EMAIL-SENT-BREVO] Correo enviado a {to_email}: {subject}", flush=True)
                return True
            print(f"[EMAIL-ERROR-BREVO] HTTP {resp.status_code} para {to_email}: {resp.text}", flush=True)
            return False
        except Exception as exc:
            print(f"[EMAIL-ERROR-BREVO] No se pudo enviar a {to_email}: {exc}", flush=True)
            return False

    # 2. Fallback: Gmail SMTP directo (local / EC2)
    msg = MIMEMultipart("alternative")
    msg["From"] = f"{config.SMTP_FROM_NAME} <{config.SMTP_USER}>"
    msg["To"] = to_email
    msg["Subject"] = full_subject
    msg.attach(MIMEText(plain_text, "plain", "utf-8"))
    msg.attach(MIMEText(html_body, "html", "utf-8"))

    try:
        with smtplib.SMTP(config.SMTP_HOST, config.SMTP_PORT, timeout=15) as server:
            server.ehlo()
            server.starttls()
            server.ehlo()
            server.login(config.SMTP_USER, config.SMTP_PASSWORD)
            server.sendmail(config.SMTP_USER, [to_email], msg.as_string())
        print(f"[EMAIL-SENT-SMTP] Correo enviado a {to_email}: {subject}", flush=True)
        return True
    except Exception as exc:
        print(f"[EMAIL-ERROR-SMTP] No se pudo enviar correo a {to_email}: {exc}", flush=True)
        return False
