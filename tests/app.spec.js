import { test, expect } from "@playwright/test";
test.beforeEach(({ page }) => {
  page.on("pageerror", (err) => {
    throw err;
  });
});
test("Мобильная карта открывает каталог и восстанавливает ветку", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/guides");
  await page.getByText("Карта Пульса", { exact: true }).first().click();
  const region = page.getByRole("region", { name: "Интерактивная карта" });
  await region.focus();
  for (let n = 0; n < 3; n++) await page.keyboard.press("-");
  for (let n = 0; n < 3; n++) await page.keyboard.press("ArrowRight");
  await page
    .getByRole("region", { name: "Интерактивная карта" })
    .getByRole("button", { name: "Мои расписания", exact: true })
    .click();
  await page.locator('a[href="/guides/changes"]').click();
  await expect(page.getByText("Вернуть карту")).toHaveCount(0);
  await page.locator("header > a").first().click();
  await expect(
    page.getByRole("button", { name: /Мои расписания/ }),
  ).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator('a[href="/guides/changes"]')).toBeVisible();
});
test("Если хранилище недоступно, форма сохраняет текст", async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new Error("Storage disabled");
    };
  });
  await page.goto("/questions/new");
  await page.getByRole("combobox", { name: "Категория" }).click();
  await page.getByRole("option").first().click();
  const question = "Как получить расписание?";
  await page.locator("textarea").first().fill(question);
  await page.getByText("Отправить вопрос").click();
  await expect(page.getByRole("alert")).toContainText("Не удалось сохранить");
  await expect(page.locator("textarea").first()).toHaveValue(question);
});
test("Каждая справка открывается по прямой ссылке", async ({ page }) => {
  const { default: guides } = await import("../src/data/guides.json", {
    with: { type: "json" },
  });
  for (const guide of guides) {
    await page.goto("/guides/" + guide.id);
    await expect(page.locator("h1")).toHaveText(guide.title);
    await expect(page.locator(".block")).toHaveCount(guide.blocks.length);
  }
});
test("Поиск и возврат из справки", async ({ page }) => {
  await page.goto("/");
  const input = page.getByRole("searchbox").or(page.locator("input"));
  await input.fill("Посещ");
  await expect(page.locator(".suggest")).toBeVisible();
  await input.press("Enter");
  await page.locator('a[href="/guides/attendance"]').first().click();
  await expect(page.locator(".block")).toHaveCount(8);
  await expect(page.locator(".sample-export img")).toHaveCount(8);
  await expect
    .poll(async () =>
      page
        .locator(".sample-export img")
        .evaluateAll((images) =>
          images.every((img) => img.complete && img.naturalWidth > 0),
        ),
    )
    .toBe(true);
  await page.getByRole("link", { name: "К результатам" }).click();
  await expect(page.locator("input")).toHaveValue("Посещ");
  await page.goto("/");
  await expect(page.getByText("Недавно открытые")).toHaveCount(0);
  expect(
    await page.evaluate(() => localStorage.getItem("qa.v1.history")),
  ).toBeNull();
});
test("Ветки карты и сохранение масштаба", async ({ page }) => {
  await page.goto("/guides");
  await page
    .getByRole("region", { name: "Интерактивная карта" })
    .getByRole("button", { name: "Мои расписания", exact: true })
    .click();
  await page.getByLabel("Увеличить").click();
  await page.locator('a[href="/guides/changes"]').click();
  await expect(page.getByText("Вернуть карту")).toHaveCount(0);
  await page.locator("header > a").first().click();
  await expect(page.getByText("110%")).toBeVisible();
  await expect(page.locator('a[href="/guides/changes"]')).toBeVisible();
});
test("Обращения, проверка ввода, хранение и удаление", async ({ page }) => {
  await page.goto("/search?q=zzzzz");
  await page.getByText("Задать вопрос").first().click();
  const field = page.locator("textarea").first();
  await expect(field).toHaveValue("zzzzz");
  await page.getByText("Отправить вопрос").click();
  await expect(page.getByText("Укажите категорию")).toBeVisible();
  await page.getByRole("combobox", { name: "Категория" }).click();
  await page.getByRole("option").first().click();
  await field.fill("Где узнать дату пересдачи?");
  await page.getByText("Отправить вопрос").click();
  await expect(page.locator("summary")).toContainText("дату");
  await page.reload();
  await page
    .locator("details:not([open]) summary")
    .count()
    .then(async (n) => {
      if (n) await page.locator("summary").click();
    });
  await page.getByRole("link", { name: "Изменить", exact: true }).click();
  await field.fill("Где найти расписание пересдач?");
  await page.getByRole("button", { name: "Сохранить" }).click();
  await expect(page.locator("summary")).toContainText("расписание");
  await page
    .locator(".question-card")
    .getByRole("button", { name: "Удалить", exact: true })
    .click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Удалить", exact: true })
    .click();
  await page.reload();
  await expect(page.getByText("Вопросов пока нет")).toBeVisible();
});
test("Ошибка API, пустой ответ, повтор и прямая ссылка", async ({ page }) => {
  await page.route("**/api/faq", (r) => r.fulfill({ status: 503 }));
  await page.goto("/faq?item=absence");
  await expect(page.getByText(/Не удалось загрузить/)).toBeVisible();
  await page.route("**/api/faq", (r) => r.fulfill({ json: [] }));
  await page.getByText("Повторить").click();
  await expect(page.getByText(/Пока нет вопросов/)).toBeVisible();
  await page.unroute("**/api/faq");
  await page.getByText("Повторить").click();
  await expect(page.locator(".expanded")).toContainText("зелёная");
  await page.getByText("Да", { exact: true }).click();
  await expect(page.getByText("Спасибо за оценку!")).toBeVisible();
});
test("Экскурсия и неизвестный адрес", async ({ page }) => {
  await page.goto("/tour");
  for (let i = 1; i <= 3; i++) await page.getByText("Далее").click();
  await page.getByText("Готово").click();
  await expect(page.locator("h1")).toHaveText("Вопросы и ответы");
  await page.goto("/guides/missing");
  await expect(page.locator("h1")).toHaveText("Страница не найдена");
});
for (const width of [320, 390, 768, 1024, 1440])
  test("Ширина " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    for (const path of [
      "/",
      "/guides",
      "/guides/attendance",
      "/faq?item=absence",
      "/questions/new",
      "/questions",
      "/search?q=БРС",
      "/tour",
    ]) {
      await page.goto(path);
      await expect(page.locator("h1")).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        path,
      ).toBeLessThanOrEqual(width);
      if (path === "/" && [390, 1440].includes(width))
        await page.screenshot({
          path: "test-results/home" + width + ".png",
          fullPage: true,
        });
    }
  });

