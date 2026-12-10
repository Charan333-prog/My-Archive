import { requireAuth } from "./auth.js";
import { initializeSignOutButton } from "./account-ui.js";
import { initializeDashboard } from "./dashboard.js";
import { initializeArchiveExport } from "./export.js";
import { initializeArchiveImport } from "./import.js";
import { initializeArchive } from "./script.js";

const archiveMain = document.getElementById("archive-main");
const authStatus = document.getElementById("auth-status");

try {
    const user = await requireAuth();

    if (user) {
        const signOutButton = document.getElementById("archive-sign-out-button");
        const accountMessage = document.getElementById("archive-account-message");
        initializeSignOutButton(signOutButton, accountMessage);
        signOutButton.hidden = false;
        archiveMain.hidden = false;
        authStatus.hidden = true;
        await initializeDashboard();
        window.addEventListener("archive:records-imported", () => {
            initializeDashboard();
        });
        initializeArchive();
        initializeArchiveExport();
        initializeArchiveImport();
    }
} catch (error) {
    console.error("[dashboard] Authentication check failed:", error);
    authStatus.textContent = error instanceof Error
        ? `Unable to verify your session: ${error.message}`
        : "Unable to verify your session. Check the browser console.";
}
