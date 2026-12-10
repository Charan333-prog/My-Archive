import { listCertificates } from "./certificates.js";
import { listDocuments } from "./documents.js";
import { listLinks } from "./links.js";
import { listNotes } from "./notes.js";
import { createArchiveExportPayload } from "./export-format.js";

export async function buildArchiveExport(exportedAt = new Date().toISOString()) {
    const [notes, links, documents, certificates] = await Promise.all([
        listNotes(),
        listLinks(),
        listDocuments(),
        listCertificates()
    ]);

    return createArchiveExportPayload({ notes, links, documents, certificates }, exportedAt);
}

export async function downloadArchiveExport() {
    try {
        const payload = await buildArchiveExport();
        const file = new Blob([JSON.stringify(payload, null, 2)], {
            type: "application/json"
        });
        const objectUrl = URL.createObjectURL(file);
        const link = document.createElement("a");
        link.href = objectUrl;
        link.download = `my-archive-${new Date().toISOString().slice(0, 10)}.json`;
        link.hidden = true;
        document.body.append(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
        return payload;
    } catch (error) {
        console.error("[export] Archive export failed:", error.message, error);
        throw error;
    }
}

export function initializeArchiveExport() {
    const exportButton = document.getElementById("export-backup-button");
    const message = document.getElementById("backup-message");
    if (!exportButton || !message) {
        return;
    }

    exportButton.addEventListener("click", async () => {
        exportButton.disabled = true;
        message.textContent = "Preparing your archive export...";
        try {
            const payload = await downloadArchiveExport();
            const itemCount = payload.notes.length
                + payload.links.length
                + payload.documents.length
                + payload.certificates.length;
            message.textContent = `Export complete: ${itemCount} record(s) included.`;
        } catch (error) {
            message.textContent = "Could not export your archive. Please try again.";
        } finally {
            exportButton.disabled = false;
        }
    });
}
