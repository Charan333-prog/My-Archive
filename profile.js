import { requireAuth } from "./auth.js";
import { initializeSignOutButton } from "./account-ui.js";
import { supabase } from "./supabase.js";

const profileAvatar = document.getElementById("profile-avatar");
const profilePhoto = document.getElementById("profile-photo");
const profileName = document.getElementById("profile-name");
const profileEmail = document.getElementById("profile-email");
const profileProvider = document.getElementById("profile-provider");
const profileCreated = document.getElementById("profile-created");
const profileMessage = document.getElementById("profile-message");
const signOutButton = document.getElementById("sign-out-button");
initializeSignOutButton(signOutButton, profileMessage);

function showError(error, fallbackMessage) {
    profileMessage.textContent =
        error instanceof Error && error.message ? error.message : fallbackMessage;
}

function displayAvatar(avatarUrl) {
    if (typeof avatarUrl !== "string" || !avatarUrl.trim()) {
        console.info("[profile] No profiles.avatar_url is set.");
        return;
    }

    let parsedAvatarUrl;
    try {
        parsedAvatarUrl = new URL(avatarUrl, window.location.href);
    } catch (error) {
        console.error("[profile] Invalid profiles.avatar_url:", error);
        return;
    }

    if (!["http:", "https:"].includes(parsedAvatarUrl.protocol)) {
        console.error(
            "[profile] profiles.avatar_url must use HTTP or HTTPS:",
            parsedAvatarUrl.protocol
        );
        return;
    }

    profilePhoto.src = parsedAvatarUrl.href;
    profilePhoto.hidden = false;
    profileAvatar.hidden = true;
}

async function loadProfile() {
    try {
        const sessionUser = await requireAuth();
        if (!sessionUser) {
            return;
        }

        console.log("[profile] Calling supabase.auth.getUser().");
        const { data, error } = await supabase.auth.getUser();

        if (error) {
            console.error("[profile] getUser failed:", error.message, error);
            showError(error, "Unable to load your profile.");
            return;
        }

        if (!data.user) {
            const errorMessage = "getUser returned no user for an active session.";
            console.error(`[profile] ${errorMessage}`);
            profileMessage.textContent = errorMessage;
            return;
        }

        const user = data.user;
        console.log("[profile] getUser succeeded for user:", user.id);
        console.log("[profile] Fetching profiles row for user:", user.id);

        const { data: profile, error: profileError } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", user.id)
            .single();

        if (profileError) {
            console.error(
                "[profile] profiles fetch failed:",
                profileError.message,
                profileError
            );
            showError(profileError, "Unable to load your profile record.");
            return;
        }

        if (!profile) {
            const errorMessage = "The profiles query returned no profile row.";
            console.error(`[profile] ${errorMessage}`);
            profileMessage.textContent = errorMessage;
            return;
        }

        const fullName = typeof profile.full_name === "string" && profile.full_name.trim()
            ? profile.full_name.trim()
            : user.email || "My Archive user";
        const createdAt = new Date(user.created_at);

        profileName.textContent = fullName;
        profileAvatar.textContent = fullName.charAt(0).toUpperCase() || "?";
        profileEmail.textContent = user.email || "Not available";
        profileProvider.textContent = user.app_metadata?.provider || "Not available";
        profileCreated.textContent = Number.isNaN(createdAt.getTime())
            ? "Not available"
            : createdAt.toLocaleDateString();
        profileMessage.textContent = "";
        signOutButton.hidden = false;
        displayAvatar(profile.avatar_url);
    } catch (error) {
        console.error("[profile] Profile loading failed:", error);
        showError(error, "Unable to load your profile. Please try again.");
    }
}

profilePhoto.addEventListener("error", function() {
    console.error("[profile] Failed to load the profiles.avatar_url image.");
    profilePhoto.hidden = true;
    profileAvatar.hidden = false;
});

loadProfile();
