@echo off
title Mesa de Emprendimientos de Loja — Iniciando Servidores
echo ============================================================
echo   Mesa de Emprendimientos de la Ciudad de Loja (UIDE)
echo   Iniciando Backend (FastAPI :8000) y Frontend (React :5173)
echo ============================================================

start "Backend FastAPI (Puerto 8000)" cmd /k "cd /d C:\Users\crore\Desktop\Articulo\mesa-emprendimientos-web\backend && python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000"

timeout /t 3 /nobreak >nul

start "Frontend React Vite (Puerto 5173)" cmd /k "cd /d C:\Users\crore\Desktop\Articulo\mesa-emprendimientos-web\frontend && npm run dev -- --host 127.0.0.1 --port 5173"

timeout /t 3 /nobreak >nul
start http://127.0.0.1:5173
echo.
echo Servidores iniciados!
echo - Aplicativo Web: http://127.0.0.1:5173
echo - API Swagger:    http://127.0.0.1:8000/docs
pause
