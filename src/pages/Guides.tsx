import {
  Link,
  useLocation,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  Plus,
  Minus,
  ChevronRight,
  CircleHelp,
  Search,
  Map,
  ArrowRight,
} from "lucide-react";
import { guides, sections, search } from "../domain";
import { useCatalog } from "../state";
import { Ask, Feedback, Header, Missing, Row } from "../ui";
import styles from "./Map.module.css";
import { branches } from "./pulse";
import { ScreenMap } from "./ScreenMap";
import { useSectionFlash } from "./useSectionFlash";
export function Guides() {
  const [p, set] = useSearchParams();
  const { items } = useCatalog();
  const q = p.get("q") || "",
    selected = p.get("screen") || sections[0],
    zoom = p.has("zoom") ? Number(p.get("zoom")) : 100;
  function update(next: Record<string, string>) {
    set({ ...Object.fromEntries(p), ...next }, { replace: true });
  }
  const results = search(
    items.filter((i) => i.kind === "Пульс"),
    q,
  );
  return (
    <>
      <Header title="Справки Пульса">{false}</Header>
      <div className={styles.tabs}>
        <button
          aria-pressed={p.get("view") !== "map"}
          onClick={() => update({ view: "list" })}
        >
          Справки <CircleHelp />
        </button>
        <button
          aria-pressed={p.get("view") === "map"}
          onClick={() => update({ view: "map" })}
        >
          Карта Пульса <Map />
        </button>
      </div>
      <div
        className={styles.layout}
        data-view={p.get("view") === "map" ? "map" : "list"}
      >
        <section>
          <label className={styles.find}>
            <Search />
            <input
              className="filter"
              type="search"
              placeholder="Найти справку"
              aria-label="Найти справку"
              value={q}
              onChange={(e) => update({ q: e.target.value })}
            />
            <ArrowRight aria-hidden="true" className={styles.searchArrow} />
          </label>
          {sections.map((c) => {
            const entries = results.filter((i) => i.category === c);
            if (!entries.length) return null;
            const open = !!q || c === selected;
            const Icon = branches.find((b) => b.name === c)?.icon || Map;
            return (
              <article className={open ? styles.open : styles.closed} key={c}>
                <button
                  aria-expanded={open}
                  onClick={() =>
                    update({ screen: c === selected && !q ? "none" : c, q: "" })
                  }
                >
                  <span className="icon">
                    <Icon />
                  </span>
                  {c === sections[0]
                    ? "О дисциплине"
                    : c === "Расписания"
                      ? "Мои расписания"
                      : c}
                  {open ? <Minus /> : <Plus />}
                </button>
                {open && entries.map((i) => <Row key={i.url} entry={i} />)}
              </article>
            );
          })}
          {!results.length && <p>Справки не найдены</p>}
        </section>
        <ScreenMap
          selected={p.get("screen") || "none"}
          select={(screen) => update({ screen, q: "", view: "list" })}
          initial={{
            zoom,
            x: Number(p.get("x") ?? 0),
            y: Number(p.get("y") ?? 0),
          }}
          save={(v) =>
            update({
              zoom: v.zoom.toFixed(2),
              x: v.x.toFixed(4),
              y: v.y.toFixed(4),
            })
          }
        />
      </div>
      <Ask query={q} topic={selected} />
    </>
  );
}
export function Article() {
  const { id } = useParams(),
    loc = useLocation(),
    { items } = useCatalog();
  const guide = guides.find((g) => g.id === id);
  const jumpToSection = useSectionFlash(id);
  if (!guide) return <Missing />;
  const from: string = loc.state?.from || "/guides";
  const related = items
    .filter((i) => "guide" in i && i.guide === id)
    .slice(0, 2);
  const groups: { title: string; blocks: typeof guide.blocks }[] = [];
  for (const block of guide.blocks) {
    const title = block.group || block.title;
    const previous = groups.at(-1);
    if (previous?.title === title) previous.blocks.push(block);
    else groups.push({ title, blocks: [block] });
  }
  const tocLinks = (
    id === "attendance"
      ? [
          { title: "Как читать шкалу", index: -1 },
          ...guide.blocks.map((block, index) => ({
            title: block.title,
            index,
          })),
        ]
      : groups.map((g, index) => ({ title: g.title, index }))
  ).map((g, i) => {
    const hash = id === "attendance" ? "#attendance-" + g.index : "#part-" + i;
    return (
      <Link
        key={i}
        to={{ pathname: loc.pathname, search: loc.search, hash }}
        state={loc.state}
        onClick={(event) => jumpToSection(event, hash)}
        preventScrollReset
      >
        {g.title}
        <ChevronRight />
      </Link>
    );
  });
  const attendanceBlocks = groups.flatMap((group) =>
    group.blocks.map((block, j) => (
      <div
        className="block"
        key={block.title}
        data-section={j === 0 ? "" : undefined}
        id={"attendance-" + guide.blocks.indexOf(block)}
      >
        <div className="sample sample-export">
          <img
            src={
              import.meta.env.BASE_URL +
              "assets/attendance-sample-" +
              guide.blocks.indexOf(block) +
              ".png"
            }
            alt={block.sample || block.title}
          />
        </div>
        <h3>{block.title}</h3>
        <p>{block.text}</p>
      </div>
    )),
  );
  return (
    <>
      <Header
        title={guide.title}
        back={from}
        backState={
          loc.state?.fromState ??
          (from.startsWith("/tour")
            ? { returnTo: loc.state?.returnTo }
            : undefined)
        }
        label={
          from.startsWith("/search")
            ? "К результатам"
            : from.startsWith("/faq")
              ? "К вопросам"
              : from.startsWith("/tour")
                ? "К экскурсии"
                : "Все справки"
        }
      >
        {false}
      </Header>
      <div className="split">
        <aside className="toc toc-desktop">
          <div className="toc-label">
            Содержание <Minus />
          </div>
          {tocLinks}
          {related.length > 0 && (
            <div className="toc-related">
              <h2>Похожие вопросы</h2>
              {related.map((e) => (
                <Row key={e.url} entry={e} />
              ))}
            </div>
          )}
        </aside>
        <details className="toc toc-mobile-toggle">
          <summary>
            <span>Содержание</span>
            <Plus className="toc-plus" aria-hidden="true" />
            <Minus className="toc-minus" aria-hidden="true" />
          </summary>
          {tocLinks}
        </details>
        <section>
          <div className="notice" id="attendance--1">
            {id === "attendance" && <strong>Как читать шкалу</strong>}
            <p>
              {id === "attendance"
                ? "Верхняя шкала показывает все занятия. Для рейтинга важны занятия в зелёной рамке."
                : guide.summary}
            </p>
          </div>
          {id === "attendance" ? (
            <div className="article-columns attendanceGrid">
              <div>{attendanceBlocks.slice(0, 4)}</div>
              <div>{attendanceBlocks.slice(4)}</div>
            </div>
          ) : (
            groups.map((g, i) => (
              <section key={i} data-section id={"part-" + i}>
                <h2>{g.title}</h2>
                <div className="blocks">
                  {g.blocks.map((b) => (
                    <div key={b.title} className="block">
                      {b.sample && (
                        <>
                          <div
                            className={
                              "sample sample" + guide.blocks.indexOf(b)
                            }
                          >
                            <strong>{b.sample}</strong>
                          </div>
                          <h3>{b.title}</h3>
                        </>
                      )}
                      <p>{b.text}</p>
                    </div>
                  ))}
                </div>
              </section>
            ))
          )}
          <div className="article-extra">
            <Feedback key={id} id={"/guides/" + id} />
            {related.length > 0 && (
              <div className="article-related-mobile">
                <h2>Похожие вопросы</h2>
                {related.map((i) => (
                  <Row key={i.url} entry={i} />
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
      <Ask topic={guide.category} />
    </>
  );
}
