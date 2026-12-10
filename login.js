import { supabase } from "./supabase.js";

const loginForm = document.getElementById("login-form");
const loginEmail = document.getElementById("login-email");
const loginPassword = document.getElementById("login-password");
const googleSignInButton = document.getElementById("google-sign-in");
const loginMessage = document.getElementById("login-message");
const loginButton = loginForm.querySelector('button[type="submit"]');

function setBusy(isBusy) {
    loginButton.disabled = isBusy;
    googleSignInButton.disabled = isBusy;
}

function showError(error, fallbackMessage) {
    loginMessage.textContent =
        error instanceof Error && error.message ? error.message : fallbackMessage;
}

loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();
    setBusy(true);
    loginMessage.textContent = "Signing in...";

    try {
        const { error } = await supabase.auth.signInWithPassword({
            email: loginEmail.value.trim(),
            password: loginPassword.value
        });

        if (error) {
            console.error("[login] signInWithPassword failed:", error.message, error);
            loginMessage.textContent = error.message;
            return;
        }

        window.location.replace("./index.html");
    } catch (error) {
        console.error("[login] signInWithPassword threw:", error);
        showError(error, "Unable to sign in. Please try again.");
    } finally {
        setBusy(false);
    }
});

googleSignInButton.addEventListener("click", async function() {
    setBusy(true);
    loginMessage.textContent = "Connecting to Google...";

    try {
        const { error } = await supabase.auth.signInWithOAuth({
            provider: "google",
            options: {
                redirectTo: new URL("./login.html", window.location.href).href
            }
        });

        if (error) {
            console.error("[login] signInWithOAuth failed:", error.message, error);
            loginMessage.textContent = error.message;
        }
    } catch (error) {
        console.error("[login] signInWithOAuth threw:", error);
        showError(error, "Unable to start Google sign-in. Please try again.");
    } finally {
        setBusy(false);
    }
});

async function redirectIfSignedIn() {
    try {
        console.log("[login] Checking session with getSession().");
        const { data, error } = await supabase.auth.getSession();

        if (error) {
            console.error("[login] getSession failed:", error.message, error);
            loginMessage.textContent = error.message;
            return;
        }

        if (data.session) {
            console.log("[login] Existing session found; redirecting to dashboard.");
            window.location.replace("./index.html");
            return;
        }

        console.info("[login] No existing session found.");
    } catch (error) {
        console.error("[login] getSession threw:", error);
        showError(error, "Unable to check your sign-in session. Please try again.");
    }
}

supabase.auth.onAuthStateChange(function(event, session) {
    console.log("[login] Auth state changed:", event);
    if (event === "SIGNED_IN" && session) {
        console.log("[login] SIGNED_IN received; redirecting to dashboard.");
        window.location.replace("./index.html");
    }
});

redirectIfSignedIn();
