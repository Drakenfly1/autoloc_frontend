import { createRoot } from "react-dom/client";
import { useState, useEffect, lazy, Suspense } from "react";
import { MotionConfig } from "motion/react";
import "@fontsource-variable/plus-jakarta-sans";
import "./style.css";
import Home from "./Home";
import { Spinner } from "./ui";
const Dashboard = lazy(() => import("./Dashboard"));
function App() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    function change() {
      setHash(location.hash);
    }
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  const dashboard = hash.startsWith("#gestion");
  useEffect(() => {
    if (dashboard) window.scrollTo(0, 0);
    else document.getElementById(hash.slice(1) || "accueil")?.scrollIntoView();
  }, [hash, dashboard]);
  return (
    <MotionConfig reducedMotion="user">
      <Suspense fallback={<Spinner />}>
        {dashboard ? <Dashboard page={hash.split("/")[1]} /> : <Home />}
      </Suspense>
    </MotionConfig>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
