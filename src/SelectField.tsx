import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { Check, ChevronDown } from "lucide-react";

type SelectProps = {
  label: string;
  placeholder: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  describedBy?: string;
};

export function SelectField({
  label,
  placeholder,
  options,
  value,
  onChange,
  invalid,
  describedBy,
}: SelectProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", time: 0 });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [above, setAbove] = useState(false);
  const [maxHeight, setMaxHeight] = useState(264);
  const selected = options.indexOf(value);

  function show(index = selected >= 0 ? selected : 0) {
    setActive(index);
    setOpen(true);
  }

  function choose(index: number) {
    if (index >= 0 && index < options.length) onChange(options[index]);
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target))
        setOpen(false);
    }
    document.addEventListener("pointerdown", outside, true);
    return () => document.removeEventListener("pointerdown", outside, true);
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return;
    const element = trigger.current!;
    const modal = element.closest("dialog");
    function positionMenu() {
      const field = element.getBoundingClientRect();
      const bounds = modal?.getBoundingClientRect();
      const top = Math.max(0, bounds?.top ?? 0);
      const bottom = Math.min(
        window.innerHeight,
        bounds?.bottom ?? window.innerHeight,
      );
      const below = bottom - field.bottom - 12;
      const before = field.top - top - 12;
      const ideal = Math.min(264, options.length * 44 + 12);
      const placeAbove = below < ideal && before > below;
      setAbove(placeAbove);
      setMaxHeight(Math.max(80, Math.min(264, placeAbove ? before : below)));
    }
    positionMenu();
    window.addEventListener("resize", positionMenu);
    modal?.addEventListener("scroll", positionMenu);
    return () => {
      window.removeEventListener("resize", positionMenu);
      modal?.removeEventListener("scroll", positionMenu);
    };
  }, [open, options.length]);

  useLayoutEffect(() => {
    if (!open || active < 0 || !list.current) return;
    const menu = list.current;
    const option = menu.children[active] as HTMLElement | undefined;
    if (!option) return;
    const top = option.offsetTop;
    const bottom = top + option.offsetHeight;
    if (top < menu.scrollTop) menu.scrollTop = top;
    else if (bottom > menu.scrollTop + menu.clientHeight)
      menu.scrollTop = bottom - menu.clientHeight;
  }, [open, active]);

  function handleKey(event: KeyboardEvent<HTMLButtonElement>) {
    const key = event.key;
    if (key === "Tab") {
      setOpen(false);
      return;
    }
    if (key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      return;
    }
    if (key === "Enter" || key === " ") {
      event.preventDefault();
      if (open) choose(active);
      else show();
      return;
    }
    if (key === "ArrowDown" || key === "ArrowUp") {
      event.preventDefault();
      const delta = key === "ArrowDown" ? 1 : -1;
      if (!open)
        show(selected >= 0 ? selected : delta === 1 ? 0 : options.length - 1);
      else
        setActive((i) => Math.max(0, Math.min(options.length - 1, i + delta)));
      return;
    }
    if (key === "Home" || key === "End") {
      event.preventDefault();
      const target = key === "Home" ? 0 : options.length - 1;
      if (open) setActive(target);
      else show(target);
      return;
    }
    if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const now = Date.now();
      const text =
        (now - typed.current.time < 600 ? typed.current.text : "") +
        key.toLocaleLowerCase();
      typed.current = { text, time: now };
      let index = options.findIndex((option) =>
        option.toLocaleLowerCase().startsWith(text),
      );
      if (index < 0)
        index = options.findIndex((option) =>
          option.toLocaleLowerCase().startsWith(key.toLocaleLowerCase()),
        );
      if (index >= 0) {
        event.preventDefault();
        if (open) setActive(index);
        else show(index);
      }
    }
  }

  return (
    <div
      className="select-field"
      ref={root}
      onBlur={(event) => {
        if (
          event.relatedTarget &&
          !event.currentTarget.contains(event.relatedTarget)
        )
          setOpen(false);
      }}
    >
      <span className="select-label" id={id + "-label"}>
        {label}
      </span>
      <button
        ref={trigger}
        type="button"
        className="select-trigger"
        role="combobox"
        aria-labelledby={id + "-label"}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={id + "-list"}
        aria-activedescendant={
          open && active >= 0 ? id + "-option-" + active : undefined
        }
        aria-required="true"
        aria-invalid={Boolean(invalid)}
        aria-describedby={invalid ? describedBy : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={handleKey}
      >
        <span className={value ? "" : "select-placeholder"}>
          {value || placeholder}
        </span>
        <ChevronDown aria-hidden="true" />
      </button>
      {open && (
        <ul
          ref={list}
          id={id + "-list"}
          role="listbox"
          aria-labelledby={id + "-label"}
          className="select-menu"
          data-above={above}
          style={{ maxHeight }}
        >
          {options.map((option, i) => (
            <li
              key={option}
              id={id + "-option-" + i}
              role="option"
              aria-selected={value === option}
              data-active={active === i}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(i)}
              onPointerMove={(event) => {
                if (event.pointerType === "mouse") setActive(i);
              }}
            >
              <span>{option}</span>
              {value === option && <Check aria-hidden="true" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