test("Question editor opens over the original page and restores focus", async ({
  page,
}) => {
  await page.goto("/faq?item=absence");
  await expect(page.locator(".faq.expanded")).toBeVisible();
  const ask = page.locator("main .ask a");
  await ask.scrollIntoViewIfNeeded();
  await ask.focus();
  const scroll = await page.evaluate(() => window.scrollY);
  await ask.click();
  const dialog = page.getByRole("dialog", { name: "Задать вопрос" });
  await expect(dialog).toBeVisible();
  await expect(page.locator(".faq.expanded")).toBeVisible();
  await expect(page.locator("dialog.question-editor")).toHaveJSProperty(
    "open",
    true,
  );
  await expect
    .poll(() =>
      page.evaluate(() => document.activeElement?.closest("dialog") !== null),
    )
    .toBe(true);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(/faq\?item=absence$/);
  await expect(page.locator(".faq.expanded")).toBeVisible();
  await expect(ask).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
  await ask.click();
  await page.getByRole("button", { name: "Закрыть", exact: true }).click();
  await expect(page).toHaveURL(/faq\?item=absence$/);
  await page.goto("/questions/new");
  await expect(
    page.getByRole("dialog", { name: "Задать вопрос" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Отмена", exact: true }).click();
  await expect(page).toHaveURL(/\/questions$/);
});
test("FAQ headers have no hover fill in either state", async ({ page }) => {
  await page.goto("/faq?item=absence");
  const open = page.locator(".faq.expanded > button");
  const closed = page.locator(".faq:not(.expanded) > button").first();
  for (const header of [open, closed]) {
    await header.hover();
    await expect(header).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  }
});

test("Custom category menu supports keyboard selection and Escape", async ({
  page,
}) => {
  await page.goto("/questions/new");
  const field = page.getByRole("combobox", { name: "Категория" });
  await field.focus();
  await page.keyboard.press("ArrowDown");
  await expect(field).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(field).toHaveText("Сессия и пересдачи");
  await expect(field).toHaveAttribute("aria-expanded", "false");
  await field.click();
  await expect(
    page.getByRole("option", { name: "Сессия и пересдачи" }),
  ).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Escape");
  await expect(field).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("dialog.question-editor[open]")).toBeVisible();
  await field.click();
  await page.getByRole("heading", { name: "Задать вопрос" }).click();
  await expect(field).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/questions$/);
});

test("Category menu remains usable on a small touch screen", async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 320, height: 500 },
    hasTouch: true,
    isMobile: true,
  });
  try {
    await page.goto("/questions/new");
    const field = page.getByRole("combobox", { name: "Категория" });
    await field.tap();
    await expect(page.getByRole("listbox")).toBeVisible();
    const last = page.getByRole("option", { name: "Студенческая жизнь" });
    await last.scrollIntoViewIfNeeded();
    await last.tap();
    await expect(field).toHaveText("Студенческая жизнь");
    await expect(page.getByRole("listbox")).toHaveCount(0);
  } finally {
    await page.close();
  }
});

