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
    await expect(page.getByRole("heading", { name: /Verify Phone Number/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Send 6-Digit Code/i })).toBeVisible();
  });

  test("empty cart shows a way back to shopping", async ({ page }) => {
    await page.goto("/cart");
    await expect(page.getByRole("heading", { name: /Your cart is empty/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Browse Categories/i })).toBeVisible();
  });

  test("login page renders phone verification form without Google login", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: /Quick Phone Sign-In/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Send 6-Digit Code/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Google/i })).toHaveCount(0);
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
