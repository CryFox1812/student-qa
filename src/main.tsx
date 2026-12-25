import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  HashRouter,
  Route,
  Routes,
  useLocation,
  useNavigate,
  type Location,
} from "react-router-dom";
import "@fontsource-variable/onest";
import "./styles.css";
import { Provider } from "./state";
import { Home, Results, FAQPage } from "./pages/Library";
import { Guides, Article } from "./pages/Guides";
import { Tour } from "./pages/Tour";
import { Questions } from "./pages/Questions";
import { Missing } from "./ui";
function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const editorOpen = /^\/questions\/[^/]+\/?$/.test(location.pathname);
  const background = editorOpen
    ? (location.state?.background as Location | undefined)
    : undefined;
  const displayLocation = editorOpen
    ? (background ?? {
        ...location,
        pathname: "/questions",
        search: "",
        hash: "",
        state: null,
        key: "questions-direct",
      })
    : location;
  const { pathname, hash } = displayLocation;
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  useEffect(() => {
    document.title =
      ((
        document.querySelector("dialog.question-editor[open] h2") ??
        document.querySelector("h1")
      )?.textContent || "Вопросы и ответы") + " · РТУ МИРЭА";
  }, [location.pathname]);
  useEffect(() => {
    function handle(e: KeyboardEvent) {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.code === "KeyK" &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        const input = document.querySelector<HTMLInputElement>(".search input");
        if (input) input.focus();
        else if (!pathname.startsWith("/questions/")) navigate("/search");
      }
    }
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [navigate, pathname]);
  return (
    <>
      <main
        className={
          pathname === "/search"
            ? "results-page"
            : pathname === "/faq"
              ? "faq-page"
              : pathname.startsWith("/guides/")
                ? "article-page"
                : undefined
        }
      >
        <Routes location={displayLocation}>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<Results />} />
          <Route path="/guides" element={<Guides />} />
          <Route path="/guides/:id" element={<Article />} />
          <Route path="/faq" element={<FAQPage />} />
          <Route path="/tour" element={<Tour />} />
          <Route
            path="/questions"
            element={<Questions key={displayLocation.key} />}
          />
          <Route path="*" element={<Missing />} />
        </Routes>
      </main>
      {editorOpen && (
        <Routes>
          <Route
            path="/questions/:id"
            element={<Questions key={location.key} />}
          />
        </Routes>
      )}
    </>
  );
}
const Router = import.meta.env.BASE_URL === "/" ? BrowserRouter : HashRouter;
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Router>
      <Provider>
        <App />
      </Provider>
    </Router>
  </StrictMode>,
);
