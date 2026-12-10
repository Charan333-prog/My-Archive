import { supabase } from "./supabase.js";
import {
    createFileRecord,
    createSignedFileUrl,
    deleteFileRecord,
    parseTags,
    validateArchiveFile
} from "./archive-storage.js";

export async function listCertificates() {
    try {
        const { data, error } = await supabase
            .from("certificates")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) {
            throw error;
        }

        return data;
    } catch (error) {
        console.error("[certificates] List failed:", error.message, error);
        throw error;
    }
}

export async function addCertificate(fields, file) {
    try {
        return await createFileRecord("certificates", "certificates", {
            ...fields,
            tags: fields.tags ?? []
        }, file);
    } catch (error) {
        console.error("[certificates] Create failed:", error.message, error);
        throw error;
    }
}

export async function importCertificateMetadata(fields) {
    try {
        const { data, error } = await supabase
            .from("certificates")
            .insert({
                title: fields.title,
                issuer: fields.issuer,
                issue_date: fields.issue_date,
                expiry_date: fields.expiry_date,
                credential_id: fields.credential_id,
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
        console.error("[certificates] Metadata import failed:", error.message, error);
        throw error;
    }
}

export async function updateCertificate(id, fields) {
    try {
        const { data, error } = await supabase
            .from("certificates")
            .update({
                title: fields.title,
                issuer: fields.issuer,
                issue_date: fields.issue_date,
                expiry_date: fields.expiry_date,
                credential_id: fields.credential_id,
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
        console.error("[certificates] Update failed:", error.message, error);
        throw error;
    }
}

export async function deleteCertificate(id, filePath) {
    try {
        return await deleteFileRecord("certificates", id, filePath);
    } catch (error) {
        console.error("[certificates] Delete failed:", error.message, error);
        throw error;
    }
}

export function searchCertificates(certificates, query) {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) {
        return certificates;
    }

    return certificates.filter(certificate => [
        certificate.title,
        certificate.issuer,
        certificate.issue_date,
        certificate.expiry_date,
        certificate.credential_id,
        certificate.file_name,
        ...(certificate.tags ?? [])
    ].some(value => String(value ?? "").toLowerCase().includes(normalizedQuery)));
}

export function initializeCertificates() {
    const form = document.getElementById("certificate-form");
    const titleInput = document.getElementById("certificate-name");
    const issuerInput = document.getElementById("certificate-issuer");
    const issueDateInput = document.getElementById("certificate-date");
    const expiryDateInput = document.getElementById("certificate-expiry-date");
    const credentialIdInput = document.getElementById("certificate-credential-id");
    const tagsInput = document.getElementById("certificate-tags");
    const fileInput = document.getElementById("certificate-file");
    const list = document.getElementById("certificate-list");
    const message = document.getElementById("certificates-message");
    const cancelButton = document.getElementById("cancel-certificate-edit");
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
        form.querySelector('button[type="submit"]').textContent = "Save Certificate";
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
            showMessage("Could not open the certificate. Please try again.", true);
            console.error("[certificates] Open file failed:", error.message, error);
        } finally {
            button.disabled = false;
        }
    }

    function render(records) {
        list.replaceChildren();

        if (records.length === 0) {
            list.append(makeTextElement(
                "p",
                "No certificates yet. Upload your first certificate above.",
                "empty-state"
            ));
            return;
        }

        records.forEach(record => {
            const card = document.createElement("article");
            card.id = `certificate-record-${record.id}`;
            card.className = "archive-record";
            card.append(makeTextElement("h4", record.title));
            card.append(makeTextElement("p", `Issued by: ${record.issuer}`));
            card.append(makeTextElement("p", `Issue date: ${record.issue_date}`));
            if (record.expiry_date) {
                card.append(makeTextElement("p", `Expiry date: ${record.expiry_date}`));
            }
            if (record.credential_id) {
                card.append(makeTextElement("p", `Credential ID: ${record.credential_id}`));
            }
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
                issuerInput.value = record.issuer ?? "";
                issueDateInput.value = record.issue_date ?? "";
                expiryDateInput.value = record.expiry_date ?? "";
                credentialIdInput.value = record.credential_id ?? "";
                tagsInput.value = (record.tags ?? []).join(", ");
                fileInput.value = "";
                fileInput.disabled = true;
                fileInput.required = false;
                cancelButton.hidden = false;
                form.querySelector('button[type="submit"]').textContent = "Update Certificate";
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
                    await deleteCertificate(record.id, record.file_path);
                } catch (error) {
                    showMessage("Could not delete the certificate. Please try again.", true);
                    console.error("[certificates] Delete action failed:", error.message, error);
                    deleteButton.disabled = false;
                    return;
                }
                deleteButton.disabled = false;
                showMessage("Certificate deleted.");
                await refresh().catch(error => {
                    console.error("[certificates] Refresh after delete failed:", error.message, error);
                });
            });

            actions.append(editButton, deleteButton);
            card.append(actions);
            list.append(card);
        });
    }

    async function refresh() {
        try {
            const records = await listCertificates();
            render(records);
            return records;
        } catch (error) {
            showMessage("Could not load certificates. Please try again.", true);
            console.error("[certificates] Refresh failed:", error.message, error);
            throw error;
        }
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();
        showMessage("");

        const selectedFile = fileInput.files[0];
        if (!editingId) {
            const validationError = validateArchiveFile(selectedFile);
            if (validationError) {
                showMessage(validationError, true);
                return;
            }
        }

        const fields = {
            title: titleInput.value.trim(),
            issuer: issuerInput.value.trim(),
            issue_date: issueDateInput.value,
            expiry_date: expiryDateInput.value || null,
            credential_id: credentialIdInput.value.trim() || null,
            tags: parseTags(tagsInput.value)
        };

        const submitButton = form.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        const wasEditing = Boolean(editingId);
        try {
            if (wasEditing) {
                await updateCertificate(editingId, fields);
            } else {
                await addCertificate(fields, selectedFile);
            }
        } catch (error) {
            showMessage(wasEditing
                ? "Could not update the certificate. Please check your connection and try again."
                : "Could not save the certificate. Please check your connection and try again.", true);
            console.error("[certificates] Save action failed:", error.message, error);
            submitButton.disabled = false;
            return;
        }

        resetForm();
        try {
            await refresh();
            showMessage(wasEditing ? "Certificate updated." : "Certificate uploaded.");
        } catch (error) {
            showMessage("The certificate was saved, but the list could not be refreshed.", true);
        } finally {
            submitButton.disabled = false;
        }
    });

    cancelButton?.addEventListener("click", () => {
        resetForm();
        showMessage("");
    });

    list.textContent = "Loading certificates...";
    window.addEventListener("archive:records-imported", () => {
        refresh().catch(error => {
            console.error("[certificates] Refresh after import failed:", error.message, error);
            showMessage("Imported records, but could not refresh certificates.", true);
        });
    });
    refresh().catch(error => {
        console.error("[certificates] Initial load failed:", error.message, error);
        list.textContent = "Could not load certificates. Please try again.";
    });
}

export async function searchCertificateRecords(query) {
    try {
        return searchCertificates(await listCertificates(), query);
    } catch (error) {
        console.error("[certificates] Search failed:", error.message, error);
        throw error;
    }
}
