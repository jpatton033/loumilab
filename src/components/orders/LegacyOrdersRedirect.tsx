import { Navigate, useLocation } from "react-router-dom";

/** Forwards old /orders marketing and dashboard addresses to /sites, keeping the rest of the path, query and hash. */
export default function LegacyOrdersRedirect() {
  const { pathname, search, hash } = useLocation();
  return <Navigate to={pathname.replace(/^\/orders/, "/sites") + search + hash} replace />;
}
