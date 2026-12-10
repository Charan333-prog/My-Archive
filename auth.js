import { supabase } from "./supabase.js";

export async function requireAuth() {
    console.log("[auth] Checking session with getSession().");

    let result;
    try {
        result = await supabase.auth.getSession();
    } catch (error) {
        console.error("[auth] getSession threw:", error);
        throw error;
    }

    const { data, error } = result;
    if (error) {
        console.error("[auth] getSession failed:", error.message, error);
        throw error;
    }

    if (!data.session) {
        console.info("[auth] No active session; redirecting to login.html.");
        window.location.replace("./login.html");
        return null;
    }

    console.log("[auth] Active session found for user:", data.session.user.id);
    return data.session.user;
}

export async function signOut() {
    try {
        const { error } = await supabase.auth.signOut();
        if (error) {
            throw error;
        }
    } catch (error) {
        console.error("[auth] signOut failed:", error.message, error);
        throw error;
    }
}
