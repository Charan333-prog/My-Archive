import { supabase } from "./supabase.js";

const COUNTERS = [
    ["certificates", "certificate-count"],
    ["documents", "document-count"],
    ["notes", "note-count"],
    ["links", "link-count"]
];

export async function initializeDashboard() {
    const results = await Promise.all([
        ...COUNTERS.map(([table, elementId]) => loadCount(table, elementId)),
        loadProfile()
    ]);
    const status = document.getElementById("dashboard-status");
    if (status) {
        status.textContent = results.slice(0, COUNTERS.length).some(result => result === false)
            ? "Some totals could not be loaded. Refresh the page to try again."
            : "";
    }
}

async function loadCount(table, elementId) {
    const counter = document.getElementById(elementId);
    if (!counter) {
        return true;
    }

    counter.textContent = "Loading...";
    try {
        const { count, error } = await supabase
            .from(table)
            .select("*", { count: "exact", head: true });

        if (error) {
            throw error;
        }

        counter.textContent = String(count ?? 0);
        return true;
    } catch (error) {
        counter.textContent = "—";
        console.error(`[dashboard] ${table} count query failed:`, error.message, error);
        return false;
    }
}

async function loadProfile() {
    const nameElement = document.getElementById("dashboard-user-name");
    const avatarElement = document.getElementById("dashboard-avatar");
    const welcomeElement = document.getElementById("dashboard-welcome");

    console.log("[dashboard] Getting authenticated user with getUser().");
    let user;
    try {
        const { data, error } = await supabase.auth.getUser();
        if (error) {
            throw error;
        }
        user = data.user;
        if (!user) {
            throw new Error("Supabase returned no authenticated user.");
        }
        console.log("[dashboard] getUser succeeded for:", user.id);
    } catch (error) {
        console.error("[dashboard] getUser failed:", error.message, error);
        nameElement.textContent = "Profile unavailable";
        welcomeElement.textContent = "Welcome to My Archive";
        return;
    }

    console.log("[dashboard] Fetching profile row for:", user.id);
    try {
        const { data: profile, error } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", user.id)
            .single();

        if (error) {
            throw error;
        }

        const displayName = profile.full_name?.trim()
            || user.user_metadata?.full_name
            || user.email
            || "My Archive";
        nameElement.textContent = displayName;
        welcomeElement.textContent = `Welcome, ${displayName}!`;

        if (profile.avatar_url) {
            try {
                const avatarUrl = new URL(profile.avatar_url, window.location.origin);
                if (avatarUrl.protocol !== "https:" && avatarUrl.origin !== window.location.origin) {
                    throw new Error("Avatar URL must use HTTPS or this site's origin.");
                }

                avatarElement.src = avatarUrl.href;
                avatarElement.alt = `Profile photo for ${displayName}`;
                avatarElement.hidden = false;
                avatarElement.addEventListener("error", () => {
                    avatarElement.hidden = true;
                    console.error("[dashboard] Profile avatar could not be loaded.");
                }, { once: true });
            } catch (error) {
                console.error("[dashboard] Invalid profile avatar URL:", error.message, error);
            }
        }

        console.log("[dashboard] Profile loaded successfully.");
    } catch (error) {
        console.error("[dashboard] Profiles fetch failed:", error.message, error);
        nameElement.textContent = "Profile unavailable";
        welcomeElement.textContent = "Welcome to My Archive";
    }
}
