import { expect, test, type Page } from "@playwright/test";

const logout = async (page: Page) => {
  await page.addInitScript(() => {
    localStorage.removeItem("drugmart_website_auth");
    localStorage.setItem(
      "drugmart_website_cart",
      JSON.stringify({ state: { items: [] }, version: 0 })
    );
  });
};

test.describe("shopping smoke", () => {
  test.beforeEach(async ({ page }) => {
    await logout(page);
  });

  test("home page loads with header and categories", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Drug Mart/);
    await expect(page.getByRole("link", { name: "Shopping Cart" }).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: /Shop by Category/i })).toBeVisible();
    await expect(page.locator('header a[href="/profile"]')).toHaveCount(0);
  });

  test("profile route redirects to home", async ({ page }) => {
    await page.goto("/profile");
    await expect(page).toHaveURL(/\/$/);
  });

  test("products page lists products and opens a product", async ({ page }) => {
    await page.goto("/products");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const firstProduct = page.locator('a[href^="/products/"]').first();
    await expect(firstProduct).toBeVisible();
    await firstProduct.click();
    await expect(page).toHaveURL(/\/products\/.+/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("adding to cart while logged out asks to verify phone", async ({ page }) => {
    await page.goto("/products");
    const addButton = page.getByRole("button", { name: "Add to cart" }).and(page.locator(":not([disabled])")).first();
    await expect(addButton).toBeVisible();
    await addButton.click();
    await expect(page.getByRole("heading", { name: "WELCOME!" })).toBeVisible();
    await expect(page.getByRole("button", { name: /GET OTP/i })).toBeVisible();
  });

  test("empty cart shows a way back to shopping", async ({ page }) => {
    await page.goto("/cart");
    await expect(page.getByRole("heading", { name: /Your cart is empty/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Browse Categories/i })).toBeVisible();
  });

  test("login button opens modal and validates PK phone number", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "WELCOME!" })).toBeVisible();
    await expect(page.getByText(/Sign in to your Drug Mart account for online delivery/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /Google/i })).toHaveCount(0);

    const prefix = page.getByText("+92 |");
    await expect(prefix).toBeVisible();
    const box = await prefix.boundingBox();
    expect(box?.height ?? 999).toBeLessThan(36);

    const sendBtn = page.getByRole("button", { name: /GET OTP/i });
    await expect(sendBtn).toBeDisabled();

    const phoneInput = page.getByPlaceholder("3001234567");
    await phoneInput.fill("+923003856");
    await expect(sendBtn).toBeDisabled();

    await phoneInput.fill("+923001234567");
    await expect(phoneInput).toHaveValue("3001234567");
    await expect(sendBtn).toBeEnabled();
  });

  test("navbar LOGIN button opens overlay modal and submits GET OTP", async ({ page }) => {
    await page.goto("/");
    const loginBtn = page.getByRole("button", { name: "LOGIN", exact: true });
    await expect(loginBtn).toBeVisible();
    await loginBtn.click();
    await expect(page.getByRole("heading", { name: "WELCOME!" })).toBeVisible();
    const sendBtn = page.getByRole("button", { name: /GET OTP/i });
    await expect(sendBtn).toBeDisabled();

    const phoneInput = page.getByPlaceholder("3001234567");
    await phoneInput.fill("3001234567");
    await expect(sendBtn).toBeEnabled();
    await sendBtn.click();

    // Verify submit handler actually ran (either transitioned to SENDING/VERIFICATION or showed a Firebase response)
    await expect(
      page.locator('button:has-text("SENDING..."), h2:has-text("VERIFICATION"), p.text-\\[\\#D32F2F\\]')
    ).toBeVisible({ timeout: 10_000 });
  });

  test("keyboard focus is visible on interactive elements", async ({ page }) => {
    await page.goto("/login");
    await page.keyboard.press("Tab");
    const outline = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      return el ? getComputedStyle(el).outlineStyle : "none";
    });
    expect(outline).not.toBe("none");
  });
});
