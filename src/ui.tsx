import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CircleHelp,
  GraduationCap,
  Search,
  ChevronRight,
  X,
  Plus,
  Check,
} from "lucide-react";
import { useCatalog } from "./state";
import { search, type Entry } from "./domain";
export const askUrl = (q = "", topic = "") =>
  "/questions/new?" + new URLSearchParams({ q, topic });
export function Ask({
  query = "",
  topic = "",
}: {
  query?: string;
  topic?: string;
}) {
  const location = useLocation();
  return (
    <div className="ask">
      <strong>Не нашли ответ?</strong>
      <Link
        className="btn primary"
        to={askUrl(query, topic)}
        state={{ background: location }}
      >
        <Plus /> Задать вопрос
      </Link>
    </div>
  );
}
export function Header({
  title,
  back = "/",
  backState,
  label = "Главная",
  children,
}: {
  title: string;
  back?: string;
  backState?: unknown;
  label?: string;
  children?: ReactNode;
}) {
  return (
    <>
      <header>
        <Link to={back} state={backState}>
          <ArrowLeft />
          <span className="sr-only">{label}</span>
        </Link>
        <h1>{title}</h1>
        {children ?? (
          <Link to="/search">
            <Search />
            Поиск
          </Link>
        )}
      </header>
    </>
  );
}
export function Row({
  entry,
  detail = false,
}: {
  entry: Entry;
  detail?: boolean;
}) {
  const loc = useLocation();
  return (
    <Link
      className="row"
      to={entry.url}
      state={{ from: loc.pathname + loc.search, fromState: loc.state }}
    >
      <span className={"icon " + (entry.kind === "Пульс" ? "" : "purple")}>
        {entry.kind === "Пульс" ? <CircleHelp /> : <GraduationCap />}
      </span>
      <span>
        {detail && (
          <small>
            {entry.kind} · {entry.category}
          </small>
        )}
        {entry.title}
      </span>
      <ChevronRight />
    </Link>
  );
}
export function SearchBox({
  initial = "",
  auto = false,
}: {
  initial?: string;
  auto?: boolean;
}) {
  const { items } = useCatalog(),
    navigate = useNavigate();
  const [value, set] = useState(initial),
    [open, show] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const results = open && value.trim() ? search(items, value).slice(0, 4) : [];
  useEffect(() => {
    if (auto) input.current?.focus();
  }, [auto]);
  return (
    <form
      role="search"
      className="search"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) show(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") show(false);
      }}
      onSubmit={(e) => {
        e.preventDefault();
        show(false);
        navigate("/search?q=" + encodeURIComponent(value.trim()));
      }}
    >
      <div className="field">
        <Search />
        <input
          ref={input}
          type="search"
          aria-label="Поиск по всем материалам"
          placeholder="Поиск по вопросам"
          value={value}
          maxLength={160}
          onFocus={() => show(true)}
          onChange={(e) => {
            set(e.target.value);
            show(true);
          }}
        />
        {value ? (
          <button
            type="button"
            aria-label="Очистить"
            onClick={() => {
              set("");
              input.current?.focus();
            }}
          >
            <X />
          </button>
        ) : null}
        <button aria-label="Найти">
          <ArrowRight />
        </button>
      </div>
      {results.length > 0 && (
        <div className="suggest">
          {results.map((entry) => (
            <Row key={entry.url} entry={entry} detail />
          ))}
          <button>
            Все результаты <ArrowRight />
          </button>
        </div>
      )}
    </form>
  );
}
export function ApiStatus() {
  const { status, faq, reload } = useCatalog();
  if (status === "ready" && faq.length) return null;
  return (
    <div role="status" className="notice">
      {status === "loading"
        ? "Загружаем вопросы…"
        : status === "error"
          ? "Не удалось загрузить вопросы об учёбе."
          : "Пока нет вопросов об учёбе."}
      {status !== "loading" && <button onClick={reload}>Повторить</button>}
    </div>
  );
}
export function Feedback({ id }: { id: string }) {
  const [answer, set] = useState(() => {
      try {
        return localStorage.getItem("qa.vote." + id) || "";
      } catch {
        return "";
      }
    }),
    [message, notify] = useState("");
  function vote(v: string) {
    try {
      localStorage.setItem("qa.vote." + id, v);
      set(v);
      notify("");
    } catch {
      notify("Не удалось сохранить оценку");
    }
  }
  return (
    <div className="actions feedback" role="group" aria-label="Оценка ответа">
      <span className="feedback-label" aria-live="polite">
        {answer ? "Спасибо за оценку!" : "Ответ помог?"}
      </span>
      <div className="feedback-options">
        {["Да", "Нет"].map((v) => (
          <button
            type="button"
            className="feedback-choice"
            key={v}
            aria-pressed={answer === v}
            onClick={() => vote(v)}
          >
            {answer === v && (
              <Check className="feedback-check" aria-hidden="true" />
            )}
            {v}
          </button>
        ))}
      </div>
      {message && <small role="status">{message}</small>}
    </div>
  );
}
export function Missing() {
  return (
    <>
      <Header title="Страница не найдена" />
      <Link to="/search">
        Найти материал <ArrowRight />
      </Link>
    </>
  );
}
