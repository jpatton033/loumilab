import { Navigate, useLocation } from "react-router-dom";
import { legacyTarget } from "@/data/seoRoutes";

/** Forwards old /orders marketing and dashboard addresses to their new page, keeping query and hash. */
export default function LegacyOrdersRedirect() {
  const { pathname, search, hash } = useLocation();
  return <Navigate to={legacyTarget(pathname) + search + hash} replace />;
}
