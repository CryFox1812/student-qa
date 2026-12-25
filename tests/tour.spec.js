import { test, expect } from "@playwright/test";
for (const width of [390, 1280])
  test("Маршрут и остановки " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/guides?screen=none");
    if (width < 851)
      await page.getByRole("button", { name: "Карта Пульса" }).click();
    await page.locator('a[href="/tour"]').click();
    const map = page.getByRole("region", { name: "Интерактивная карта" });
    await expect(map.locator("[data-map-node]")).toHaveCount(17);
    await expect(map.locator("button[data-map-node]")).toHaveCount(5);
    await expect(map.locator(":scope > div > svg path")).toHaveCount(13);
    for (const [i, name] of [
      "Журнал студента",
      "Сканер QR-кода",
      "Страница дисциплины",
      "Уведомления",
    ].entries()) {
      if (i) await page.getByText("Далее").click();
      const target = map.getByRole("button", { name, exact: true });
      await expect(target).toHaveAttribute("aria-pressed", "true");
      await map.scrollIntoViewIfNeeded();
      await expect(target).toBeInViewport({ ratio: 0.98 });
      await expect(page.locator("[data-tour-tip]")).toBeVisible();
      if (i === 2)
        await expect(page.locator("[data-tour-tip] p")).toContainText(
          "30 × 9 / 23",
        );
      await page.getByText("Открыть справку").click();
      await expect(page).toHaveURL(
        new RegExp(
          "/guides/" + ["journal", "qr", "attendance", "notifications"][i],
        ),
      );
      await page.getByRole("link", { name: "К экскурсии" }).click();
      await expect(target).toHaveAttribute("aria-pressed", "true");
    }
    await page.getByText("Готово").click();
    await expect(page).toHaveURL(/guides\?screen=none/);
  });
