import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { PointerEvent as Pointer, MouseEvent, KeyboardEvent } from "react";

type Point = { x: number; y: number };
export type Camera = Point & { zoom: number };
export const origin: Camera = { x: 0, y: 0, zoom: 100 };
const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));
// Validate camera values at the URL boundary as well as after each gesture.
function normalizeCamera(value: Camera, restoring = false): Camera {
  const finite = (n: number, fallback: number) =>
    Number.isFinite(n) ? n : fallback;
  const zoom = clamp(finite(value.zoom, origin.zoom), 50, 300);
  const limit = zoom / 200 + 0.35;
  const coordinate = (n: number) =>
    restoring && Math.abs(n) > limit + 0.001
      ? 0
      : clamp(finite(n, 0), -limit, limit);
  return { zoom, x: coordinate(value.x), y: coordinate(value.y) };
}
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
function gesture(points: Point[]) {
  const [a, b] = points;
  return b
    ? {
        center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        span: Math.max(distance(a, b), 1),
      }
    : { center: a, span: 1 };
}
// Смещение задаётся в долях окна, чтобы сохранять вид при смене размера.
export function useCamera(initial: Camera, save: (view: Camera) => void) {
  const viewport = useRef<HTMLDivElement>(null);
  const [view, setView] = useState(() => normalizeCamera(initial, true));
  const current = useRef(view);
  const [size, resize] = useState({ width: 0, height: 0 });
  const touches = useRef(new Map<number, Point>());
  const moved = useRef(false);
  const start = useRef<Point>({ x: 0, y: 0 });
  const [dragging, drag] = useState(false);
  const saveRef = useRef(save);
  useLayoutEffect(() => {
    saveRef.current = save;
  });
  useLayoutEffect(() => {
    const el = viewport.current!;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width && height) resize({ width, height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const apply = useCallback((v: Camera) => {
    current.current = normalizeCamera(v);
    setView(current.current);
  }, []);
  const pending = useRef<number | undefined>(undefined);
  function commit() {
    clearTimeout(pending.current);
    saveRef.current(current.current);
  }
  function reset(next: Camera = origin) {
    apply(next);
    commit();
  }
  const shift = useCallback(
    (a: Point, b: Point, zoom: number) => {
      const rect = viewport.current!.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const old = current.current;
      const k = clamp(zoom, 50, 300) / old.zoom;
      // Точка под курсором или серединой жеста остаётся под ней после изменения масштаба.
      const x = (a.x - rect.left) / rect.width - 0.5,
        y = (a.y - rect.top) / rect.height - 0.5;
      apply({
        x: x - (x - old.x) * k + (b.x - a.x) / rect.width,
        y: y - (y - old.y) * k + (b.y - a.y) / rect.height,
        zoom,
      });
    },
    [apply],
  );
  function scale(delta: number) {
    const old = current.current,
      zoom = clamp(Math.round(old.zoom) + delta, 50, 300);
    reset({ zoom, x: (old.x * zoom) / old.zoom, y: (old.y * zoom) / old.zoom });
  }
  useEffect(() => {
    const el = viewport.current!;
    function wheel(e: WheelEvent) {
      e.preventDefault();
      const unit =
        e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1;
      const point = { x: e.clientX, y: e.clientY };
      shift(
        point,
        point,
        current.current.zoom *
          Math.exp(
            -clamp(e.deltaY * unit, -200, 200) * (e.ctrlKey ? 0.009 : 0.0016),
          ),
      );
      clearTimeout(pending.current);
      pending.current = window.setTimeout(commit, 100);
    }
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      clearTimeout(pending.current);
      el.removeEventListener("wheel", wheel);
    };
  }, [shift]);
  function down(e: Pointer<HTMLDivElement>) {
    if (e.button !== 0 || touches.current.size >= 2) return;
    const target = (e.target as Element).closest("button") || e.currentTarget;
    target.setPointerCapture(e.pointerId);
    const point = { x: e.clientX, y: e.clientY };
    if (!touches.current.size) {
      moved.current = false;
      start.current = point;
    } else moved.current = true;
    touches.current.set(e.pointerId, point);
  }
  function move(e: Pointer<HTMLDivElement>) {
    const active = touches.current;
    if (!active.has(e.pointerId)) return;
    const point = { x: e.clientX, y: e.clientY };
    if (!moved.current && distance(start.current, point) < 5) return;
    moved.current = true;
    drag(true);
    const before = gesture([...active.values()]);
    active.set(e.pointerId, point);
    const after = gesture([...active.values()]);
    shift(
      before.center,
      after.center,
      (current.current.zoom * after.span) / before.span,
    );
  }
  function end(e: Pointer<HTMLDivElement>) {
    if (!touches.current.delete(e.pointerId)) return;
    if (!touches.current.size) {
      drag(false);
      if (moved.current) commit();
    }
  }
  function click(e: MouseEvent) {
    if (moved.current && e.detail !== 0) {
      e.preventDefault();
      e.stopPropagation();
    }
  }
  function key(e: KeyboardEvent) {
    const v = current.current;
    switch (e.key) {
      case "+":
      case "=":
        scale(10);
        break;
      case "-":
        scale(-10);
        break;
      case "0":
        reset();
        break;
      case "ArrowLeft":
        reset({ ...v, x: v.x + 0.09 });
        break;
      case "ArrowRight":
        reset({ ...v, x: v.x - 0.09 });
        break;
      case "ArrowUp":
        reset({ ...v, y: v.y + 0.09 });
        break;
      case "ArrowDown":
        reset({ ...v, y: v.y - 0.09 });
        break;
      default:
        return;
    }
    e.preventDefault();
  }
  return {
    viewport,
    size,
    view,
    reset,
    scale,
    dragging,
    events: {
      onPointerDown: down,
      onPointerMove: move,
      onPointerUp: end,
      onPointerCancel: end,
      onLostPointerCapture: end,
      onClickCapture: click,
      onKeyDown: key,
    },
  };
}
