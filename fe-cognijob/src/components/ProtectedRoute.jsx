import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import {
  getToken,
  getUser,
  getFingerprint,
  getBrowserFingerprint,
  removeToken,
} from "../utils/storage";

const ProtectedRoute = ({ allowedRoles }) => {
  const location = useLocation();
  const token = getToken();
  const user = getUser();
  const savedFingerprint = getFingerprint();
  const currentBrowser = getBrowserFingerprint();

  if (token) {
    if (!savedFingerprint) {
      localStorage.setItem("browser_fingerprint", currentBrowser);
    } else if (savedFingerprint !== currentBrowser) {
      removeToken();
      return <Navigate to="/login" replace />;
    }
  }

  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const userRole = user?.role;
  if (allowedRoles && !allowedRoles.includes(userRole)) {
    if (userRole === "recruiter") {
      return <Navigate to="/recruiter/dashboard" replace />;
    }
    if (userRole === "job_seeker" || userRole === "jobseeker") {
      return <Navigate to="/jobseeker/joblisting" replace />;
    }
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
