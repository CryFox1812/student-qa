import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
} from "react";
import { Maximize2, Minimize2, Minus, Plus, Scan, Play } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { origin, useCamera, type Camera } from "./useCamera";
import { screens, route, branches, tour, mapGeometry } from "./pulse";
import s from "./Map.module.css";
type Props = {
  selected: string;
  select: (name: string) => void;
  initial?: Camera;
  save?: (camera: Camera) => void;
  guided?: boolean;
};
export function ScreenMap({
  selected,
  select,
  initial = origin,
  save = () => {},
  guided = false,
}: Props) {
  const shell = useRef<HTMLDivElement>(null);
  const [full, toggle] = useState(false);
  const { viewport, size, view, reset, scale, dragging, events } = useCamera(
    initial,
    save,
  );
  const [moving, animate] = useState(false);

  const loc = useLocation();
  const navigate = useNavigate();
  const target = guided
    ? screens.find((n) => n.name === selected)?.id
    : branches.find((b) => b.name === selected)?.id;
  const active = target;
  const path = route(active ?? -1);
  const { width: w, height: h, nodeWidth } = mapGeometry;
  const compactMap = size.width > 0 && size.width < 510,
    fit =
      compactMap && !guided
        ? Math.min(0.74, size.width / 450)
        : Math.min(size.width / w, size.height / h);
  const scaleFactor = (fit * view.zoom) / 100;
  const leftAlignedOffset =
    compactMap && !guided ? (w * fit - size.width) / 2 + 16 : 0;
  const tx =
    size.width * (0.5 + view.x) -
    (w * scaleFactor) / 2 +
    (leftAlignedOffset * view.zoom) / 100;
  const topAlignedOffset =
    compactMap && !guided && h * fit > size.height - 16
      ? (h * fit - size.height) / 2 + 8
      : 0;
  const ty =
    size.height * (0.5 + view.y) -
    (h * scaleFactor) / 2 +
    (topAlignedOffset * view.zoom) / 100;
  const value = Math.round(view.zoom);
  function focus() {
    animate(true);
    if (target === undefined || !size.width || !size.height) return reset();
    const node = screens[target];
    const compact = size.width < 510;
    const k = compact
      ? Math.min(fit * 3, size.width / 470, size.height / 148, 0.74)
      : Math.max(fit, Math.min(fit * 3, size.width / w, 0.9));
    if (k <= fit + 0.001) return reset();
    const halfWidth = size.width / (2 * k);
    const cx = Math.min(Math.max(node.x, halfWidth), w - halfWidth);
    const cy = Math.min(
      Math.max(node.y, size.height / (2 * k)),
      h - size.height / (2 * k),
    );
    reset({
      zoom: (100 * k) / fit,
      x: ((w / 2 - cx) * k) / size.width,
      y: Math.max(0, h * k - size.height)
        ? ((h / 2 - cy) * k) / size.height
        : 0,
    });
  }
  const focusRef = useRef(focus);
  useLayoutEffect(() => {
    focusRef.current = focus;
  });
  useLayoutEffect(() => {
    if (guided && size.width) focusRef.current();
  }, [guided, target, size.width, size.height]);
  useEffect(() => {
    const change = () => toggle(document.fullscreenElement === shell.current);
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, []);

  function closeFullscreen() {
    if (document.fullscreenElement)
      void document.exitFullscreen().catch(() => {});
  }
  function toggleFullscreen() {
    if (document.fullscreenElement === shell.current) closeFullscreen();
    else if (shell.current?.requestFullscreen)
      void shell.current.requestFullscreen().catch(() => {});
  }
  // Keep the keyboard-focused card visible without changing selection.
  function revealFocusedCard(event: FocusEvent<HTMLDivElement>) {
    const card = event.target;
    if (
      !(card instanceof HTMLButtonElement) ||
      !card.dataset.mapNode ||
      !card.matches(":focus-visible")
    )
      return;
    const bounds = viewport.current?.getBoundingClientRect();
    if (!bounds?.width || !bounds.height) return;
    const rect = card.getBoundingClientRect();
    const inset = 8;
    function offset(start: number, end: number, min: number, max: number) {
      if (end - start > max - min - 2 * inset)
        return (min + max - start - end) / 2;
      if (start < min + inset) return min + inset - start;
      if (end > max - inset) return max - inset - end;
      return 0;
    }
    const dx = offset(rect.left, rect.right, bounds.left, bounds.right);
    const dy = offset(rect.top, rect.bottom, bounds.top, bounds.bottom);
    if (dx || dy) {
      animate(false);
      reset({
        ...view,
        x: view.x + dx / bounds.width,
        y: view.y + dy / bounds.height,
      });
    }
  }

  function activate(id: number) {
    const node = screens[id];
    if (!node.articles.length) return;
    if (guided) {
      const step = tour.find((t) => t.targets.at(-1) === id);
      if (step) {
        if (id === target) focus();
        else select(node.name);
      } else {
        navigate("/guides/" + node.articles[0].id, {
          state: {
            from: loc.pathname + loc.search,
            returnTo: loc.state?.returnTo,
          },
        });
      }
    } else if (node.category) {
      select(node.category);
      if (full) closeFullscreen();
    }
  }
  return (
    <div ref={shell} className={s.map}>
      <div className={s.bar}>
        <strong>Карта Пульса</strong>
        <button
          aria-label="Показать всю карту"
          title="Показать всю карту"
          onClick={() => {
            animate(true);
            reset();
          }}
        >
          <Scan />
        </button>
        {document.fullscreenEnabled && (
          <button
            aria-label={
              full ? "Выйти из полноэкранного режима" : "Полный экран"
            }
            onClick={toggleFullscreen}
          >
            {full ? <Minimize2 /> : <Maximize2 />}
          </button>
        )}
      </div>
      <div
        role="region"
        aria-label="Интерактивная карта"
        tabIndex={0}
        ref={viewport}
        className={s.viewport}
        data-drag={dragging}
        onPointerDownCapture={() => animate(false)}
        onWheelCapture={() => animate(false)}
        onFocusCapture={revealFocusedCard}
        {...events}
      >
        <div
          className={s.world}
          data-motion={moving && !dragging}
          style={{
            width: w,
            height: h,
            transform:
              "translate(" + tx + "px," + ty + "px) scale(" + scaleFactor + ")",
          }}
        >
          <svg
            aria-hidden="true"
            width={w}
            height={h}
            viewBox={"0 0 " + w + " " + h}
          >
            {screens
              .filter((n) => n.parent >= 0)
              .map((n) => {
                const a = screens[n.parent],
                  x = a.x + nodeWidth / 2,
                  end = n.x - nodeWidth / 2,
                  on = path.includes(n.id);
                return (
                  <path
                    key={n.id}
                    d={`M${x} ${a.y} C${x + 22} ${a.y} ${end - 22} ${n.y} ${end} ${n.y}`}
                    fill="none"
                    stroke={on ? "#125cd9" : "#b9c9de"}
                    strokeWidth={on ? 3 : 1.5}
                  />
                );
              })}
          </svg>
          {screens.map(
            ({ id, name, x, y, icon: Icon, palette, articles, subtitle }) => {
              const count = articles.length;
              const clickable = count > 0;
              const countLabel =
                count +
                " " +
                (count === 1 ? "справка" : count < 5 ? "справки" : "справок");
              const contents = (
                <>
                  <span className={s.nodeIcon}>
                    <Icon aria-hidden="true" />
                  </span>
                  <span className={s.nodeBody}>
                    <span className={s.nodeTitle}>{name}</span>
                    <span className={s.nodeSubtitle}>{subtitle}</span>
                  </span>
                  {clickable && (
                    <span
                      className={s.nodeBadge}
                      id={"map-caption-" + id}
                      aria-label={countLabel}
                    >
                      {countLabel}
                    </span>
                  )}
                </>
              );
              const common = {
                className: s.node,
                style: { left: x, top: y },
                "data-map-node": String(id),
                "data-name": name,
                "data-palette": palette,
                "data-clickable": clickable,
                "data-path": path.includes(id),
                "data-active": id === active,
              };
              return clickable ? (
                <button
                  {...common}
                  key={id}
                  type="button"
                  aria-label={name}
                  aria-describedby={"map-caption-" + id}
                  aria-pressed={id === active}
                  onClick={() => activate(id)}
                >
                  {contents}
                </button>
              ) : (
                <div {...common} key={id}>
                  {contents}
                </div>
              );
            },
          )}
        </div>
      </div>
      <div className={s.controls}>
        {guided ? (
          <button onClick={focus}>К шагу</button>
        ) : (
          <Link
            to="/tour"
            state={{ returnTo: loc.pathname + loc.search }}
            onClick={() => {
              if (full) closeFullscreen();
            }}
          >
            <Play />
            Начать экскурсию
          </Link>
        )}
        <button
          aria-label="Уменьшить"
          disabled={value <= 50}
          onClick={() => scale(-10)}
        >
          <Minus />
        </button>
        <button title="Сбросить масштаб" onClick={() => reset()}>
          {compactMap ? Math.round(scaleFactor * 100) : value}%
        </button>
        <button
          aria-label="Увеличить"
          disabled={value >= 300}
          onClick={() => scale(10)}
        >
          <Plus />
        </button>
      </div>
    </div>
  );
}
