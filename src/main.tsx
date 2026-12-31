import { createRoot } from "react-dom/client";
import { useEffect, lazy, Suspense } from "react";
import { MotionConfig } from "motion/react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
  useParams,
} from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "@fontsource-variable/plus-jakarta-sans";
import "./style.css";
import Home, { Site, Guide } from "./Home";
import { Fleet, CarPage, Locations, About } from "./Catalogue";
import { Spinner } from "./ui";
const Dashboard = lazy(() => import("./Dashboard"));
const client = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
});
function Management() {
  return <Dashboard page={useParams().page} />;
}
function App() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash === "#recherche")
      document.getElementById("recherche")?.scrollIntoView({ block: "center" });
    else window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, hash]);
  if (hash.startsWith("#gestion"))
    return (
      <Navigate
        replace
        to={
          hash.slice(1) === "gestion" ? "/gestion/resume" : "/" + hash.slice(1)
        }
      />
    );
  if (["#vehicules", "#service", "#esprit", "#accueil"].includes(hash))
    return (
      <Navigate replace to={hash === "#accueil" ? "/" : "/" + hash.slice(1)} />
    );
  return (
    <Routes>
      <Route
        path="/gestion"
        element={<Navigate replace to="/gestion/resume" />}
      />
      <Route path="/gestion/:page" element={<Management />} />
      <Route element={<Site />}>
        <Route index element={<Home />} />
        <Route path="vehicules" element={<Fleet />} />
        <Route path="vehicules/:id" element={<CarPage />} />
        <Route path="agences/:id?" element={<Locations />} />
        <Route path="service" element={<Guide detailed />} />
        <Route path="esprit" element={<About />} />
        <Route path="*" element={<Navigate replace to="/" />} />
      </Route>
    </Routes>
  );
}
createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <QueryClientProvider client={client}>
      <MotionConfig reducedMotion="user">
        <Suspense fallback={<Spinner />}>
          <App />
        </Suspense>
      </MotionConfig>
    </QueryClientProvider>
  </BrowserRouter>,
);
