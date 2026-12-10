import { supabase } from "./supabase.js";
import {
    createFileRecord,
    createSignedFileUrl,
    deleteFileRecord,
    parseTags,
    validateArchiveFile
} from "./archive-storage.js";

export async function listDocuments() {
    try {
        const { data, error } = await supabase
            .from("documents")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) {
            throw error;
        }

        return data;
    } catch (error) {
        console.error("[documents] List failed:", error.message, error);
        throw error;
    }
}

export async function addDocument(fields, file) {
    try {
        return await createFileRecord("documents", "documents", {
            ...fields,
            tags: fields.tags ?? []
        }, file);
    } catch (error) {
        console.error("[documents] Create failed:", error.message, error);
        throw error;
    }
}

export async function importDocumentMetadata(fields) {
    try {
        const { data, error } = await supabase
            .from("documents")
            .insert({
                title: fields.title,
                description: fields.description,
                category: fields.category,
                tags: fields.tags,
                file_path: null,
                file_name: null,
                file_size: null,
                mime_type: null
            })
            .select("*")
            .single();

        if (error) {
            throw error;
        }

        return data;
    } catch (error) {
        console.error("[documents] Metadata import failed:", error.message, error);
        throw error;
    }
}

export async function updateDocument(id, fields) {
    try {
        const { data, error } = await supabase
            .from("documents")
            .update({
                title: fields.title,
                description: fields.description,
                category: fields.category,
                tags: fields.tags
            })
            .eq("id", id)
            .select("*")
            .single();

        if (error) {
            throw error;
        }

        return data;
    } catch (error) {
        console.error("[documents] Update failed:", error.message, error);
        throw error;
    }
}

export async function deleteDocument(id, filePath) {
    try {
        return await deleteFileRecord("documents", id, filePath);
    } catch (error) {
        console.error("[documents] Delete failed:", error.message, error);
        throw error;
    }
}

export function searchDocuments(documents, query) {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) {
        return documents;
    }

    return documents.filter(document => [
        document.title,
        document.description,
        document.category,
        document.file_name,
        ...(document.tags ?? [])
    ].some(value => String(value ?? "").toLowerCase().includes(normalizedQuery)));
}

