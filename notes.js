import { supabase } from "./supabase.js";

export async function listNotes() {
    try {
        const { data, error } = await supabase
            .from("notes")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) {
            throw error;
        }

        return data || [];
    } catch (error) {
        console.error("[notes] listNotes failed:", error.message, error);
        throw error;
    }
}

export async function addNote({ title, content, tags }) {
    try {
        const { data, error } = await supabase
            .from("notes")
            .insert({ title, content, tags })
            .select("*")
            .single();

        if (error) {
            throw error;
        }

        return data;
    } catch (error) {
        console.error("[notes] addNote failed:", error.message, error);
        throw error;
    }
}

export async function updateNote(noteId, { title, content, tags }) {
    try {
        const { data, error } = await supabase
            .from("notes")
            .update({ title, content, tags })
            .eq("id", noteId)
            .select("*")
            .single();

        if (error) {
            throw error;
        }

        return data;
    } catch (error) {
        console.error("[notes] updateNote failed:", error.message, error);
        throw error;
    }
}

export async function deleteNote(noteId) {
    try {
        const { data, error } = await supabase
            .from("notes")
            .delete()
            .eq("id", noteId)
            .select("id")
            .single();

        if (error) {
            throw error;
        }

        return data;
    } catch (error) {
        console.error("[notes] deleteNote failed:", error.message, error);
        throw error;
    }
}

export async function searchNotes(searchText) {
    const query = searchText.trim().toLowerCase();
    if (!query) {
        return [];
    }

    const noteRecords = await listNotes();
    return noteRecords.filter(note => {
        const searchableText = [
            note.title,
            note.content,
            Array.isArray(note.tags) ? note.tags.join(" ") : note.tags
        ].filter(Boolean).join(" ").toLowerCase();

        return searchableText.includes(query);
    });
}

export function initializeNotes() {
    const noteForm = document.querySelector("#notes form");
    const noteTitle = document.getElementById("note-title");
    const noteCategory = document.getElementById("note-category");
    const noteContent = document.getElementById("note-content");
    const noteList = document.getElementById("note-list");
    const noteMessage = document.getElementById("notes-message");
    const submitButton = noteForm.querySelector('button[type="submit"]');
    const cancelButton = document.getElementById("cancel-note-edit");
    let editingNoteId = null;

    function showMessage(message) {
        noteMessage.textContent = message;
    }

    function renderNotes(noteRecords) {
        const fragment = document.createDocumentFragment();

        if (noteRecords.length === 0) {
            const emptyMessage = document.createElement("p");
            emptyMessage.className = "empty-state";
            emptyMessage.textContent = "No notes yet. Add your first note above.";
            noteList.replaceChildren(emptyMessage);
            return;
        }

        noteRecords.forEach(note => {
            const card = document.createElement("div");
            card.id = `note-record-${note.id}`;
            const heading = document.createElement("h4");
            const tagsText = document.createElement("p");
            const contentText = document.createElement("p");
            const actions = document.createElement("div");
            const editButton = document.createElement("button");
            const deleteButton = document.createElement("button");

            heading.textContent = note.title;
            tagsText.textContent = `Tags: ${Array.isArray(note.tags) ? note.tags.join(", ") : note.tags || "None"}`;
            contentText.textContent = note.content;
            actions.className = "record-actions";
            editButton.type = "button";
            editButton.textContent = "Edit";
            deleteButton.type = "button";
            deleteButton.textContent = "Delete";

            editButton.addEventListener("click", function() {
                editingNoteId = note.id;
                noteTitle.value = note.title;
                noteCategory.value = Array.isArray(note.tags) ? note.tags[0] || "" : "";
                noteContent.value = note.content;
                submitButton.textContent = "Update Note";
                cancelButton.hidden = false;
                showMessage("Editing note.");
                noteForm.scrollIntoView({ behavior: "smooth", block: "center" });
                noteTitle.focus();
            });

            deleteButton.addEventListener("click", async function() {
                if (!window.confirm(`Delete "${note.title}"?`)) {
                    return;
                }

                deleteButton.disabled = true;
                showMessage("Deleting note...");

                try {
                    await deleteNote(note.id);
                } catch (error) {
                    console.error("[notes] Delete action failed:", error.message, error);
                    showMessage("Could not delete the note. Please try again.");
                    deleteButton.disabled = false;
                    return;
                }

                try {
                    await refreshNotes();
                    showMessage("Note deleted.");
                } catch (error) {
                    console.error("[notes] Refresh after delete failed:", error.message, error);
                    showMessage("The note was deleted, but the list could not be refreshed.");
                } finally {
                    deleteButton.disabled = false;
                }
            });

            actions.append(editButton, deleteButton);
            card.append(heading, tagsText, contentText, actions);
            fragment.appendChild(card);
        });

        noteList.replaceChildren(fragment);
    }

    async function refreshNotes() {
        const noteRecords = await listNotes();
        renderNotes(noteRecords);
    }

    function resetEditor() {
        editingNoteId = null;
        noteForm.reset();
        submitButton.textContent = "Save Note";
        cancelButton.hidden = true;
    }

    noteForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const title = noteTitle.value.trim();
        const category = noteCategory.value;
        const content = noteContent.value.trim();

        if (!title || !category || !content) {
            showMessage("Please fill in all note fields.");
            return;
        }

        const noteData = { title, content, tags: [category] };
        submitButton.disabled = true;
        const wasEditing = Boolean(editingNoteId);
        showMessage(wasEditing ? "Updating note..." : "Saving note...");

        try {
            try {
                if (wasEditing) {
                    await updateNote(editingNoteId, noteData);
                } else {
                    await addNote(noteData);
                }
            } catch (error) {
                console.error("[notes] Save action failed:", error.message, error);
                showMessage(wasEditing
                    ? "Could not update the note. Please try again."
                    : "Could not save the note. Please try again.");
                return;
            }

            resetEditor();
            try {
                await refreshNotes();
                showMessage(wasEditing ? "Note updated." : "Note saved.");
            } catch (error) {
                console.error("[notes] Refresh after save failed:", error.message, error);
                showMessage("The note was saved, but the list could not be refreshed.");
            }
        } finally {
            submitButton.disabled = false;
        }
    });

    cancelButton.addEventListener("click", function() {
        resetEditor();
        showMessage("Edit cancelled.");
    });

    noteList.textContent = "Loading notes...";
    window.addEventListener("archive:records-imported", () => {
        refreshNotes().catch(error => {
            console.error("[notes] Refresh after import failed:", error.message, error);
            showMessage("Imported records, but could not refresh notes.");
        });
    });
    refreshNotes().catch(function(error) {
        console.error("[notes] Initial load failed:", error.message, error);
        noteList.textContent = "Could not load notes. Please try again.";
        showMessage("Could not load notes. Check your connection and try again.");
    });
}
