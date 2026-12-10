import { supabase } from "./supabase.js";

export async function listLinks() {
    try {
        const { data, error } = await supabase
            .from("links")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) {
            throw error;
        }

        return data || [];
    } catch (error) {
        console.error("[links] listLinks failed:", error.message, error);
        throw error;
    }
}

export async function addLink({ title, url, description, tags }) {
    try {
        const { data, error } = await supabase
            .from("links")
            .insert({ title, url, description, tags })
            .select("*")
            .single();

        if (error) {
            throw error;
        }

        return data;
    } catch (error) {
        console.error("[links] addLink failed:", error.message, error);
        throw error;
    }
}

export async function updateLink(linkId, { title, url, description, tags }) {
    try {
        const { data, error } = await supabase
            .from("links")
            .update({ title, url, description, tags })
            .eq("id", linkId)
            .select("*")
            .single();

        if (error) {
            throw error;
        }

        return data;
    } catch (error) {
        console.error("[links] updateLink failed:", error.message, error);
        throw error;
    }
}

export async function deleteLink(linkId) {
    try {
        const { data, error } = await supabase
            .from("links")
            .delete()
            .eq("id", linkId)
            .select("id")
            .single();

        if (error) {
            throw error;
        }

        return data;
    } catch (error) {
        console.error("[links] deleteLink failed:", error.message, error);
        throw error;
    }
}

export async function searchLinks(searchText) {
    const query = searchText.trim().toLowerCase();
    if (!query) {
        return [];
    }

    const linkRecords = await listLinks();
    return linkRecords.filter(link => [
        link.title,
        link.url,
        link.description,
        Array.isArray(link.tags) ? link.tags.join(" ") : link.tags
    ].filter(Boolean).join(" ").toLowerCase().includes(query));
}

export function initializeLinks() {
    const linkForm = document.querySelector("#links form");
    const linkName = document.getElementById("link-name");
    const linkUrl = document.getElementById("link-url");
    const linkDescription = document.getElementById("link-description");
    const linkCategory = document.getElementById("link-category");
    const linkList = document.getElementById("link-list");
    const linkMessage = document.getElementById("links-message");
    const submitButton = linkForm.querySelector('button[type="submit"]');
    const cancelButton = document.getElementById("cancel-link-edit");
    let editingLinkId = null;

    function showMessage(message) {
        linkMessage.textContent = message;
    }

    function safeHttpUrl(value) {
        try {
            const parsedUrl = new URL(value);
            return ["http:", "https:"].includes(parsedUrl.protocol)
                ? parsedUrl.href
                : null;
        } catch (error) {
            return null;
        }
    }

    function renderLinks(linkRecords) {
        const fragment = document.createDocumentFragment();

        if (linkRecords.length === 0) {
            const emptyMessage = document.createElement("p");
            emptyMessage.className = "empty-state";
            emptyMessage.textContent = "No saved links yet. Add your first link above.";
            linkList.replaceChildren(emptyMessage);
            return;
        }

        linkRecords.forEach(link => {
            const card = document.createElement("div");
            card.id = `link-record-${link.id}`;
            const heading = document.createElement("h4");
            const descriptionText = document.createElement("p");
            const tagsText = document.createElement("p");
            const website = document.createElement("a");
            const actions = document.createElement("div");
            const editButton = document.createElement("button");
            const deleteButton = document.createElement("button");
            const safeUrl = safeHttpUrl(link.url);

            heading.textContent = link.title;
            descriptionText.textContent = link.description || "No description";
            tagsText.textContent = `Tags: ${Array.isArray(link.tags) ? link.tags.join(", ") : link.tags || "None"}`;
            if (safeUrl) {
                website.textContent = "Visit Website";
                website.href = safeUrl;
                website.target = "_blank";
                website.rel = "noopener noreferrer";
            } else {
                website.textContent = "Invalid website URL";
                console.error("[links] Skipping unsafe or invalid URL for link:", link.id);
            }

            actions.className = "record-actions";
            editButton.type = "button";
            editButton.textContent = "Edit";
            deleteButton.type = "button";
            deleteButton.textContent = "Delete";

            editButton.addEventListener("click", function() {
                editingLinkId = link.id;
                linkName.value = link.title;
                linkUrl.value = link.url;
                linkDescription.value = link.description || "";
                linkCategory.value = Array.isArray(link.tags) ? link.tags[0] || "" : "";
                submitButton.textContent = "Update Link";
                cancelButton.hidden = false;
                showMessage("Editing link.");
                linkForm.scrollIntoView({ behavior: "smooth", block: "center" });
                linkName.focus();
            });

            deleteButton.addEventListener("click", async function() {
                if (!window.confirm(`Delete "${link.title}"?`)) {
                    return;
                }

                deleteButton.disabled = true;
                showMessage("Deleting link...");

                try {
                    await deleteLink(link.id);
                } catch (error) {
                    console.error("[links] Delete action failed:", error.message, error);
                    showMessage("Could not delete the link. Please try again.");
                    deleteButton.disabled = false;
                    return;
                }

                try {
                    await refreshLinks();
                    showMessage("Link deleted.");
                } catch (error) {
                    console.error("[links] Refresh after delete failed:", error.message, error);
                    showMessage("The link was deleted, but the list could not be refreshed.");
                } finally {
                    deleteButton.disabled = false;
                }
            });

            actions.append(editButton, deleteButton);
            card.append(heading, descriptionText, tagsText, website, actions);
            fragment.appendChild(card);
        });

        linkList.replaceChildren(fragment);
    }

    async function refreshLinks() {
        const linkRecords = await listLinks();
        renderLinks(linkRecords);
    }

    function resetEditor() {
        editingLinkId = null;
        linkForm.reset();
        submitButton.textContent = "Save Link";
        cancelButton.hidden = true;
    }

    linkForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const title = linkName.value.trim();
        const url = safeHttpUrl(linkUrl.value.trim());
        const description = linkDescription.value.trim();
        const category = linkCategory.value;

        if (!title || !category || !url) {
            showMessage("Enter a title, category, and valid HTTP or HTTPS website URL.");
            return;
        }

        submitButton.disabled = true;
        const wasEditing = Boolean(editingLinkId);
        showMessage(wasEditing ? "Updating link..." : "Saving link...");
        const linkData = { title, url, description, tags: [category] };

        try {
            try {
                if (wasEditing) {
                    await updateLink(editingLinkId, linkData);
                } else {
                    await addLink(linkData);
                }
            } catch (error) {
                console.error("[links] Save action failed:", error.message, error);
                showMessage(wasEditing
                    ? "Could not update the link. Please try again."
                    : "Could not save the link. Please try again.");
                return;
            }

            resetEditor();
            try {
                await refreshLinks();
                showMessage(wasEditing ? "Link updated." : "Link saved.");
            } catch (error) {
                console.error("[links] Refresh after save failed:", error.message, error);
                showMessage("The link was saved, but the list could not be refreshed.");
            }
        } finally {
            submitButton.disabled = false;
        }
    });

    cancelButton.addEventListener("click", function() {
        resetEditor();
        showMessage("Edit cancelled.");
    });

    linkList.textContent = "Loading links...";
    window.addEventListener("archive:records-imported", () => {
        refreshLinks().catch(error => {
            console.error("[links] Refresh after import failed:", error.message, error);
            showMessage("Imported records, but could not refresh links.");
        });
    });
    refreshLinks().catch(function(error) {
        console.error("[links] Initial load failed:", error.message, error);
        linkList.textContent = "Could not load links. Please try again.";
        showMessage("Could not load links. Check your connection and try again.");
    });
}
