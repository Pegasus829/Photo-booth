import { expect, test } from "@playwright/test";
import { signInPage } from "../adminHelpers";
import { admin, createEvent } from "../helpers";

const NAME_RULE = { fr: "Entre 2 et 80 caractères.", it: "Tra 2 e 80 caratteri.", es: "Entre 2 y 80 caracteres.", de: "Zwischen 2 und 80 Zeichen." };

test.describe("event settings", () => {
  for (const [locale, message] of Object.entries(NAME_RULE)) {
    test(`a refused name says why in ${locale}, and the field takes the focus`, async ({ page, baseURL }) => {
      const event = await createEvent(await admin(baseURL!));
      await signInPage(page, baseURL!, { locale });
      await page.goto(`/admin/events/${event.id}?tab=settings`);
      const name = page.locator("#details input").first();
      await name.fill("x");
      // Down the page first: the field is far above the save bar.
      await page.locator("#after").scrollIntoViewIfNeeded();
      await page.locator("form:has(#details) button[type=submit]").click();
      await expect(name).toBeFocused();
      await expect(name).toHaveAttribute("aria-invalid", "true");
      await expect(page.locator("#details")).toContainText(message);
      await expect(page.locator("#details")).not.toContainText("Between 2 and 80");
      // Nothing was sent: the stored name is unchanged.
      expect((await (await page.request.get(`/api/admin/events/${event.id}`)).json()).event.name).toBe(event.name);
    });
  }

  test("the save bar counts the fields to fix and leads to the first", async ({ page, baseURL }) => {
    const event = await createEvent(await admin(baseURL!));
    await signInPage(page, baseURL!);
    await page.goto(`/admin/events/${event.id}?tab=settings`);
    await page.locator("#details input").first().fill("x");
    await page.getByLabel("Access code").fill("123");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    const attention = page.getByRole("button", { name: "2 fields need attention" });
    await expect(attention).toBeVisible();
    await page.getByLabel("Access code").focus();
    await attention.click();
    await expect(page.locator("#details input").first()).toBeFocused();
    // Fixing a field clears its message.
    await page.locator("#details input").first().fill("A good name");
    await expect(page.getByRole("button", { name: "1 field needs attention" })).toBeVisible();
  });

  test("leaving with unsaved changes asks first: Stay keeps them, Discard leaves", async ({ page, baseURL }) => {
    const event = await createEvent(await admin(baseURL!));
    await signInPage(page, baseURL!);
    await page.goto(`/admin/events/${event.id}?tab=settings`);
    const name = page.locator("#details input").first();
    await name.fill("Renamed but not saved");
    await page.getByRole("link", { name: "Stats" }).click();
    const dialog = page.getByRole("dialog", { name: "Leave without saving?" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Stay" }).click();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/tab=settings/);
    await expect(name).toHaveValue("Renamed but not saved");

    // The top bar is guarded the same way.
    await page.getByRole("link", { name: "Events", exact: true }).click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/tab=settings/);

    // An anchor of the outline stays on the page, without asking.
    await page.getByRole("navigation", { name: "Sections", exact: true }).getByRole("link", { name: "Uploads" }).click();
    await expect(dialog).toBeHidden();

    await page.getByRole("link", { name: "Stats" }).click();
    await dialog.getByRole("button", { name: "Discard changes" }).click();
    await expect(page).toHaveURL(/tab=stats/);
    expect((await (await page.request.get(`/api/admin/events/${event.id}`)).json()).event.name).toBe(event.name);
  });

  test("a refusal of a field the form doesn't show is said in the save bar, without a count", async ({ page, baseURL }) => {
    const event = await createEvent(await admin(baseURL!));
    await signInPage(page, baseURL!);
    await page.goto(`/admin/events/${event.id}?tab=settings`);
    // Only a bug or an older page sends a bad switch: the server's answer is played here.
    await page.route(`**/api/admin/events/${event.id}`, (route) =>
      route.request().method() === "PATCH"
        ? route.fulfill({ status: 400, json: { error: "bad_request", details: { uploadsOpen: "Expected a boolean" } } })
        : route.fallback(),
    );
    await page.locator("#details input").first().fill("Another name");
    await page.locator("form:has(#details) button[type=submit]").click();
    await expect(page.getByRole("alert").filter({ hasText: "A setting couldn't be saved. Reload the page and try again." })).toBeVisible();
    await expect(page.getByRole("button", { name: /fields? need/ })).toHaveCount(0);
  });

  test("a saved form leaves without a question", async ({ page, baseURL }) => {
    const event = await createEvent(await admin(baseURL!));
    await signInPage(page, baseURL!);
    await page.goto(`/admin/events/${event.id}?tab=settings`);
    await page.locator("#details input").first().fill("Saved name");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText("Saved", { exact: true })).toBeVisible();
    await page.getByRole("link", { name: "Stats" }).click();
    await expect(page).toHaveURL(/tab=stats/);
  });

  test("the look settings offer the film, gold, night and birthday frames", async ({ page, baseURL }) => {
    const host = await admin(baseURL!);
    const event = await createEvent(host);
    await signInPage(page, baseURL!);
    await page.goto(`/admin/events/${event.id}?tab=settings`);
    await page.locator("#look").scrollIntoViewIfNeeded();
    for (const name of ["Film strip", "Gold", "Night", "Birthday"]) {
      await expect(page.getByRole("radio", { name })).toBeVisible();
    }
    await page.getByText("Birthday", { exact: true }).click();
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect.poll(async () => (await (await host.get(`/api/admin/events/${event.id}`)).json()).event.frame).toBe("birthday");
  });
});

test.describe("instance settings", () => {
  test("a webhook being written asks before the settings menu leaves it", async ({ page, baseURL }) => {
    await signInPage(page, baseURL!);
    await page.goto("/admin/settings/notifications");
    await page.getByRole("button", { name: "Add a webhook" }).click();
    await page.getByLabel("Name", { exact: true }).fill("My phone");
    await page.getByRole("navigation", { name: "Settings", exact: true }).getByRole("link", { name: /Team/ }).click();
    const dialog = page.getByRole("dialog", { name: "Leave without saving?" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Discard changes" }).click();
    await expect(page).toHaveURL(/settings\/team/);
  });
});
