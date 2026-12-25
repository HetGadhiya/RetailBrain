import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export const homes = {
  OWNER: "/admin",
  MANAGER: "/manager",
  CASHIER: "/cashier",
};

export default function ProtectedRoute({ role, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!Object.hasOwn(homes, user.role))
    return <p>Unknown account role. Contact your administrator.</p>;
  if (role !== user.role) return <Navigate to={homes[user.role]} replace />;
  return children;
}
