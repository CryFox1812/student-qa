import { useState, useRef, useLayoutEffect, type FormEvent } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
  Navigate,
} from "react-router-dom";
import { topics, sections } from "../domain";
import { Ask, Header } from "../ui";
import {
  X,
  Check,
  CircleHelp,
  GraduationCap,
  Plus,
  Trash2,
} from "lucide-react";
import { useStored } from "../state";
import { SelectField } from "../SelectField";
type Question = {
  id: string;
  section: string;
  topic: string;
  title: string;
  description: string;
};
const valid = (v: unknown) =>
  Array.isArray(v) &&
  v.every(
    (item) =>
      item &&
      ["id", "section", "topic", "title", "description"].every(
        (k) => typeof item[k] === "string",
      ),
  );
export function Questions() {
  const { id } = useParams(),
    navigate = useNavigate(),
    loc = useLocation();
  const [questions, save] = useStored<Question[]>("questions", [], valid);
  const [deleting, select] = useState("");
  const [error, warn] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  if (id) {
    const item = questions.find((q) => q.id === id);
    if (id !== "new" && !item) return <Navigate to="/questions" replace />;
    return (
      <Editor
        item={item}
        close={() =>
          loc.state?.background
            ? navigate(-1)
            : navigate("/questions", { replace: true })
        }
        submit={(q) => {
          const next = item
            ? questions.map((old) => (old.id === item.id ? q : old))
            : [q, ...questions];
          if (!save(next)) return false;
          navigate("/questions", {
            replace: true,
            state: {
              message: item ? "Изменения сохранены" : "Вопрос сохранён",
              open: q.id,
            },
          });
          return true;
        }}
      />
    );
  }
  return (
    <div className="questions-page">
      <Header title="Мои вопросы">
        <span />
      </Header>
      {questions.length > 0 && <Ask />}
      {error ? (
        <p role="alert">{error}</p>
      ) : (
        loc.state?.message &&
        questions.some((q) => q.id === loc.state.open) && (
          <aside role="status" className="notice notice-success">
            <strong>{loc.state.message}</strong>
            <p>Вопрос можно изменить или удалить.</p>
          </aside>
        )
      )}
      {!questions.length && (
        <div className="empty">
          <h2>Вопросов пока нет</h2>
          <p>Здесь появятся ваши обращения.</p>
          <Link
            className="btn primary"
            to="/questions/new"
            state={{ background: loc }}
          >
            <Plus /> Задать вопрос
          </Link>
        </div>
      )}
      {questions.map((q) => (
        <details className="question-card" key={q.id} open>
          <summary>
            <small>
              {q.section} · {q.topic}
            </small>
            {q.title}
          </summary>
          <p>{q.description}</p>
          <div className="actions">
            <Link
              className="btn"
              to={"/questions/" + q.id}
              state={{ background: loc }}
            >
              Изменить
            </Link>
            <button
              className="danger"
              onClick={() => {
                select(q.id);
                dialog.current?.showModal();
              }}
            >
              Удалить
            </button>
          </div>
        </details>
      ))}
      <dialog
        ref={dialog}
        className="delete-dialog"
        role="alertdialog"
        aria-labelledby="delete-title"
        aria-describedby="delete-message"
      >
        <div className="delete-heading">
          <span className="delete-icon">
            <Trash2 aria-hidden="true" />
          </span>
          <h2 id="delete-title">Удалить вопрос?</h2>
        </div>
        <p className="delete-question">
          {questions.find((q) => q.id === deleting)?.title}
        </p>
        <p id="delete-message">Отменить действие нельзя.</p>
        <form method="dialog" className="delete-actions">
          <button value="cancel" autoFocus>
            Отмена
          </button>
          <button
            className="delete-confirm"
            value="delete"
            onClick={() =>
              warn(
                save(questions.filter((q) => q.id !== deleting))
                  ? ""
                  : "Не удалось удалить вопрос",
              )
            }
          >
            Удалить
          </button>
        </form>
      </dialog>
    </div>
  );
}
function Editor({
  item,
  close,
  submit,
}: {
  item?: Question;
  close: () => void;
  submit: (value: Question) => boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const modal = dialog.current;
    if (!modal) return;
    const body = document.body;
    const overflow = body.style.overflow;
    const paddingRight = body.style.paddingRight;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    if (scrollbar > 0) body.style.paddingRight = scrollbar + "px";
    body.style.overflow = "hidden";
    modal.showModal();
    return () => {
      modal.close();
      body.style.overflow = overflow;
      body.style.paddingRight = paddingRight;
    };
  }, []);
  const [p] = useSearchParams();
  const initial = p.get("topic") || "";
  const [section, choose] = useState(
    item?.section || (sections.includes(initial) ? "Пульс" : "Учёба"),
  );
  const options = section === "Пульс" ? sections : topics;
  const [topic, setTopic] = useState(
    item?.topic || (options.includes(initial) ? initial : ""),
  );
  const [title, setTitle] = useState(
    item?.title || p.get("q")?.slice(0, 160) || "",
  );
  const [description, describe] = useState(item?.description || "");
  const [tried, validate] = useState(false),
    [error, warn] = useState("");
  const invalid = title.trim().length < 10 || title.trim().length > 160;
  function send(e: FormEvent) {
    e.preventDefault();
    validate(true);
    if (invalid || !topic) return;
    if (
      !submit({
        id: item?.id || crypto.randomUUID(),
        section,
        topic,
        title: title.trim(),
        description: description.trim(),
      })
    )
      warn(
        "Не удалось сохранить. Проверьте доступ к хранилищу браузера и повторите попытку.",
      );
  }
  return (
    <dialog
      ref={dialog}
      className="question-editor"
      aria-labelledby="question-editor-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <div className="editor-panel">
        <div className="editor-title">
          <h2 id="question-editor-title">
            {item ? "Изменить вопрос" : "Задать вопрос"}
          </h2>
          <button
            type="button"
            className="editor-close"
            onClick={close}
            aria-label="Закрыть"
          >
            <X />
          </button>
        </div>
        <form className="editor" onSubmit={send} noValidate>
          <fieldset>
            <legend>Раздел</legend>
            <div className="editor-tabs">
              {["Учёба", "Пульс"].map((s) => (
                <button
                  type="button"
                  key={s}
                  aria-pressed={section === s}
                  data-section-kind={s === "Учёба" ? "study" : "pulse"}
                  onClick={() => {
                    if (section !== s) {
                      choose(s);
                      setTopic("");
                    }
                  }}
                >
                  {s}
                  {section === s ? (
                    <Check />
                  ) : s === "Учёба" ? (
                    <GraduationCap />
                  ) : (
                    <CircleHelp />
                  )}
                </button>
              ))}
            </div>
          </fieldset>
          <SelectField
            key={section}
            label="Категория"
            placeholder="Выберите категорию"
            options={options}
            value={topic}
            onChange={setTopic}
            invalid={tried && !topic}
            describedBy="category-error"
          />
          {tried && !topic && (
            <small id="category-error" role="alert">
              Укажите категорию
            </small>
          )}
          <label>
            Ваш вопрос
            <textarea
              rows={2}
              maxLength={160}
              required
              value={title}
              aria-invalid={tried && invalid}
              aria-describedby="question-title-help"
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <small
            id="question-title-help"
            role={tried && invalid ? "alert" : undefined}
          >
            От 10 до 160 символов · {title.trim().length} из 160
          </small>
          <label>
            Подробности <span className="optional-label">Необязательно</span>
            <textarea
              rows={2}
              maxLength={1500}
              value={description}
              onChange={(e) => describe(e.target.value)}
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <footer>
            <button type="button" onClick={close}>
              Отмена
            </button>
            <button className="primary">
              {item ? "Сохранить" : "Отправить вопрос"}
            </button>
          </footer>
        </form>
      </div>
    </dialog>
  );
}
