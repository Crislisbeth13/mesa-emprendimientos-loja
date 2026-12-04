# Guía Paso a Paso — Despliegue en AWS EC2 (Gratis Free Tier, Ohio `us-east-2`)

Con esta guía tu plataforma de la **Mesa de Emprendimientos de la Ciudad de Loja** quedará publicada **24/7 en internet con HTTPS gratuito**, lista para cualquier celular o PC y con **"Continuar con Google"** funcionando para todos.

---

## Paso 1: Crear la instancia EC2 en tu Consola de AWS (3 minutos)
1. En la barra superior de búsqueda de tu Consola de AWS (región **Estados Unidos (Ohio)**), escribe **`EC2`** y entra a **EC2**.
2. Haz clic en el botón naranja **Lanzar instancia (Launch instance)**.
3. Configura únicamente esto:
   - **Nombre:** `mesa-emprendimientos-loja`
   - **Imagen del sistema operativo (AMI):** **Ubuntu** → **Ubuntu Server 24.04 LTS** *(Apto para capa gratuita / Free tier eligible)*.
   - **Tipo de instancia:** **`t2.micro`** o **`t3.micro`** *(Apto para capa gratuita)*.
   - **Par de claves (Key pair):** Haz clic en **Crear nuevo par de claves** → nombre `mesa-loja-key` → tipo `RSA` → formato **`.pem`** → se descargará `mesa-loja-key.pem` en tu carpeta `Descargas` (**guárdalo bien**).
   - **Configuración de red (Firewall / Security Group):** Marca las **3 casillas**:
     - [x] Permitir tráfico **SSH** desde cualquier lugar (`22`)
     - [x] Permitir tráfico **HTTPS** desde internet (`443`)
     - [x] Permitir tráfico **HTTP** desde internet (`80`)
   - **Almacenamiento:** `20 GiB` gp3 *(incluido en los 30 GiB gratuitos de AWS Free Tier)*.
4. Haz clic en **Lanzar instancia**.
5. Entra a **Instancias**, selecciona `mesa-emprendimientos-loja` y copia su **Dirección IPv4 pública** (ejemplo: `3.145.xx.xx`).

---

## Paso 2: Crear tu dominio HTTPS gratis en DuckDNS (1 minuto)
Google OAuth exige un dominio con `https://` (no acepta IPs sueltas).
1. Entra a **[https://www.duckdns.org/](https://www.duckdns.org/)** e inicia sesión con tu cuenta de Google.
2. En **sub domain**, escribe un nombre libre, por ejemplo: **`mesa-loja`** → pulsa **add domain** (tu dirección quedará `mesa-loja.duckdns.org`).
3. En la casilla **current ip**, pega la **Dirección IPv4 pública** de tu EC2 y pulsa **update ip**.

---

## Paso 3: Subir tu proyecto desde tu PC a la EC2 (2 minutos)
Abre **PowerShell** en tu computadora (reemplaza `3.145.xx.xx` por la IP pública real de tu EC2):

1. **Comprime tu proyecto (sin `node_modules` ni archivos pesados):**
   ```powershell
   Set-Location c:\Users\crore\Desktop\Articulo
   tar --exclude="node_modules" --exclude=".git" --exclude="dist" --exclude="__pycache__" --exclude="venv" -czf mesa-loja.tar.gz mesa-emprendimientos-web
   ```

2. **Sube el paquete a tu EC2:**
   ```powershell
   scp -i "$env:USERPROFILE\Downloads\mesa-loja-key.pem" mesa-loja.tar.gz ubuntu@3.145.xx.xx:/home/ubuntu/
   ```
   *(Si pregunta `Are you sure you want to continue connecting?`, escribe `yes` y presiona Enter).*

---

## Paso 4: Instalar y encender todo con 1 solo comando en tu EC2 (4 minutos)
Conéctate por SSH a tu EC2 desde PowerShell:
```powershell
ssh -i "$env:USERPROFILE\Downloads\mesa-loja-key.pem" ubuntu@3.145.xx.xx
```

Ya dentro de tu servidor Ubuntu, ejecuta estos **3 comandos** (reemplaza `mesa-loja.duckdns.org` por el subdominio que creaste en DuckDNS):
```bash
tar -xzf mesa-loja.tar.gz
cd mesa-emprendimientos-web
bash deploy_aws/setup_ec2_ubuntu.sh mesa-loja.duckdns.org
```

Cuando termine, activa el **certificado HTTPS gratuito (Let's Encrypt)** con:
```bash
sudo certbot --nginx -d mesa-loja.duckdns.org
```
*(Te pedirá tu correo `mesaemprendimientosloja@gmail.com` y aceptar términos con `Y`)*.

---

## Paso 5: Autorizar tu dominio en Google Cloud Console (1 minuto)
1. Entra a **[Google Cloud Console → APIs y servicios → Credenciales](https://console.cloud.google.com/apis/credentials)**.
2. Abre tu ID de cliente OAuth 2.0 (`619069910826-1o76ijq8gp412riite3usqul07hj58nn...`).
3. En **Orígenes de JavaScript autorizados**, agrega:
   - `https://mesa-loja.duckdns.org` *(tu dominio exacto, sin `/` al final)*.
4. Guarda los cambios.
5. En el menú izquierdo entra a **Pantalla de consentimiento de OAuth** → si dice *"En pruebas"*, pulsa **Publicar aplicación (En producción)** para que **cualquier emprendedor con Gmail** pueda iniciar sesión.

---

## ¡Listo!
Abre **`https://mesa-loja.duckdns.org`** desde cualquier teléfono o computadora del mundo:
- Funciona **24/7** aunque apagues tu laptop.
- Tiene **HTTPS seguro** (candado verde).
- **Continuar con Google**, **Gmail SMTP**, **Google Maps**, **WhatsApp**, **subida de fotos** y **MySQL 8.0** funcionan para todos.
