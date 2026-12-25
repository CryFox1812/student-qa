import data from "./data/guides.json";
import Fuse from "fuse.js";

export const guides: Guide[] = data;
export type Guide = Omit<(typeof data)[number], "blocks"> & {
  blocks: { title: string; text: string; sample?: string; group?: string }[];
};
export type FAQ = {
  id: string;
  title: string;
  category: string;
  answer: string;
  guide?: string;
};
export const sections = [...new Set(guides.map((g) => g.category))];
export const topics = [
  "Посещаемость",
  "Сессия и пересдачи",
  "Документы",
  "Стипендии",
  "Расписание",
  "Студенческая жизнь",
];
export const faqUrl = (id: string) => "/faq?item=" + encodeURIComponent(id);
export function parseFAQ(value: unknown): FAQ[] {
  if (
    !Array.isArray(value) ||
    !value.every(
      (q) =>
        q &&
        ["id", "title", "category", "answer"].every(
          (k) => typeof q[k] === "string" && q[k].trim(),
        ) &&
        topics.includes(q.category) &&
        (q.guide === undefined ||
          (typeof q.guide === "string" &&
            guides.some((g) => g.id === q.guide))),
    ) ||
    new Set(value.map((q) => q.id)).size !== value.length
  )
    throw Error("Неверный формат FAQ");
  return value;
}
export function catalog(faq: FAQ[]) {
  return [
    ...guides.map((g) => ({
      ...g,
      kind: "Пульс",
      url: "/guides/" + g.id,
      body:
        g.keywords +
        " " +
        g.summary +
        " " +
        g.blocks.map((b) => b.title + " " + b.text).join(" "),
    })),
    ...faq.map((q) => ({
      ...q,
      kind: "Учёба",
      url: faqUrl(q.id),
      body: q.answer,
    })),
  ];
}
export type Entry = ReturnType<typeof catalog>[number];
const normalize = (q: string) =>
  q.toLowerCase().replaceAll("ё", "е").trim().replace(/\s+/g, " ");
export function search(items: Entry[], query: string) {
  const text = normalize(query);
  if (!text) return items;
  const index = new Fuse(
    items.map((entry) => ({
      entry,
      title: normalize(entry.title),
      body: normalize(entry.body + " " + entry.category),
    })),
    {
      ignoreLocation: true,
      threshold: text.length < 4 ? 0 : 0.28,
      keys: [
        { name: "title", weight: 0.8 },
        { name: "body", weight: 0.2 },
      ],
    },
  );
  return index.search(text).map((hit) => hit.item.entry);
}
