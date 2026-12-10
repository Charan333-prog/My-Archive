import { requireAuth } from "./auth.js";
import { supabase } from "./supabase.js";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_FILE_TYPES = {
    pdf: ["application/pdf"],
    png: ["image/png"],
    jpg: ["image/jpeg"],
    jpeg: ["image/jpeg"],
    doc: ["application/msword"],
    docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
    txt: ["text/plain"]
};

export function parseTags(value) {
    return value.split(",").map(tag => tag.trim()).filter(Boolean);
}

export function validateArchiveFile(file) {
    if (!file) {
        return "Choose a file to upload.";
    }

    if (file.size > MAX_FILE_SIZE) {
        return "The file must be 10 MB or smaller.";
    }

    const extension = file.name.split(".").pop().toLowerCase();
    const acceptedMimeTypes = ALLOWED_FILE_TYPES[extension];
    if (!acceptedMimeTypes) {
        return "Allowed file types are PDF, PNG, JPG, DOC, DOCX, and TXT.";
    }

    if (file.type && !acceptedMimeTypes.includes(file.type)) {
        return "The selected file's type does not match its extension.";
    }

    return null;
}

export function makeSafeFileName(fileName) {
    const safeName = fileName
        .normalize("NFKD")
        .replace(/[^a-zA-Z0-9._-]/g, "_")
        .replace(/\.{2,}/g, ".")
        .replace(/^[._-]+/, "")
        .replace(/_+/g, "_");

    return safeName || "upload";
}

function getMimeType(file) {
    if (file.type) {
        return file.type;
    }

    const extension = file.name.split(".").pop().toLowerCase();
    return ALLOWED_FILE_TYPES[extension][0];
}

async function removeArchiveFile(filePath) {
    try {
        const { error } = await supabase.storage
            .from("archive")
            .remove([filePath]);

        if (error) {
            throw error;
        }
    } catch (error) {
        console.error("[archive-storage] File removal failed:", error.message, error);
        throw error;
    }
}

export async function createFileRecord(table, folder, fields, file) {
    const validationError = validateArchiveFile(file);
    if (validationError) {
        throw new Error(validationError);
    }

    const user = await requireAuth();
    if (!user) {
        throw new Error("Please sign in before uploading a file.");
    }

    const safeName = makeSafeFileName(file.name);
    const filePath = `${user.id}/${folder}/${crypto.randomUUID()}-${safeName}`;

    try {
        const { error } = await supabase.storage
            .from("archive")
            .upload(filePath, file, { contentType: file.type });

        if (error) {
            throw error;
        }
    } catch (error) {
        console.error(`[${table}] Storage upload failed:`, error.message, error);
        throw error;
    }

    try {
        const { data, error } = await supabase
            .from(table)
            .insert({
                ...fields,
                file_path: filePath,
                file_name: file.name,
                file_size: file.size,
                mime_type: getMimeType(file)
            })
            .select("*")
            .single();

        if (error) {
            throw error;
        }

        return data;
    } catch (error) {
        console.error(`[${table}] Row insert failed:`, error.message, error);

        try {
            await removeArchiveFile(filePath);
        } catch (cleanupError) {
            console.error(
                `[${table}] Uploaded file cleanup failed after row insert error:`,
                cleanupError.message,
                cleanupError
            );
        }

        throw error;
    }
}

export async function deleteFileRecord(table, recordId, filePath) {
    if (filePath) {
        await removeArchiveFile(filePath);
    }

    try {
        const { data, error } = await supabase
            .from(table)
            .delete()
            .eq("id", recordId)
            .select("id")
            .single();

        if (error) {
            throw error;
        }

        return data;
    } catch (error) {
        console.error(`[${table}] Row deletion failed after file removal:`, error.message, error);
        throw error;
    }
}

export async function createSignedFileUrl(filePath) {
    try {
        const { data, error } = await supabase.storage
            .from("archive")
            .createSignedUrl(filePath, 60);

        if (error) {
            throw error;
        }

        return data.signedUrl;
    } catch (error) {
        console.error("[archive-storage] Signed URL creation failed:", error.message, error);
        throw error;
    }
}
