import { signOut } from "./auth.js";

export function initializeSignOutButton(button, message) {
    if (!button || button.dataset.signOutInitialized === "true") {
        return;
    }

    button.dataset.signOutInitialized = "true";
    button.addEventListener("click", async () => {
        button.disabled = true;
        message.textContent = "Signing out...";
        try {
            await signOut();
            window.location.replace("./login.html");
        } catch (error) {
            message.textContent = "Unable to sign out. Please try again.";
            button.disabled = false;
        }
    });
}
