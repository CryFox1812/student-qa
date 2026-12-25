import {
  BookOpen,
  NotebookPen,
  ChartNoAxesColumn,
  QrCode,
  LayoutGrid,
  CalendarRange,
  CalendarCheck,
  IdCard,
  ListOrdered,
  LibraryBig,
  FileText,
  Wrench,
  Map,
  UserRound,
  Bell,
  Settings,
  Network,
} from "lucide-react";
import { guides } from "../domain";

type Palette =
  | "blue"
  | "violet"
  | "orange"
  | "teal"
  | "green"
  | "red"
  | "mint"
  | "cyan"
  | "berry";
type NodeData = {
  name: string;
  parent: number;
  row: number;
  icon: typeof BookOpen;
  palette: Palette;
  category?: string;
  subtitle: string;
};

// Keep stable node IDs because the guided tour references them.
const data: NodeData[] = [
  {
    name: "Журнал студента",
    parent: -1,
    row: 0,
    icon: BookOpen,
    palette: "blue",
    category: "Журнал студента",
    subtitle: "Расписание и отметки",
  },
  {
    name: "Страница занятия",
    parent: 0,
    row: 0,
    icon: NotebookPen,
    palette: "blue",
    subtitle: "Детали пары",
  },
  {
    name: "Статистика журнала",
    parent: 1,
    row: 0,
    icon: ChartNoAxesColumn,
    palette: "blue",
    subtitle: "Посещаемость",
  },
  {
    name: "Сканер QR-кода",
    parent: -1,
    row: 1.15,
    icon: QrCode,
    palette: "blue",
    category: "Сканер QR-кода",
    subtitle: "Отметка присутствия",
  },
  {
    name: "Сервисы",
    parent: -1,
    row: 5.2,
    icon: LayoutGrid,
    palette: "blue",
    subtitle: "Инструменты студента",
  },
  {
    name: "Сравнение расписаний",
    parent: 4,
    row: 2.2,
    icon: CalendarRange,
    palette: "violet",
    subtitle: "Совпадения и различия пар",
  },
  {
    name: "Мои расписания",
    parent: 5,
    row: 2.2,
    icon: CalendarCheck,
    palette: "orange",
    category: "Расписания",
    subtitle: "Сохранённые расписания",
  },
  {
    name: "Мой пропуск",
    parent: 4,
    row: 3.2,
    icon: IdCard,
    palette: "teal",
    subtitle: "Цифровой пропуск",
  },
  {
    name: "Учебная группа",
    parent: 4,
    row: 4.2,
    icon: ListOrdered,
    palette: "green",
    subtitle: "Список студентов",
  },
  {
    name: "Дисциплины",
    parent: 4,
    row: 5.2,
    icon: LibraryBig,
    palette: "red",
    subtitle: "Список предметов",
  },
  {
    name: "Страница дисциплины",
    parent: 9,
    row: 5.2,
    icon: FileText,
    palette: "red",
    category: "Дисциплины",
    subtitle: "Посещения и баллы",
  },
  {
    name: "Проектная зона",
    parent: 4,
    row: 7.2,
    icon: Wrench,
    palette: "cyan",
    subtitle: "Оборудование и рабочие места",
  },
  {
    name: "Карта",
    parent: 4,
    row: 8.2,
    icon: Map,
    palette: "berry",
    subtitle: "Корпуса университета",
  },
  {
    name: "Профиль",
    parent: -1,
    row: 10,
    icon: UserRound,
    palette: "blue",
    subtitle: "Данные пользователя",
  },
  {
    name: "Уведомления",
    parent: 13,
    row: 9.5,
    icon: Bell,
    palette: "blue",
    category: "Уведомления",
    subtitle: "Изменения расписания",
  },
  {
    name: "Настройки",
    parent: 13,
    row: 10.5,
    icon: Settings,
    palette: "blue",
    subtitle: "Параметры приложения",
  },
  {
    name: "Граф компетенций",
    parent: 4,
    row: 6.2,
    icon: Network,
    palette: "mint",
    subtitle: "В разработке",
  },
];

export const mapGeometry = {
  width: 824,
  height: 1090,
  nodeWidth: 248,
  nodeHeight: 84,
};

export const screens = data.map((node, id) => {
  const column = node.parent < 0 ? 0 : data[node.parent].parent < 0 ? 1 : 2;
  const articles = node.category
    ? guides.filter((g) => g.category === node.category)
    : [];
  return {
    ...node,
    id,
    x: 136 + 276 * column,
    y: 48 + node.row * 94,
    articles,
  };
});
export function route(id: number) {
  const result: number[] = [];
  for (let i = id; i >= 0; i = screens[i].parent) result.unshift(i);
  return result;
}
export const branches = screens.flatMap((node) =>
  node.category && node.articles.length
    ? [
        {
          name: node.category,
          id: node.id,
          icon: node.id === 10 ? LibraryBig : node.icon,
        },
      ]
    : [],
);
export const tour = [
  {
    targets: [0],
    title: "Журнал студента",
    task: "Какие пары сегодня?",
    text: "Выберите день в журнале, чтобы увидеть список занятий. В карточке каждой пары есть отметка о посещении. «+» означает, что вы были на занятии, «Н» — пропустили его, «У» — пропустили по уважительной причине.",
    tip: "Где посмотреть статистику?",
    hint: "Откройте карточку занятия и перейдите в «Статистику журнала». Там собраны данные по нескольким занятиям.",
    guide: "journal",
  },
  {
    targets: [3],
    title: "Сканер QR-кода",
    task: "Как отметиться на паре?",
    text: "Когда преподаватель покажет QR-код на экране, откройте сканер в Пульсе. Наведите камеру на код, а затем проверьте отметку в журнале за сегодняшний день.",
    tip: "Что делать, если камера не открывается?",
    hint: "Разрешите Пульсу доступ к камере в настройках браузера или устройства. Если отметиться не получилось, сообщите преподавателю до конца пары.",
    guide: "qr",
  },
  {
    targets: [4, 9, 10],
    title: "Информация о дисциплине",
    task: "Где посмотреть свои баллы?",
    text: "Откройте «Сервисы», выберите «Дисциплины» и нажмите на нужный предмет. На странице дисциплины вы увидите баллы по БРС, посещаемость и результаты текущего контроля.",
    tip: "Почему не все посещения входят в БРС?",
    hint: "Зелёная рамка выделяет занятия, которые влияют на рейтинг. Например, если учитываются только лекции и вы посетили 9 из 23, то при максимуме в 30 баллов вы получите 30 × 9 / 23 ≈ 11,7 балла.",
    guide: "attendance",
  },
  {
    targets: [13, 14],
    title: "Уведомления",
    task: "Как узнать о переносе пары?",
    text: "В профиле откройте «Уведомления». В настройках уведомлений выберите, как получать сообщения об изменениях расписания. Например, включите push-уведомления.",
    tip: "Как узнать, что изменилось?",
    hint: "В «Моих расписаниях» нажмите «Изменения» рядом с нужным расписанием. Сравните время и аудиторию с предыдущей версией.",
    guide: "notifications",
  },
];
