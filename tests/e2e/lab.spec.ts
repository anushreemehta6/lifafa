import { expect, test, type Page } from "@playwright/test";
import { THEME_IDS } from "../../lib/themes";
import { LIFAFA_STATES } from "../../components/lifafa/types";

async function openLab(page: Page): Promise<string[]> {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") problems.push(message.text());
  });
  await page.goto("/lab");
  await expect(page.locator('.lf[data-drawn="true"]')).toBeVisible({ timeout: 20_000 });
  return problems;
}

const stateButton = (page: Page, name: string) => page.locator(".lab-states").getByRole("button", { name, exact: true });

const settled = (page: Page, state: string) =>
  expect(page.locator(".lab-main")).toHaveAttribute("data-settled", state, { timeout: 15_000 });

/** Every theme has to be drawn before a fast sweep tests switching and not loading. */
async function visitEveryTheme(page: Page): Promise<void> {
  for (const id of THEME_IDS) {
    await page.locator(`[data-pick="${id}"]`).click();
    await expect(page.locator(".site")).toHaveAttribute("data-theme", id, { timeout: 20_000 });
  }
}

test("every state is reached without errors", async ({ page }) => {
  test.setTimeout(60_000);
  const problems = await openLab(page);
  await page.getByRole("slider").fill("3");
  for (const state of LIFAFA_STATES) {
    if (state === "sealed") await stateButton(page, "open").click();
    await stateButton(page, state).click();
    await settled(page, state === "folding" ? "open" : state === "opening" ? "claimed" : state);
  }
  expect(problems).toEqual([]);
});

test("clicking states quickly settles on the last one", async ({ page }) => {
  await openLab(page);
  for (const state of ["filled", "torn", "opening", "flat", "scrapped", "claimed", "sealed"]) {
    await stateButton(page, state).click();
    await page.waitForTimeout(120);
  }
  await settled(page, "sealed");
  await expect(page.locator(".lf-scene")).toHaveCSS("visibility", "visible");
});

test("a fast sweep across every theme settles on the last one, with nothing left over", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "Phones have no hover");
  test.setTimeout(90_000);
  const problems = await openLab(page);
  await visitEveryTheme(page);
  for (const pause of [15, 100, 130, 200]) {
    for (const id of THEME_IDS) {
      await page.locator(`[data-pick="${id}"]`).hover();
      await page.waitForTimeout(pause);
    }
    await page.locator('[data-pick="halloween"]').hover();
    await page.waitForTimeout(2200);
    await expect(page.locator(".site")).toHaveAttribute("data-theme", "halloween");
    await expect(page.locator('[data-pick="halloween"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".wall-layer")).toHaveCount(1);
    await expect(page.locator(".wall-layer")).toHaveAttribute("data-wall", "halloween");
    await expect(page.locator(".headline")).toHaveAttribute("data-phase", "idle");
    await page.locator('[data-pick="birthday"]').hover();
    await page.waitForTimeout(1500);
  }
  expect(problems).toEqual([]);
});

test("passing over a theme for less than 90 ms does not switch to it", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "Phones have no hover");
  await openLab(page);
  await page.evaluate(() => {
    const target = document.querySelector('[data-pick="party"]');
    target?.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
    setTimeout(() => target?.dispatchEvent(new PointerEvent("pointerout", { bubbles: true, pointerType: "mouse" })), 40);
  });
  await page.waitForTimeout(600);
  await expect(page.locator('[data-pick="party"]')).toHaveAttribute("aria-pressed", "false");
});

test("the keyboard can switch themes", async ({ page }) => {
  await openLab(page);
  await page.locator('[data-pick="birthday"]').focus();
  await page.keyboard.press("Tab");
  await expect(page.locator(".site")).toHaveAttribute("data-theme", "valentine", { timeout: 20_000 });
});

test("reduced motion shows the final state with only a short fade", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openLab(page);
  await expect(page.getByRole("checkbox", { name: "Reduced motion" })).toBeChecked();
  const started = Date.now();
  await stateButton(page, "claimed").click();
  await settled(page, "claimed");
  expect(Date.now() - started).toBeLessThan(1500);
  await expect(page.locator(".lf-confetti")).toHaveCount(0);
  await page.locator('[data-pick="valentine"]').click();
  await expect(page.locator(".site")).toHaveAttribute("data-theme", "valentine", { timeout: 20_000 });
  await expect(page.locator(".wall-layer")).toHaveCount(1);
});

test("the page never scrolls sideways", async ({ page }) => {
  await openLab(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
