import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  CircleHelp,
  CalendarDays,
  FileText,
  BookOpen,
  LayoutGrid,
  GraduationCap,
  ArrowRight,
  Plus,
  Play,
  Minus,
  Search,
  Files,
} from "lucide-react";
import { useCatalog } from "../state";
import { faqUrl, guides, search } from "../domain";
import {
  ApiStatus,
  Ask,
  askUrl,
  Feedback,
  Header,
  Row,
  SearchBox,
} from "../ui";
export function Home() {
  const location = useLocation();
  const { items } = useCatalog();
  return (
    <>
      <section className="hero">
        <div>
          <h1>Вопросы и ответы</h1>
          <p>
            Об учёбе в РТУ МИРЭА <br className="mobile-break" />и о сервисе
            Пульс РТУ МИРЭА
          </p>
          <SearchBox />
        </div>
        <div className="art" aria-hidden="true">
          <b>?</b>
          <i>•••</i>
          <em>✦</em>
        </div>
      </section>
      <div className="pair">
        {[
          {
            title: "Справки Пульса",
            text: "Карта экранов и инструкции",
            to: "/guides",
            icon: <CircleHelp />,
          },
          {
            title: "Вопросы об учёбе",
            text: "Сессия, документы и стипендии",
            to: "/faq",
            icon: <GraduationCap />,
          },
        ].map((s) => (
          <Link className="portal" key={s.to} to={s.to}>
            <span className={"icon " + (s.to === "/faq" ? "purple" : "")}>
              {s.icon}
            </span>
            <div>
              <h2>{s.title}</h2>
              <p>{s.text}</p>
            </div>
            <ArrowRight />
          </Link>
        ))}
      </div>
      <div className="homeGrid">
        <section>
          <h2>Популярные вопросы</h2>
          {[
            "/faq?item=absence",
            "/guides/schedule",
            "/faq?item=mark",
            "/guides/changes",
          ].map((url) => {
            const entry = items.find((i) => i.url === url);
            return entry && <Row key={url} entry={entry} />;
          })}
          <ApiStatus />
        </section>
        <aside>
          <div className="tour">
            <h2>Впервые в Пульсе?</h2>
            <p>4 шага · 2 минуты</p>
            <Link className="btn" to="/tour">
              <Play /> Начать экскурсию
            </Link>
          </div>
        </aside>
      </div>
      <footer>
        <Link className="btn" to="/questions">
          <Files />
          Мои вопросы
        </Link>
        <Link
          className="btn primary"
          to={askUrl()}
          state={{ background: location }}
        >
          <Plus /> Задать вопрос
        </Link>
      </footer>
    </>
  );
}
export function Results() {
  const [params, set] = useSearchParams();
  const q = params.get("q") || "",
    type =
      ["Все", "Пульс", "Учёба"].find((item) => item === params.get("type")) ||
      "Все";
  const { items, status } = useCatalog();
  const matches = search(items, q);
  const filtered = matches.filter((e) => type === "Все" || e.kind === type);
  return (
    <>
      <Header title={q ? "Результаты поиска" : "Поиск"} />
      <SearchBox key={q} initial={q} auto={!q} />
      <div className="actions result-filters">
        {["Все", "Пульс", "Учёба"].map((v) => (
          <button
            key={v}
            aria-pressed={type === v}
            data-section-kind={
              v === "Учёба" ? "study" : v === "Пульс" ? "pulse" : "all"
            }
            onClick={() => set({ q, type: v })}
          >
            {v} · {matches.filter((e) => v === "Все" || e.kind === v).length}
          </button>
        ))}
      </div>
      <div className="layout">
        <section>
          {type !== "Пульс" && <ApiStatus />}
          {filtered.map((e) => (
            <Row key={e.url} entry={e} />
          ))}
          {!filtered.length && (type === "Пульс" || status === "ready") && (
            <div className="empty">
              <h2>Ничего не нашлось</h2>
              <p>Проверьте запрос или попробуйте другую тему.</p>
              <button onClick={() => set({})}>Сбросить поиск</button>
            </div>
          )}
        </section>
      </div>
      <Ask query={q} />
    </>
  );
}
export function FAQPage() {
  const { faq, status } = useCatalog();
  const [params, set] = useSearchParams(),
    loc = useLocation();
  const active = faq.find((i) => i.id === params.get("item"));
  const categories = [...new Set(faq.map((i) => i.category))];
  const category =
    active?.category ||
    categories.find((item) => item === params.get("topic")) ||
    categories[0] ||
    "";
  const q = params.get("q") || "";
  const categoryIcons = [
    CalendarDays,
    GraduationCap,
    FileText,
    BookOpen,
    LayoutGrid,
    CalendarDays,
  ];
  const rows = faq.filter((i) =>
    q
      ? (i.title + " " + i.answer + " " + i.category)
          .toLowerCase()
          .includes(q.trim().toLowerCase())
      : i.category === category,
  );
  const source = loc.state?.from;
  const from =
    typeof source === "string" &&
    (source.startsWith("/search") || source.startsWith("/guides/"))
      ? source
      : null;
  return (
    <>
      <Header
        title="Вопросы об учёбе"
        back={from || "/"}
        backState={from ? loc.state?.fromState : undefined}
        label={
          from?.startsWith("/search")
            ? "К результатам"
            : from
              ? "К справке"
              : "Главная"
        }
      />
      <label className="faq-filter">
        <Search aria-hidden="true" />
        <input
          className="filter"
          type="search"
          aria-label="Поиск по вопросам"
          placeholder="Искать во всех темах"
          value={q}
          onChange={(e) =>
            set({ q: e.target.value }, { replace: true, state: loc.state })
          }
        />
      </label>
      <ApiStatus />
      <div className="split">
        <aside>
          <h3>Темы</h3>
          <div className="categories">
            {categories.map((c, i) => {
              const Icon = categoryIcons[i] || CircleHelp;
              return (
                <button
                  key={c}
                  aria-pressed={!q && category === c}
                  onClick={() => set({ topic: c }, { state: loc.state })}
                >
                  <span className="icon">
                    <Icon />
                  </span>
                  {c}
                  <small>{faq.filter((i) => i.category === c).length}</small>
                </button>
              );
            })}
          </div>
        </aside>
        <section>
          <h2>{q ? "Все темы" : category}</h2>
          {status === "ready" && params.has("item") && !active && (
            <p>Вопрос не найден. Выберите другой из списка.</p>
          )}
          {rows.map((i) => {
            const open = i === active;
            const guide = guides.find((g) => g.id === i.guide);
            return (
              <article className={"faq " + (open ? "expanded" : "")} key={i.id}>
                <button
                  aria-expanded={open}
                  onClick={() =>
                    set(open ? { topic: category, q } : { item: i.id, q }, {
                      state: loc.state,
                      preventScrollReset: true,
                    })
                  }
                >
                  {i.title}
                  {open ? <Minus /> : <Plus />}
                </button>
                {open && (
                  <div>
                    <p>{i.answer}</p>
                    {guide && (
                      <Link
                        className="related-guide-link"
                        to={"/guides/" + guide.id}
                        state={{
                          from: loc.pathname + loc.search,
                          fromState: loc.state,
                        }}
                      >
                        <span className="related-guide-icon">
                          <CircleHelp />
                        </span>
                        <span className="related-guide-title">
                          {guide.title}
                        </span>
                        <ArrowRight className="related-guide-arrow" />
                      </Link>
                    )}
                    <Feedback id={faqUrl(i.id)} />
                  </div>
                )}
              </article>
            );
          })}
          {!rows.length && faq.length > 0 && <p>Совпадений нет.</p>}
        </section>
      </div>
      <Ask query={q} topic={q ? "" : category} />
    </>
  );
}
