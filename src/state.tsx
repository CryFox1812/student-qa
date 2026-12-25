import {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
  type ReactNode,
} from "react";
import { catalog, parseFAQ, type FAQ } from "./domain";
function load<T>(key: string, initial: T, valid: (v: unknown) => boolean) {
  try {
    const value = JSON.parse(localStorage.getItem("qa.v1." + key) ?? "null");
    return valid(value) ? (value as T) : initial;
  } catch {
    return initial;
  }
}
export function useStored<T>(
  key: string,
  initial: T,
  valid: (v: unknown) => boolean,
) {
  const [value, setValue] = useState<T>(() => load(key, initial, valid));
  const write = useCallback(
    (next: T) => {
      try {
        localStorage.setItem("qa.v1." + key, JSON.stringify(next));
        setValue(next);
        return true;
      } catch {
        return false;
      }
    },
    [key],
  );
  return [value, write] as const;
}
function useData() {
  const [faq, setFaq] = useState<FAQ[]>([]);
  const [status, setStatus] = useState<"loading" | "error" | "ready">(
    "loading",
  );
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    let active = true;
    setStatus("loading");
    const url = import.meta.env.VITE_FAQ_URL || "/api/faq";
    fetch(url, {
      signal: controller.signal,
      headers: url.startsWith("https://api.github.com/")
        ? { Accept: "application/vnd.github.raw+json" }
        : undefined,
    })
      .then((res) => {
        if (!res.ok) throw Error("HTTP " + res.status);
        return res.json();
      })
      .then(parseFAQ)
      .then((data) => {
        if (active) {
          setFaq(data);
          setStatus("ready");
        }
      })
      .catch(() => {
        if (active) setStatus("error");
      })
      .finally(() => clearTimeout(timer));
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [attempt]);
  const items = useMemo(() => catalog(faq), [faq]);
  return {
    faq,
    items,
    status,
    reload: () => retry((a) => a + 1),
  };
}
const Context = createContext<ReturnType<typeof useData> | null>(null);
export function Provider({ children }: { children: ReactNode }) {
  return <Context.Provider value={useData()}>{children}</Context.Provider>;
}
export function useCatalog() {
  const data = useContext(Context);
  if (!data) throw Error("Missing Provider");
  return data;
}
