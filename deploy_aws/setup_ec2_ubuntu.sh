#!/usr/bin/env bash
# Script de despliegue automático en AWS EC2 (Ubuntu 22.04 / 24.04)
# Aplicativo Web: Mesa de Emprendimientos de la Ciudad de Loja
# Uso: bash deploy_aws/setup_ec2_ubuntu.sh tu-subdominio.duckdns.org

set -euo pipefail

DOMAIN="${1:-}"
if [ -z "$DOMAIN" ]; then
  echo "Uso: bash deploy_aws/setup_ec2_ubuntu.sh tu-subdominio.duckdns.org"
  exit 1
fi

APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
DB_NAME="mesa_emprendimientos_loja"
DB_USER="mesa_user"
DB_PASS="$(openssl rand -hex 12)"
JWT_SECRET="$(openssl rand -hex 32)"

echo "=== [1/6] Actualizando paquetes del sistema (Ubuntu) ==="
sudo apt-get update -y
sudo apt-get install -y python3 python3-venv python3-pip mysql-server nginx certbot python3-certbot-nginx curl

if ! command -v node >/dev/null 2>&1 || [ "$(node -v | cut -d. -f1 | tr -d v)" -lt 18 ]; then
  echo "=== Instalando Node.js 20 LTS ==="
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi

echo "=== [2/6] Configurando MySQL 8.0 ==="
sudo systemctl enable --now mysql
sudo mysql <<SQL
CREATE DATABASE IF NOT EXISTS ${DB_NAME} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS '${DB_USER}'@'localhost' IDENTIFIED BY '${DB_PASS}';
ALTER USER '${DB_USER}'@'localhost' IDENTIFIED BY '${DB_PASS}';
GRANT ALL PRIVILEGES ON ${DB_NAME}.* TO '${DB_USER}'@'localhost';
FLUSH PRIVILEGES;
SQL

echo "=== [3/6] Configurando Backend FastAPI + .env de producción ==="
cd "${APP_DIR}/backend"
python3 -m venv venv
./venv/bin/pip install --upgrade pip
./venv/bin/pip install -r requirements.txt

# Preserva tus credenciales de Google OAuth y Gmail si ya subiste backend/.env
EXISTING_GOOGLE_ID=""
EXISTING_SMTP_USER=""
EXISTING_SMTP_PASS=""
EXISTING_ADMIN_EMAILS="mesaemprendimientosloja@gmail.com"

if [ -f .env ]; then
  EXISTING_GOOGLE_ID="$(grep -E '^GOOGLE_CLIENT_ID=' .env | cut -d= -f2- || true)"
  EXISTING_SMTP_USER="$(grep -E '^SMTP_USER=' .env | cut -d= -f2- || true)"
  EXISTING_SMTP_PASS="$(grep -E '^SMTP_PASSWORD=' .env | cut -d= -f2- || true)"
  FOUND_ADMIN="$(grep -E '^ADMIN_EMAILS=' .env | cut -d= -f2- || true)"
  if [ -n "$FOUND_ADMIN" ]; then EXISTING_ADMIN_EMAILS="$FOUND_ADMIN"; fi
fi

cat > .env <<EOF
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=${DB_USER}
DB_PASSWORD=${DB_PASS}
DB_NAME=${DB_NAME}
USE_SQLITE_FALLBACK=false
JWT_SECRET=${JWT_SECRET}
JWT_EXPIRE_MINUTES=480
CORS_ORIGINS=https://${DOMAIN},http://${DOMAIN}
GOOGLE_CLIENT_ID=${EXISTING_GOOGLE_ID}
ADMIN_EMAILS=${EXISTING_ADMIN_EMAILS}
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=${EXISTING_SMTP_USER}
SMTP_PASSWORD=${EXISTING_SMTP_PASS}
SMTP_FROM_NAME=Mesa de Emprendimientos de Loja
EOF

chmod 600 .env

echo "=== [4/6] Creando servicio systemd para FastAPI (24/7) ==="
sudo tee /etc/systemd/system/mesa-loja-api.service >/dev/null <<SERVICE
[Unit]
Description=Mesa de Emprendimientos de Loja - FastAPI Backend
After=network.target mysql.service

[Service]
User=${USER}
WorkingDirectory=${APP_DIR}/backend
ExecStart=${APP_DIR}/backend/venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
SERVICE

sudo systemctl daemon-reload
sudo systemctl enable --now mesa-loja-api
sudo systemctl restart mesa-loja-api

echo "=== [5/6] Compilando Frontend React para producción ==="
cd "${APP_DIR}/frontend"
npm ci
npm run build

echo "=== [6/6] Configurando Nginx + Reverse Proxy (/api y /static) ==="
sudo tee /etc/nginx/sites-available/mesa-loja >/dev/null <<NGINX
server {
    listen 80;
    server_name ${DOMAIN};

    client_max_body_size 10M;

    root ${APP_DIR}/frontend/dist;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:8000/api/;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }

    location /static/ {
        proxy_pass http://127.0.0.1:8000/static/;
        proxy_set_header Host \$host;
    }

    location / {
        try_files \$uri \$uri/ /index.html;
    }
}
NGINX

sudo ln -sf /etc/nginx/sites-available/mesa-loja /etc/nginx/sites-enabled/mesa-loja
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx

echo ""
echo "=================================================================="
echo "  DESPLIEGUE BASE COMPLETO EN http://${DOMAIN}"
echo "=================================================================="
echo "Siguiente paso (activar HTTPS gratuito para Google OAuth):"
echo "  sudo certbot --nginx -d ${DOMAIN}"
echo ""
echo "Verificar estado del backend:"
echo "  sudo systemctl status mesa-loja-api"
echo "=================================================================="
