import { PrivacyConsent } from "../components/PrivacyConsent";
import "./consultation.css";
import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { SurveyFrame } from "../components/SurveyFrame";
import { SectionHeader } from "../components/SectionHeader";
import { useTelegramBack } from "../../../utils/useTelegramBack";
import options from "../utils/consultation.json";

const title = "Мини-приложение для записи на консультацию";
const steps = [
  "О вашем проекте",
  "Услуги и расписание",
  "Настройки и оформление",
];
const descriptions = [
  "Укажите, как с вами связаться и кто будет проводить консультации",
  "Добавьте услуги, укажите, где и когда проходят встречи и как их оплатить",
  "Выберите, что спросить у клиентов и как подтверждать их запись",
];
const button = "px-3 py-2 rounded-lg text-sm";
type Row = Record<string, string>;
type FileData = { name: string; data: string };
type Answers = {
  telegram?: string;
  email: string;
  name: string;
  about: string;
  team: string;
  people: Row[];
  services: Row[];
  formats: string[];
  place: string;
  schedule: string;
  payment: string;
  terms: string;
  fields: string[];
  other: string;
  confirmation: string;
  extras: string[];
  more: string;
  design: string;
  files: FileData[];
};
function blank() {
  const answers: Answers = {
    email: "",
    name: "",
    about: "",
    team: options.team[0],
    people: [{}],
    services: [{}],
    formats: [],
    place: "",
    schedule: "",
    payment: "",
    terms: "",
    fields: [],
    other: "",
    confirmation: options.confirmation[0],
    extras: [],
    more: "",
    design: "",
    files: [],
  };
  return {
    id: crypto.randomUUID(),
    version: 2,
    startedAt: Date.now(),
    timings: [0, 0, 0],
    step: 0,
    answers,
  };
}
type Draft = ReturnType<typeof blank>;
function restore(key: string): Draft {
  try {
    const item = localStorage.getItem(key);
    if (item) {
      const draft: Draft = JSON.parse(item);
      if (!draft.version) {
        // Old defaults cannot be distinguished from an explicit identical selection.
        if (
          JSON.stringify(draft.answers.fields) ===
          JSON.stringify(["Имя", "Telegram"])
        )
          draft.answers.fields = [];
        draft.version = 2;
      }
      return draft;
    }
  } catch {
    return blank();
  }
  return blank();
}
function Card({
  label,
  children,
  optional = false,
}: {
  label: string;
  children: ReactNode;
  optional?: boolean;
}) {
  return (
    <section className="custdev-question-card brief-question p-3 border rounded-2xl">
      <h3 className="mb-3">
        {label}
        {!optional && <span className="ml-1 text-red-500">*</span>}
      </h3>
      {children}
    </section>
  );
}
async function encode(f: File) {
  const bytes = new Uint8Array(await f.arrayBuffer());
  let str = "";
  for (let i = 0; i < bytes.length; i += 8192)
    str += String.fromCharCode(...bytes.subarray(i, i + 8192));
  if (
    !["%PDF-", "\xff\xd8\xff", "\x89PNG\r\n\x1a\n"].some((signature) =>
      str.startsWith(signature),
    )
  )
    throw Error("Поддерживаются JPG, PNG и PDF");
  return { name: f.name, data: btoa(str) };
}