export function initializeDocuments() {
    const form = document.getElementById("document-form");
    const titleInput = document.getElementById("document-name");
    const descriptionInput = document.getElementById("document-description");
    const categoryInput = document.getElementById("document-category");
    const tagsInput = document.getElementById("document-tags");
    const fileInput = document.getElementById("document-file");
    const list = document.getElementById("document-list");
    const message = document.getElementById("documents-message");
    const cancelButton = document.getElementById("cancel-document-edit");
    let editingId = null;

    if (!form || !list || !message) {
        return;
    }

    function showMessage(text, isError = false) {
        message.textContent = text;
        message.classList.toggle("error", isError);
    }

    function resetForm() {
        editingId = null;
        form.reset();
        fileInput.disabled = false;
        fileInput.required = true;
        cancelButton.hidden = true;
        form.querySelector('button[type="submit"]').textContent = "Save Document";
    }

    function makeTextElement(tag, text, className = "") {
        const element = document.createElement(tag);
        element.textContent = text;
        if (className) {
            element.className = className;
        }
        return element;
    }

    async function openFile(record, button) {
        const popup = window.open("about:blank", "_blank");
        if (popup) {
            popup.opener = null;
        }

        button.disabled = true;
        try {
            const signedUrl = await createSignedFileUrl(record.file_path);
            if (popup) {
                popup.location.href = signedUrl;
            } else {
                window.location.assign(signedUrl);
            }
        } catch (error) {
            if (popup) {
                popup.close();
            }
            showMessage("Could not open the document. Please try again.", true);
            console.error("[documents] Open file failed:", error.message, error);
        } finally {
            button.disabled = false;
        }
    }

    function render(records) {
        list.replaceChildren();

        if (records.length === 0) {
            const emptyMessage = makeTextElement(
                "p",
                "No documents yet. Upload your first document above.",
                "empty-state"
            );
            list.append(emptyMessage);
            return;
        }

        records.forEach(record => {
            const card = document.createElement("article");
            card.id = `document-record-${record.id}`;
            card.className = "archive-record";
            card.append(makeTextElement("h4", record.title));
            if (record.description) {
                card.append(makeTextElement("p", record.description));
            }
            card.append(makeTextElement("p", `Category: ${record.category}`));
            if (record.tags?.length) {
                card.append(makeTextElement("p", `Tags: ${record.tags.join(", ")}`));
            }
            card.append(makeTextElement(
                "p",
                record.file_path
                    ? `File: ${record.file_name}`
                    : "Metadata only - no file attached."
            ));

            const actions = document.createElement("div");
            actions.className = "record-actions";
            if (record.file_path) {
                const openButton = makeTextElement("button", "View / Download");
                openButton.type = "button";
                openButton.addEventListener("click", () => openFile(record, openButton));
                actions.append(openButton);
            }

            const editButton = makeTextElement("button", "Edit");
            editButton.type = "button";
            editButton.addEventListener("click", () => {
                editingId = record.id;
                titleInput.value = record.title ?? "";
                descriptionInput.value = record.description ?? "";
                categoryInput.value = record.category ?? "";
                tagsInput.value = (record.tags ?? []).join(", ");
                fileInput.value = "";
                fileInput.disabled = true;
                fileInput.required = false;
                cancelButton.hidden = false;
                form.querySelector('button[type="submit"]').textContent = "Update Document";
                showMessage("File replacement is not available while editing metadata.");
                form.scrollIntoView({ behavior: "smooth", block: "start" });
            });

            const deleteButton = makeTextElement("button", "Delete");
            deleteButton.type = "button";
            deleteButton.addEventListener("click", async () => {
                if (!window.confirm(`Delete "${record.title}" and its file?`)) {
                    return;
                }

                deleteButton.disabled = true;
                try {
                    await deleteDocument(record.id, record.file_path);
                } catch (error) {
                    deleteButton.disabled = false;
                    showMessage("Could not delete the document. Please try again.", true);
                    console.error("[documents] Delete action failed:", error.message, error);
                    return;
                }

                deleteButton.disabled = false;
                showMessage("Document deleted.");
                await refresh().catch(error => {
                    console.error("[documents] Refresh after delete failed:", error.message, error);
                });
            });

            actions.append(editButton, deleteButton);
            card.append(actions);
            list.append(card);
        });
    }

    async function refresh() {
        try {
            const records = await listDocuments();
            render(records);
            return records;
        } catch (error) {
            showMessage("Could not load documents. Check your connection and try again.", true);
            console.error("[documents] Refresh failed:", error.message, error);
            throw error;
        }
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();
        showMessage("");

        const fields = {
            title: titleInput.value.trim(),
            description: descriptionInput.value.trim(),
            category: categoryInput.value,
            tags: parseTags(tagsInput.value)
        };

        const submitButton = form.querySelector('button[type="submit"]');
        const selectedFile = fileInput.files[0];
        if (!editingId) {
            const validationError = validateArchiveFile(selectedFile);
            if (validationError) {
                showMessage(validationError, true);
                return;
            }
        }

        submitButton.disabled = true;
        const wasEditing = Boolean(editingId);
        try {
            if (wasEditing) {
                await updateDocument(editingId, fields);
            } else {
                await addDocument(fields, selectedFile);
            }
        } catch (error) {
            showMessage(wasEditing
                ? "Could not update the document. Please check your connection and try again."
                : "Could not upload the document. Please check your connection and try again.", true);
            console.error("[documents] Save action failed:", error.message, error);
            submitButton.disabled = false;
            return;
        }

        resetForm();
        try {
            await refresh();
            showMessage(wasEditing ? "Document updated." : "Document uploaded.");
        } catch (error) {
            showMessage("The document was saved, but the list could not be refreshed.", true);
        } finally {
            submitButton.disabled = false;
        }
    });

    cancelButton?.addEventListener("click", () => {
        resetForm();
        showMessage("");
    });

    list.textContent = "Loading documents...";
    window.addEventListener("archive:records-imported", () => {
        refresh().catch(error => {
            console.error("[documents] Refresh after import failed:", error.message, error);
            showMessage("Imported records, but could not refresh documents.", true);
        });
    });
    refresh().catch(error => {
        console.error("[documents] Initial load failed:", error.message, error);
        list.textContent = "Could not load documents. Please try again.";
    });
}

export async function searchDocumentRecords(query) {
    try {
        return searchDocuments(await listDocuments(), query);
    } catch (error) {
        console.error("[documents] Search failed:", error.message, error);
        throw error;
    }
}