test("Feedback persists the selected answer and supports changing it", async ({
  page,
}) => {
  for (const route of ["/faq?item=absence", "/guides/attendance"]) {
    await page.goto(route);
    const feedback = page.getByRole("group", { name: "Оценка ответа" });
    const yes = feedback.getByRole("button", { name: "Да", exact: true });
    const no = feedback.getByRole("button", { name: "Нет", exact: true });
    await expect(yes).toHaveAttribute("aria-pressed", "false");
    await yes.click();
    await expect(yes).toHaveAttribute("aria-pressed", "true");
    await expect(yes.locator("svg")).toBeVisible();
    await expect(feedback.getByText("Спасибо за оценку!")).toBeVisible();
    await no.click();
    await expect(no).toHaveAttribute("aria-pressed", "true");
    await expect(yes).toHaveAttribute("aria-pressed", "false");
    await page.reload();
    await expect(no).toHaveAttribute("aria-pressed", "true");
    await expect(no.locator("svg")).toBeVisible();
    await expect(feedback.getByText("Спасибо за оценку!")).toBeVisible();
  }
});

test("Contents briefly highlights the destination instead of selecting the link", async ({
  page,
}) => {
  for (const route of ["/guides/qr", "/guides/attendance"]) {
    await page.goto(route);
    const toc = page.locator(".toc-desktop");
    await expect(toc).toBeVisible();
    await expect(toc.locator("[aria-current]")).toHaveCount(0);
    const first = toc.locator("a[href*='#']").first();
    const before = await page.evaluate(() => scrollY);
    await first.click();
    await expect(page.locator(".toc-target-flash").first()).toBeVisible();
    await expect(page.locator("section.toc-target-flash")).toHaveCount(0);
    await expect(toc.locator("[aria-current]")).toHaveCount(0);
    expect(await page.evaluate(() => scrollY)).toBe(before);
    await expect(page.locator(".toc-target-flash")).toHaveCount(0);
    await expect(page.locator(".neighbors")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Наверх", exact: true }),
    ).toHaveCount(0);
  }
  await page.goto("/guides");
  await expect(page.locator("header a[href='/tour']")).toHaveCount(0);
  await expect(page.locator("a[href='/tour']")).toBeVisible();
  await expect(
    page.getByText("Перетащите карту", { exact: false }),
  ).toHaveCount(0);
});

test("Selecting an offscreen section scrolls before the brief highlight", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 650 });
  await page.goto("/guides/attendance");
  const link = page.locator('.toc-desktop a[href*="#attendance-7"]');
  await link.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => scrollY);
  await link.click();
  await expect(page.locator("#attendance-7")).toHaveClass(/toc-target-flash/);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(before);
  await expect(page.locator(".toc-desktop [aria-current]")).toHaveCount(0);
  await expect(page.locator(".toc-target-flash")).toHaveCount(0);
});

