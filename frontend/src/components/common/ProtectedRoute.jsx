import { Navigate } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";

export function ProtectedRoute({ allowedRoles, children }) {
  const { user } = useAuthStore();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const fallback =
      user.role === "ADMIN" ? "/admin" : user.role === "VENDOR" ? "/vendor" : "/customer";
    return <Navigate to={fallback} replace />;
  }
  return children;
}
