import { Link, useLocation, useSearchParams } from "react-router-dom";
import { ArrowRight, ArrowLeft, Check, CircleHelp } from "lucide-react";
import { Header, Missing } from "../ui";
import { tour, screens } from "./pulse";
import { ScreenMap } from "./ScreenMap";
import s from "./Map.module.css";
export function Tour() {
  const [p, set] = useSearchParams(),
    loc = useLocation();
  const step = Number(p.get("step") || 1),
    current = tour[step - 1];
  if (!current) return <Missing />;
  const id = current.targets.at(-1)!;
  const picked = Number(p.get("node") ?? -1);
  const focus = current.targets.includes(picked) ? picked : id;
  const last = step === tour.length;
  function go(n: number, node?: number) {
    set(
      {
        step: String(n),
        ...(node === undefined ? {} : { node: String(node) }),
      },
      { replace: true, state: loc.state },
    );
  }
  return (
    <>
      <Header
        title="Знакомство с Пульсом"
        back={
          loc.state?.returnTo?.startsWith("/guides")
            ? loc.state.returnTo
            : "/guides"
        }
        label="К справкам"
      >
        <Link to={loc.state?.returnTo || "/"}>Закрыть</Link>
      </Header>
      <div className={s.layout + " " + s.guided}>
        <section className={s.lesson}>
          <nav aria-label="Шаги экскурсии">
            {tour.map((item, i) => (
              <button
                key={item.title}
                aria-current={i === step - 1 ? "step" : undefined}
                aria-label={item.task}
                title={item.task}
                data-done={i < step}
                onClick={() => go(i + 1)}
              />
            ))}
          </nav>
          <div aria-live="polite">
            <small>
              Шаг {step} из {tour.length}
            </small>
            <h2>{current.title}</h2>
            {current.targets.length > 1 && (
              <div className={s.path} aria-label="Маршрут на карте">
                {current.targets.map((n, j) => (
                  <span key={n}>
                    {j > 0 && <ArrowRight aria-hidden="true" />}
                    <button
                      aria-pressed={focus === n}
                      onClick={() => go(step, n)}
                    >
                      {screens[n].name}
                    </button>
                  </span>
                ))}
              </div>
            )}
            <strong className={s.task}>{current.task}</strong>
            <p>{current.text}</p>
          </div>
          <aside className={s.tip} data-tour-tip>
            <h3>{current.tip}</h3>
            <p>{current.hint}</p>
          </aside>
          {current.guide && (
            <Link
              className={s.openGuide}
              to={"/guides/" + current.guide}
              state={{
                from: loc.pathname + loc.search,
                returnTo: loc.state?.returnTo,
              }}
            >
              <span className={s.openGuideIcon}>
                <CircleHelp />
              </span>
              <span>Открыть справку</span>
              <ArrowRight className={s.openGuideArrow} />
            </Link>
          )}
        </section>
        <ScreenMap
          guided
          selected={screens[focus].name}
          select={(name) => {
            const index = tour.findIndex(
              (v) => screens[v.targets.at(-1)!].name === name,
            );
            if (index >= 0) go(index + 1);
          }}
        />
        <div className={s.next}>
          <button disabled={step === 1} onClick={() => go(step - 1)}>
            <ArrowLeft />
            Назад
          </button>
          {last ? (
            <Link className="btn primary" to={loc.state?.returnTo || "/"}>
              Готово <Check />
            </Link>
          ) : (
            <button className="primary" onClick={() => go(step + 1)}>
              Далее <ArrowRight />
            </button>
          )}
        </div>
      </div>
    </>
  );
}
