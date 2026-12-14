import { test, expect } from "@playwright/test";
import { gotoReady, HEADING } from "../support/helpers";

// Without Tauri the spec store is empty and no credentials are stored, so the
// home page always shows its first-run checklist.
test.describe("Home — first run", () => {
  test("lists the three setup steps and saves the credentials in place", async ({
    page,
  }) => {
    await gotoReady(page, "/", HEADING.home);

    const main = page.getByRole("main");
    await expect(main.getByText("Pour commencer")).toBeVisible();
    await expect(main.getByText("Connecter GitLab")).toBeVisible();
    await expect(main.getByText("Télécharger les contrats d'API")).toBeVisible();
    await expect(main.getByRole("button", { name: "Synchroniser" })).toBeDisabled();

    await main.getByRole("button", { name: "Renseigner les identifiants" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Client ID").fill("my-client");
    await dialog.getByLabel("Client Secret").fill("my-secret");
    await dialog.getByRole("button", { name: "Enregistrer" }).click();
    await expect(dialog).toBeHidden();
    await expect(main.getByText("1 / 3")).toBeVisible();
  });
});
