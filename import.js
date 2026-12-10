import { requireAuth } from "./auth.js";
import { importCertificateMetadata } from "./certificates.js";
import { importDocumentMetadata } from "./documents.js";
import { addLink } from "./links.js";
import { addNote } from "./notes.js";
import { IMPORT_TABLES, normalizeImportedRecord, validateBackup } from "./import-validation.js";

const IMPORTERS = {
    notes: addNote,
    links: addLink,
    documents: importDocumentMetadata,
    certificates: importCertificateMetadata
};

export async function importArchiveBackup(file, onProgress = () => {}) {
    if (!file) {
        throw new Error("Choose a JSON backup file to import.");
    }

    const user = await requireAuth();
    if (!user) {
        throw new Error("Please sign in before importing a backup.");
    }

    let payload;
    try {
        payload = JSON.parse(await file.text());
    } catch (error) {
        console.error("[import] Backup JSON parsing failed:", error.message, error);
        throw new Error("The selected file is not valid JSON.");
    }

    const total = validateBackup(payload);
    const summary = { imported: 0, skipped: 0, errors: 0, total };

    for (const table of IMPORT_TABLES) {
        for (const [index, rawRecord] of payload[table].entries()) {
            const record = normalizeImportedRecord(table, rawRecord);
            if (!record) {
                summary.skipped++;
                onProgress(summary);
                continue;
            }

            try {
                await IMPORTERS[table](record);
                summary.imported++;
            } catch (error) {
                summary.errors++;
                console.error(`[import] ${table} item ${index + 1} failed:`, error.message, error);
            }
            onProgress(summary);
        }
    }

    return summary;
}

export function initializeArchiveImport() {
    const input = document.getElementById("backup-file");
    const importButton = document.getElementById("import-backup-button");
    const message = document.getElementById("backup-message");
    if (!input || !importButton || !message) {
        return;
    }

    importButton.addEventListener("click", async () => {
        importButton.disabled = true;
        try {
            const summary = await importArchiveBackup(input.files[0], progress => {
                message.textContent = `Importing... ${progress.imported} imported, ${progress.skipped} skipped, ${progress.errors} errors.`;
            });
            if (summary.imported > 0) {
                window.dispatchEvent(new Event("archive:records-imported"));
            }
            message.textContent = `Import complete: ${summary.imported} imported, ${summary.skipped} skipped, ${summary.errors} errors. Documents and certificates were imported as metadata only; no files were uploaded.`;
            input.value = "";
        } catch (error) {
            console.error("[import] Archive import failed:", error.message, error);
            message.textContent = error.message || "Could not import this backup. Please check the file and try again.";
        } finally {
            importButton.disabled = false;
        }
    });
}
