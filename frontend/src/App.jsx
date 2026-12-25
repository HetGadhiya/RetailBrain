import Admin from "./pages/Admin";
import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute, { homes } from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import "./styles/Login.css";

function AppRoutes() {
  const { user } = useAuth();
  const home =
    user && Object.hasOwn(homes, user.role) ? homes[user.role] : "/login";
  return (
    <Routes>
      <Route
        path="/login"
        element={home === "/login" ? <Login /> : <Navigate to={home} replace />}
      />
      {Object.entries(homes).map(([role, path]) => (
        <Route
          key={role}
          path={role === "OWNER" ? "/admin/*" : path}
          element={
            <ProtectedRoute role={role}>
              {role === "OWNER" ? <Admin /> : <Dashboard />}
            </ProtectedRoute>
          }
        />
      ))}
      <Route path="*" element={<Navigate to={home} replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