export default function Consultation() {
  const tg = window.Telegram?.WebApp;
  const initData =
    tg?.initData ||
    new URLSearchParams(location.hash.slice(1)).get("tgWebAppData") ||
    "";
  const key =
    "custdev:consultation:v1:" +
    (tg?.initDataUnsafe?.user?.id ?? (initData ? "telegram" : "browser"));
  function newDraft() {
    const draft = blank();
    const username = tg?.initDataUnsafe?.user?.username;
    draft.answers.telegram = username ? "@" + username : "";
    return draft;
  }
  const [draft, setDraft] = useState(() => {
    const saved = restore(key);
    if (saved.answers.telegram === undefined)
      saved.answers.telegram = newDraft().answers.telegram;
    return saved;
  });
  const { step, answers: a } = draft;
  const solo = a.team === options.team[0];
  const visiblePeople = solo ? a.people.slice(0, 1) : a.people;
  const [consent, setConsent] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const entered = useRef(Date.now());

  const theme = tg?.colorScheme || "light";
  useEffect(() => {
    document.title = title;
    if (sent) return;
    try {
      localStorage.setItem(key, JSON.stringify(draft));
      setSaveError("");
    } catch {
      setSaveError(
        "Не удалось сохранить черновик. Не закрывайте анкету до отправки",
      );
    }
  }, [key, draft, sent]);
  const update = (patch: Partial<Answers>) => {
    setError("");
    setDraft((d) => ({ ...d, answers: { ...d.answers, ...patch } }));
  };
  function times() {
    return draft.timings.map(
      (n, i) => n + (i === step ? Date.now() - entered.current : 0),
    );
  }
  function go(next: number) {
    setDraft({ ...draft, step: next, timings: times() });
    entered.current = Date.now();
    setError("");
    window.scrollTo(0, 0);
  }
  useTelegramBack(step > 0 && !sent ? () => go(step - 1) : undefined, busy);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || (step === 2 && !consent)) return;
    for (const el of e.currentTarget.querySelectorAll<
      HTMLInputElement | HTMLTextAreaElement
    >("[required]")) {
      if (!el.value.trim()) {
        el.setCustomValidity("Заполните поле");
        el.reportValidity();
        return;
      }
    }
    if (
      step === 1 &&
      a.payment === options.payment[0] &&
      a.services.some((s) => Number(s.price) !== 0)
    ) {
      setError("Для бесплатных услуг укажите цену 0 ₽");
      return;
    }
    if (step < 2) {
      go(step + 1);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const now = Date.now();
      const res = await fetch("/api/forms/consultation/responses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(initData ? { "X-Telegram-Init-Data": initData } : {}),
        },
        body: JSON.stringify({
          id: draft.id,
          consent,
          answers: {
            ...a,
            telegram: (a.telegram ?? "")
              .trim()
              .replace(/^(?:https?:\/\/)?t\.me\//i, "")
              .replace(/\/$/, ""),
            people: visiblePeople,
            services: a.services.map((service) => {
              return visiblePeople.length === 1
                ? { ...service, who: "" }
                : service;
            }),
          },
          meta: {
            surveyTitle: title,
            startedAt: draft.startedAt,
            finishedAt: now,
            durationMs: now - draft.startedAt,
            timings: times(),
            theme,
          },
        }),
      });
      if (!res.ok)
        throw Error(
          res.status === 401
            ? "Откройте анкету заново в Telegram"
            : res.status === 429
              ? "Слишком много отправок. Попробуйте позже"
              : res.status === 400
                ? "Проверьте заполненные поля"
                : "Не удалось отправить. Повторите попытку",
        );
      if ((await res.json()).id !== draft.id)
        throw Error("Не удалось подтвердить отправку");
      setSent(true);
      window.scrollTo(0, 0);
      try {
        localStorage.removeItem(key);
      } catch {
        return;
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Проверьте подключение и повторите попытку",
      );
    } finally {
      setBusy(false);
    }
  }
  function field(
    k: string,
    label: string,
    hint = "",
    type = "text",
    required = true,
    group?: "services" | "people",
    i = 0,
  ) {
    const value = group ? a[group][i][k] : (a[k as keyof Answers] as string);
    const props = {
      value: value ?? "",
      required,
      placeholder: hint,
      "aria-label":
        label ||
        (
          {
            telegram: "Ваш Telegram",
            email: "Электронная почта",
            name: "Название мини-приложения",
            about: "О себе или компании",
            schedule: "Расписание",
          } as Row
        )[k],
      maxLength: k === "telegram" ? 64 : type === "email" ? 254 : 3000,
      "data-key": k,
      className: "block w-full min-w-0 p-2 mt-1 border rounded-lg text-base",
      onChange: (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) => {
        e.target.setCustomValidity("");
        const v =
          type === "number" && e.target.value
            ? String(Number(e.target.value))
            : e.target.value;
        if (group)
          update({
            [group]: a[group].map((r, j) => (i === j ? { ...r, [k]: v } : r)),
          });
        else update({ [k]: v });
      },
    };
    return (
      <label className="brief-field">
        {label && (
          <span>
            {label}
            {required && !["about", "schedule"].includes(k) && (
              <span className="ml-1 text-red-500">*</span>
            )}
            {!required && <small> по желанию</small>}
          </span>
        )}
        {type === "area" ? (
          <textarea {...props} rows={3} />
        ) : (
          <input
            {...props}
            autoComplete={
              k === "email"
                ? "email"
                : k === "name" && group === "people" && solo
                  ? "name"
                  : "off"
            }
            autoCapitalize={k === "telegram" ? "none" : undefined}
            spellCheck={k === "telegram" ? false : undefined}
            type={type}
            pattern={
              k === "telegram"
                ? "\\s*(?:@|(?:https?://)?t\\.me/)?[a-zA-Z][a-zA-Z0-9_]{0,31}/?\\s*"
                : type === "email"
                  ? ".+@.+[.].+"
                  : undefined
            }
            min={k === "minutes" ? 1 : 0}
            max={k === "minutes" ? 9999 : 999999999}
            inputMode={type === "number" ? "numeric" : undefined}
          />
        )}
      </label>
    );
  }
  function choices(k: keyof typeof options) {
    const current = a[k],
      multi = Array.isArray(current);
    return (
      <div className="brief-options">
        {options[k].map((v, i) => {
          const checked = multi ? current.includes(v) : current === v;
          return (
            <label
              className={checked ? "brief-choice selected" : "brief-choice"}
              key={v}
            >
              <input
                className="shrink-0 w-5 h-5"
                name={k}
                type={multi ? "checkbox" : "radio"}
                checked={checked}
                value={v}
                required={
                  !multi || (!current.length && i === 0 && k !== "extras")
                }
                onChange={() => {
                  const patch: Partial<Answers> = {
                    [k]: multi
                      ? checked
                        ? current.filter((x) => x !== v)
                        : [...current, v]
                      : v,
                  };
                  if (
                    k === "team" &&
                    v === options.team[1] &&
                    a.people.length === 1
                  )
                    patch.people = [...a.people, {}];
                  if (checked && v === "Другое") {
                    if (k === "fields") patch.other = "";
                    if (k === "extras") patch.more = "";
                  }
                  update(patch);
                }}
              />
              <span>{v}</span>
            </label>
          );
        })}
      </div>
    );
  }
  function list(group: "people" | "services") {
    const people = group === "people",
      rows = people ? visiblePeople : a.services,
      min = people && a.team === options.team[1] ? 2 : 1;
    return (
      <>
        {rows.map((row, i) => {
          const f = (k: string, l: string, h = "", t = "text", r = true) =>
            field(k, l, h, t, r, group, i);
          return (
            <article className="brief-repeat" key={i}>
              <div className="flex items-center justify-between">
                <b>
                  {people && (solo || (a.team === options.team[1] && i === 0))
                    ? "Ваши данные"
                    : (people ? "Специалист " : "Услуга ") + (i + 1)}
                </b>
                {rows.length > min && (
                  <button
                    type="button"
                    className="brief-remove"
                    aria-label={`Удалить ${people ? "специалиста" : "услугу"} ${i + 1}`}
                    onClick={() =>
                      update({
                        [group]: rows.filter((_, j) => i !== j),
                        ...(people
                          ? {
                              services: a.services.map((s) => ({
                                ...s,
                                who: "",
                              })),
                            }
                          : {}),
                      })
                    }
                  >
                    <span aria-hidden="true">×</span>
                  </button>
                )}
              </div>
              {people ? (
                <>
                  {f("name", "Имя и фамилия", "Анна Смирнова")}
                  <details
                    open={Boolean(row.role || row.bio)}
                    className="brief-extra"
                  >
                    <summary>Специализация и опыт</summary>
                    {f(
                      "role",
                      "Специализация",
                      "Семейный психолог",
                      "text",
                      false,
                    )}
                    {f("bio", "О специалисте", "Опыт и подход", "area", false)}
                  </details>
                </>
              ) : (
                <>
                  {f("name", "Название услуги", "Первая встреча")}
                  {f(
                    "description",
                    "Описание",
                    "Знакомство и разбор запроса",
                    "area",
                    false,
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    {f("minutes", "Время, мин", "60", "number")}
                    {f("price", "Цена, ₽", "2500", "number")}
                  </div>
                  <p className="brief-note">
                    Для бесплатной услуги укажите 0 ₽
                  </p>
                  {visiblePeople.length > 1 && (
                    <>
                      {f(
                        "who",
                        "Кто проводит?",
                        "Укажите имена или выберите ниже",
                      )}
                      <div className="brief-suggestions">
                        {["Все", ...visiblePeople.map((p) => p.name)].map(
                          (name, index) => (
                            <button
                              key={index}
                              type="button"
                              onClick={() =>
                                update({
                                  services: a.services.map((service, j) =>
                                    j === i
                                      ? { ...service, who: name }
                                      : service,
                                  ),
                                })
                              }
                            >
                              {name}
                            </button>
                          ),
                        )}
                      </div>
                    </>
                  )}
                </>
              )}
            </article>
          );
        })}
        {rows.length < 30 && (!people || a.team !== options.team[0]) && (
          <button
            className="brief-add"
            type="button"
            onClick={() => update({ [group]: [...rows, {}] })}
          >
            {people ? "＋ Добавить специалиста" : "＋ Добавить услугу"}
          </button>
        )}
      </>
    );
  }
  return (
    <SurveyFrame
      title={title}
      subtitle="Расскажите о своих услугах и расписании. По вашим ответам мы настроим запись для клиентов"
      theme={theme}
      currentStep={sent ? 3 : step}
      totalSteps={3}
    >
      {sent ? (
        <div className="text-center py-6" role="status">
          <svg
            className="brief-celebration"
            viewBox="0 0 160 110"
            aria-hidden="true"
          >
            <g fill="none" strokeLinecap="round" strokeWidth="4">
              {Array.from({ length: 12 }, (_, i) => (
                <g key={i} transform={`rotate(${i * 30 + 15} 80 55)`}>
                  <path
                    className="brief-ray"
                    stroke={["#5c8fff", "#f4b443", "#34bca5", "#8099dc"][i % 4]}
                    d={i % 3 === 0 ? "M80 14v-2" : "M80 15v-7"}
                  />
                </g>
              ))}
            </g>
            <circle
              className="brief-seal"
              cx="80"
              cy="55"
              r="32"
              fill="#060f30"
              stroke="#e1eaff"
              strokeWidth="5"
            />
            <path
              className="brief-check"
              d="M66 55l10 10 19-21"
              fill="none"
              stroke="white"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength="1"
            />
          </svg>
          <h2 className="text-xl font-semibold">Спасибо! Анкета получена</h2>
          <p className="my-4">
            Если понадобятся уточнения, напишем вам на почту или в Telegram
          </p>
          <button
            className={button}
            onClick={() => {
              setSent(false);
              setConsent(false);
              setDraft(newDraft());
              entered.current = Date.now();
            }}
          >
            Заполнить ещё одну анкету
          </button>
        </div>
      ) : (
        <form className="consultation-form" onSubmit={submit}>
          <SectionHeader title={steps[step]} description={descriptions[step]} />
          <fieldset disabled={busy} className="min-w-0 space-y-4" key={step}>
            {step === 0 && (
              <>
                <Card label="Ваш Telegram" optional>
                  {field(
                    "telegram",
                    "",
                    "@username или t.me/username",
                    "text",
                    false,
                  )}
                </Card>
                <Card label="Электронная почта">
                  {field("email", "", "name@example.ru", "email")}
                </Card>
                <Card label="1. Как назвать мини-приложение?">
                  {field("name", "", "Психолог Анна Смирнова")}
                </Card>
                <Card label="2. Расскажите о себе или компании" optional>
                  {field(
                    "about",
                    "Текст для главной страницы",
                    "Кому вы помогаете? С какими вопросами к вам обращаются?",
                    "area",
                    false,
                  )}
                </Card>
                <Card label="3. Кто проводит консультации?">
                  {choices("team")}
                  {solo && a.people.length > 1 && (
                    <p className="brief-note">
                      В анкету войдут только ваши данные. Остальные специалисты
                      сохранены в черновике
                    </p>
                  )}
                  {list("people")}
                </Card>
              </>
            )}
            {step === 1 && (
              <>
                <Card label="4. Какие услуги вы предлагаете?">
                  {list("services")}
                </Card>
                <Card label="5. Как проходят консультации?">
                  <p className="brief-help">Можно выбрать несколько форматов</p>
                  {choices("formats")}
                  {field(
                    "place",
                    "Адрес, ссылка или другой формат",
                    "Например, адрес кабинета или ссылка на встречу",
                    "area",
                    a.formats.includes("Очно") ||
                      a.formats.includes("Другой формат"),
                  )}
                </Card>
                <Card label="6. Когда к вам можно записаться?">
                  {field(
                    "schedule",
                    "Укажите дни, часы, часовой пояс и перерывы. Если графики разные, опишите каждый отдельно",
                    "Пн–пт, 10:00–19:00 по Москве, между встречами 15 минут",
                    "area",
                  )}
                </Card>
                <Card label="7. Как проходит оплата?">
                  {choices("payment")}
                  {a.payment &&
                    (a.terms ||
                      ![
                        options.payment[0],
                        options.payment[1],
                        options.payment[3],
                        options.payment[6],
                      ].includes(a.payment)) &&
                    field(
                      "terms",
                      "Условия оплаты",
                      "Размер предоплаты или условия по услугам",
                      "area",
                      [options.payment[2], options.payment[5]].includes(
                        a.payment,
                      ),
                    )}
                </Card>
              </>
            )}
            {step === 2 && (
              <>
                <Card label="8. Что спросить при записи?">
                  <p className="brief-help">
                    Выберите, какие данные нужно указать при записи
                  </p>
                  {choices("fields")}
                  {a.fields.includes("Другое") &&
                    field("other", "Свои вопросы", "", "area")}
                </Card>
                <Card label="9. Как подтверждать запись?">
                  {choices("confirmation")}
                  <p className="text-sm my-3">Дополнительно</p>
                  {choices("extras")}
                  {a.extras.includes("Другое") &&
                    field("more", "Какие ещё функции нужны?", "", "area")}
                </Card>
                <Card label="10. Материалы и оформление" optional>
                  <p className="text-sm mb-3">
                    До трёх файлов JPG, PNG или PDF общим размером до 3&nbsp;МБ
                  </p>
                  {a.files.map((file, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="break-all">{file.name}</span>
                      <button
                        type="button"
                        className={button}
                        onClick={() =>
                          update({ files: a.files.filter((_, j) => i !== j) })
                        }
                      >
                        Убрать
                      </button>
                    </div>
                  ))}
                  {a.files.length < 3 && (
                    <label className="brief-upload">
                      ＋ Прикрепить файлы
                      <input
                        type="file"
                        multiple
                        accept="image/jpeg,image/png,application/pdf"
                        aria-label="Материалы"
                        onChange={async (e) => {
                          const files = Array.from(e.target.files ?? []);
                          e.target.value = "";
                          if (
                            files.length + a.files.length > 3 ||
                            files.reduce((n, f) => n + f.size, 0) +
                              a.files.reduce(
                                (n, f) => n + f.data.length * 0.75,
                                0,
                              ) >
                              3145728
                          ) {
                            setError("До 3 файлов общим размером до 3 МБ");
                            return;
                          }
                          setBusy(true);
                          try {
                            update({
                              files: [
                                ...a.files,
                                ...(await Promise.all(files.map(encode))),
                              ],
                            });
                          } catch {
                            setError("Проверьте формат файлов");
                          } finally {
                            setBusy(false);
                          }
                        }}
                      />
                    </label>
                  )}
                  {field(
                    "design",
                    "Ссылки и пожелания",
                    "Сайт, соцсети, фирменные цвета или примеры",
                    "area",
                    false,
                  )}
                </Card>
                <PrivacyConsent
                  agreement="Согласен(а)"
                  checked={consent}
                  onChange={setConsent}
                />
              </>
            )}
            {error && (
              <p role="alert" className="text-red-600">
                {error}
              </p>
            )}
            {saveError && (
              <p className="brief-note" role="alert">
                {saveError}
              </p>
            )}
            <div className="brief-nav">
              {step > 0 ? (
                <button
                  type="button"
                  className={button}
                  onClick={() => go(step - 1)}
                >
                  ← Назад
                </button>
              ) : null}
              <button
                type="submit"
                disabled={busy || (step === 2 && !consent)}
                className={button + " custdev-submit-button"}
              >
                {busy ? "Подождите…" : step === 2 ? "Отправить" : "Далее →"}
              </button>
            </div>
          </fieldset>
        </form>
      )}
    </SurveyFrame>
  );
}