test("Delete confirmation is clear, cancel keeps the question", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "qa.v1.questions",
      JSON.stringify([
        {
          id: "q1",
          section: "Учёба",
          topic: "Расписание",
          title: "Как посмотреть расписание?",
          description: "",
        },
      ]),
    ),
  );
  await page.goto("/questions");
  await page
    .locator(".question-card")
    .getByRole("button", { name: "Удалить", exact: true })
    .click();
  const confirm = page.getByRole("alertdialog", { name: "Удалить вопрос?" });
  await expect(confirm).toBeVisible();
  await expect(
    confirm.getByRole("button", { name: "Удалить", exact: true }),
  ).toHaveCSS("background-color", "rgb(176, 33, 56)");
  await confirm.getByRole("button", { name: "Отмена" }).click();
  await expect(confirm).not.toBeVisible();
  await expect(page.locator(".question-card")).toHaveCount(1);
});

test("Mobile contents has aligned labels and icons", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/guides/attendance");
  await page.locator(".toc-mobile-toggle > summary").click();
  const rows = await page
    .locator(".toc-mobile-toggle > summary, .toc-mobile-toggle > a")
    .evaluateAll((items) =>
      items.map((el) => ({
        left:
          el.getBoundingClientRect().left +
          parseFloat(getComputedStyle(el).paddingLeft),
        icon: Array.from(el.querySelectorAll("svg"))
          .find((svg) => getComputedStyle(svg).display !== "none")
          .getBoundingClientRect().left,
        height: el.getBoundingClientRect().height,
      })),
    );
  expect(rows.length).toBeGreaterThan(1);
  for (const row of rows) {
    expect(row.left).toBe(rows[0].left);
    expect(row.icon).toBe(rows[0].icon);
    expect(row.height).toBeGreaterThanOrEqual(44);
  }
});

test("Related FAQ and article return links preserve the navigation context", async ({
  page,
}) => {
  await page.goto("/guides/attendance");
  await page.locator(".toc-desktop a[href*='/faq?item=absence']").click();
  await expect(page.locator("header > a").first()).toHaveAttribute(
    "href",
    "/guides/attendance",
  );
  await page.locator("header > a").first().click();
  await expect(page).toHaveURL(/\/guides\/attendance$/);

  await page.goto("/search?q=пропуск");
  const source = page.url();
  await page.locator('a[href="/faq?item=absence"]').first().click();
  await page.locator(".related-guide-link").click();
  await page.locator("header > a").first().click();
  await page.locator("header > a").first().click();
  await expect(page).toHaveURL(source);
  await page.locator('a[href="/faq?item=absence"]').first().click();
  await page.locator(".faq-filter input").fill("баллы");
  await page.locator("header > a").first().click();
  await expect(page).toHaveURL(source);
});

test("Unknown filter values resolve to a valid category and search type", async ({
  page,
}) => {
  await page.goto("/faq?topic=unrecognized");
  await expect(
    page.locator(".categories button[aria-pressed=true]"),
  ).toHaveCount(1);
  await expect(page.locator(".faq").first()).toBeVisible();
  await page.goto("/search?type=unrecognized");
  await expect(
    page.locator(".result-filters button[aria-pressed=true]"),
  ).toHaveCount(1);
  await expect(page.locator(".row").first()).toBeVisible();
});

test("Form validation associates accessible error and length descriptions with fields", async ({
  page,
}) => {
  await page.goto("/questions/new");
  await page.getByText("Отправить вопрос", { exact: true }).click();
  await expect(page.getByRole("combobox")).toHaveAccessibleDescription(
    "Укажите категорию",
  );
  await expect(page.locator("textarea").first()).toHaveAccessibleDescription(
    /От 10 до 160/,
  );
});

test("Invalid API contract has recoverable error state", async ({ page }) => {
  await page.route("**/api/faq", (route) =>
    route.fulfill({
      json: [{ id: "bad", title: "Bad", category: "Unknown", answer: "Bad" }],
    }),
  );
  await page.goto("/faq");
  await expect(page.getByText(/Не удалось загрузить/)).toBeVisible();
  await page.unroute("**/api/faq");
  await page.getByText("Повторить", { exact: true }).click();
  await expect(page.locator(".faq").first()).toBeVisible();
});
