import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ProtectedRoute, RoleGate } from "./components/ProtectedRoute";
import { Layout } from "./components/Layout";
import { Login } from "./pages/Login";
import { RecuperarPassword } from "./pages/RecuperarPassword";
import { Dashboard } from "./pages/Dashboard";
import { Materiales } from "./pages/Materiales";
import { Movimientos } from "./pages/Movimientos";
import { Historial } from "./pages/Historial";
import { Usuarios } from "./pages/Usuarios";
import { Categorias } from "./pages/Categorias";
import { Galeria } from "./pages/Galeria";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/recuperar-password" element={<RecuperarPassword />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/materiales" element={<Materiales />} />
              <Route path="/categorias" element={<Categorias />} />
              <Route path="/historial" element={<Historial />} />
              <Route path="/galeria" element={<Galeria />} />
              <Route element={<RoleGate roles={["admin", "almacenista"]} />}>
                <Route path="/movimientos" element={<Movimientos />} />
              </Route>
              <Route element={<RoleGate roles={["admin"]} />}>
                <Route path="/usuarios" element={<Usuarios />} />
              </Route>
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
