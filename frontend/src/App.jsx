import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Catalogo from "./pages/Catalogo";
import MapaFerias from "./pages/MapaFerias";
import Login from "./pages/Login";
import Registro from "./pages/Registro";
import PanelCiudadano from "./pages/PanelCiudadano";
import PanelEmprendedor from "./pages/PanelEmprendedor";
import PanelAdmin from "./pages/PanelAdmin";
import Privacidad from "./pages/Privacidad";
import RecuperarPassword from "./pages/RecuperarPassword";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
          <Navbar />
          <main style={{ flex: 1 }}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/catalogo" element={<Catalogo />} />
              <Route path="/mapa" element={<MapaFerias />} />
              <Route path="/favoritos" element={<PanelCiudadano />} />
              <Route path="/login" element={<Login />} />
              <Route path="/registro" element={<Registro />} />
              <Route path="/privacidad" element={<Privacidad />} />
              <Route path="/recuperar" element={<RecuperarPassword />} />
              <Route
                path="/emprendedor"
                element={
                  <ProtectedRoute allowedRoles={["emprendedor"]}>
                    <PanelEmprendedor />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={["admin"]}>
                    <PanelAdmin />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
