import { CircularProgress, Stack } from "@mui/material";
import { PropsWithChildren } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { UserRole } from "../types";
import { useAuth } from "./AuthContext";

type RequireRoleProps = PropsWithChildren<{
  role?: UserRole;
}>;

export function RequireAuth({ children, role }: RequireRoleProps) {
  const { loading, user } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <Stack alignItems="center" sx={{ py: 8 }}>
        <CircularProgress />
      </Stack>
    );
  }

  if (!user) {
    return <Navigate to="/" replace state={{ from: location.pathname }} />;
  }

  if (role && user.role !== role) {
    return <Navigate to="/tournaments" replace />;
  }

  return <>{children}</>;
}
