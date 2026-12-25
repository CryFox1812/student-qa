import { test, expect } from "@playwright/test";
const map = (page) => page.getByRole("region", { name: "Интерактивная карта" });
const zoom = (page) => page.getByTitle("Сбросить масштаб");
test("Полный экран, ограничение масштаба и сброс с клавиатуры", async ({
  page,
}) => {
  await page.goto("/guides");
  await page.getByLabel("Полный экран").click();
  await expect(page.getByLabel("Выйти из полноэкранного режима")).toBeVisible();
  await map(page).focus();
  for (let n = 0; n < 6; n++) await page.keyboard.press("-");
  await expect(zoom(page)).toHaveText("50%");
  await page.keyboard.press("0");
  await expect(zoom(page)).toHaveText("100%");
  await page.getByLabel("Выйти из полноэкранного режима").click();
  await expect(page.getByLabel("Полный экран")).toBeVisible();
});
test("Колесо сохраняет точку под курсором, перетаскивание не выбирает узел", async ({
  page,
}) => {
  await page.goto("/guides");
  const leaf = map(page).getByRole("button", { name: /Мои расписания/ });
  await leaf.scrollIntoViewIfNeeded();
  const box = await leaf.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, -120);
  await expect(zoom(page)).not.toHaveText("100%");
  const after = await leaf.boundingBox();
  expect(
    Math.abs(after.x + after.width / 2 - box.x - box.width / 2),
  ).toBeLessThan(2);
  expect(
    Math.abs(after.y + after.height / 2 - box.y - box.height / 2),
  ).toBeLessThan(2);
  await page.mouse.down();
  await page.mouse.move(
    box.x + box.width / 2 + 68,
    box.y + box.height / 2 - 40,
    { steps: 10 },
  );
  await page.mouse.up();
  await expect(leaf).toHaveAttribute("aria-pressed", "false");
  const moved = await leaf.boundingBox();
  expect(moved.x - after.x).toBeCloseTo(68, 0);
  expect(moved.y - after.y).toBeCloseTo(-40, 0);
  await page.reload();
  await expect
    .poll(async () => (await leaf.boundingBox())?.x)
    .toBeCloseTo(moved.x, 0);
  await page.getByLabel("Показать всю карту").click();
  await expect(zoom(page)).toHaveText("100%");
});
test("Сенсорный экран: движение пальцем и масштабирование двумя пальцами", async ({
  browser,
}) => {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
    baseURL: test.info().project.use.baseURL,
  });
  try {
    await page.goto("/guides?view=map");
    await expect(map(page)).toBeVisible();
    await expect
      .poll(
        async () =>
          (await map(page).locator('[data-map-node="4"]').boundingBox())
            ?.width ?? 0,
      )
      .toBeGreaterThan(50);
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, ...touchPoints) =>
      cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    const box = await map(page).boundingBox(),
      x = box.x + box.width / 2,
      y = box.y + box.height / 2;
    const before = await page.locator('[data-map-node="4"]').boundingBox();
    const scroll = await page.evaluate(() => scrollY);
    await touch("touchStart", { x, y });
    await touch("touchMove", { x: x + 35, y: y + 45 });
    await touch("touchEnd");
    await expect
      .poll(
        async () => (await page.locator('[data-map-node="4"]').boundingBox()).y,
      )
      .toBeCloseTo(before.y + 45, 0);
    const startZoom = parseInt(await zoom(page).innerText(), 10);
    const fingers = (d) => [
      { x: x - d, y, id: 0 },
      { x: x + d, y, id: 1 },
    ];
    await touch("touchStart", ...fingers(40));
    await touch("touchMove", ...fingers(75));
    await expect
      .poll(async () =>
        Math.abs(
          parseInt(await zoom(page).innerText(), 10) - startZoom * 1.875,
        ),
      )
      .toBeLessThan(2);
    await touch("touchMove", ...fingers(30));
    await touch("touchEnd");
    await expect
      .poll(async () =>
        Math.abs(parseInt(await zoom(page).innerText(), 10) - startZoom * 0.75),
      )
      .toBeLessThan(2);
    expect(await page.evaluate(() => scrollY)).toBe(scroll);
    await expect(map(page)).toBeVisible();
  } finally {
    await page.close();
  }
});
test("Экскурсия синхронизирует карту, шаги и переходы в статью", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/tour");
  await page.getByText("Далее").click();
  await expect(
    map(page).getByRole("button", { name: /Сканер QR-кода/ }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByText("Открыть справку").click();
  await page.getByRole("link", { name: "К экскурсии" }).click();
  await expect(
    page.getByRole("heading", { name: "Сканер QR-кода" }),
  ).toBeVisible();
  await page.getByLabel("Показать всю карту").click();
  await map(page)
    .getByRole("button", { name: /Уведомления/ })
    .click();
  await expect(
    page.getByRole("heading", { name: "Уведомления" }),
  ).toBeVisible();
  await page.getByText("Назад", { exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Информация о дисциплине" }),
  ).toBeVisible();
});

test("Only guide-bearing map cards can be opened", async ({ page }) => {
  await page.goto("/guides");
  const region = map(page);
  await expect(region.locator("[data-map-node]")).toHaveCount(17);
  await expect(region.locator("button[data-map-node]")).toHaveCount(5);
  await expect(region.locator("div[data-map-node]")).toHaveCount(12);
  await expect(region.locator("[data-map-node] svg").first()).toBeVisible();
  await expect(region.locator('[data-map-node="11"]')).toContainText(
    "Оборудование и рабочие места",
  );
  await expect(region.locator('[data-map-node="12"]')).toContainText(
    "Корпуса университета",
  );
  const passive = region.locator('[data-map-node="15"]');
  await passive.click();
  await expect(region.locator('button[aria-pressed="true"]')).toHaveCount(0);
  await expect(
    page.getByText("Закрыть подсказку", { exact: true }),
  ).toHaveCount(0);
  const target = region.getByRole("button", {
    name: "Страница дисциплины",
    exact: true,
  });
  await expect(target).toHaveAccessibleDescription("2 справки");
  await target.click();
  await expect(target).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator('a[href="/guides/attendance"]')).toBeVisible();
});

test("Malformed camera coordinates are normalized before rendering", async ({
  page,
}) => {
  await page.goto("/guides?view=map&zoom=NaN&x=Infinity&y=99999");
  const region = page.getByRole("region", { name: "Интерактивная карта" });
  await expect(region).toBeVisible();
  await expect
    .poll(async () =>
      region
        .locator("[data-motion]")
        .evaluate((el) => getComputedStyle(el).transform),
    )
    .toMatch(/^matrix\(/);
  const transform = await region
    .locator("[data-motion]")
    .evaluate((el) => el.style.transform);
  expect(transform).not.toMatch(/NaN|Infinity|99999/);
  const visible = await region.locator("[data-map-node]").evaluateAll((nodes) =>
    nodes.some((node) => {
      const a = node.getBoundingClientRect(),
        b = node.closest("[role=region]").getBoundingClientRect();
      return (
        a.right > b.left &&
        a.left < b.right &&
        a.bottom > b.top &&
        a.top < b.bottom
      );
    }),
  );
  expect(visible).toBe(true);
});

test("Keyboard focus pans the mobile map to reveal each interactive card", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/guides?view=map");
  const region = page.getByRole("region", { name: "Интерактивная карта" });
  await region.focus();
  const total = await region.locator("button[data-map-node]").count();
  expect(total).toBeGreaterThan(1);
  for (let i = 0; i < total; i++) {
    await page.keyboard.press("Tab");
    await expect(region.locator("button[data-map-node]:focus")).toHaveCount(1);
    await expect
      .poll(() =>
        region.locator("button[data-map-node]:focus").evaluate((card) => {
          const a = card.getBoundingClientRect(),
            b = card.closest("[role=region]").getBoundingClientRect();
          return (
            a.left >= b.left - 2 &&
            a.right <= b.right + 2 &&
            a.top >= b.top - 2 &&
            a.bottom <= b.bottom + 2
          );
        }),
      )
      .toBe(true);
  }
});
