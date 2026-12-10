export const IMPORT_TABLES = ["notes", "links", "documents", "certificates"];
const MAX_IMPORT_ITEMS = 1000;

function isRecord(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
}

function optionalString(value) {
    return value === undefined || value === null || typeof value === "string";
}

function optionalNonNegativeInteger(value) {
    return value === undefined || value === null
        || Number.isSafeInteger(value) && value >= 0;
}

function parseTags(value) {
    if (value === undefined || value === null) {
        return [];
    }

    return Array.isArray(value) && value.every(tag => typeof tag === "string")
        ? value
        : null;
}

function validDate(value, nullable = false) {
    if (nullable && (value === null || value === undefined || value === "")) {
        return true;
    }

    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const parsedDate = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsedDate.getTime())
        && parsedDate.toISOString().slice(0, 10) === value;
}

export function normalizeImportedRecord(table, value) {
    if (!isRecord(value)) {
        return null;
    }

    const tags = parseTags(value.tags);
    if (!tags) {
        return null;
    }

    if (table === "notes") {
        if (typeof value.title !== "string" || !value.title.trim()
            || typeof value.content !== "string" || !value.content.trim()) {
            return null;
        }
        return { title: value.title.trim(), content: value.content, tags };
    }

    if (table === "links") {
        if (typeof value.title !== "string" || !value.title.trim()
            || typeof value.url !== "string" || !value.url.trim()
            || !optionalString(value.description)) {
            return null;
        }

        try {
            const url = new URL(value.url);
            if (!["http:", "https:"].includes(url.protocol)) {
                return null;
            }
            return {
                title: value.title.trim(),
                url: url.href,
                description: value.description ?? "",
                tags
            };
        } catch {
            return null;
        }
    }

    if (table === "documents") {
        if (typeof value.title !== "string" || !value.title.trim()
            || typeof value.category !== "string" || !value.category.trim()
            || !optionalString(value.description)
            || !optionalString(value.file_name)
            || !optionalString(value.mime_type)
            || !optionalNonNegativeInteger(value.file_size)) {
            return null;
        }
        return {
            title: value.title.trim(),
            description: value.description ?? "",
            category: value.category,
            tags
        };
    }

    if (table === "certificates") {
        if (typeof value.title !== "string" || !value.title.trim()
            || typeof value.issuer !== "string" || !value.issuer.trim()
            || !validDate(value.issue_date)
            || !validDate(value.expiry_date, true)
            || !optionalString(value.credential_id)
            || !optionalString(value.file_name)
            || !optionalString(value.mime_type)
            || !optionalNonNegativeInteger(value.file_size)) {
            return null;
        }
        return {
            title: value.title.trim(),
            issuer: value.issuer.trim(),
            issue_date: value.issue_date,
            expiry_date: value.expiry_date || null,
            credential_id: value.credential_id ?? null,
            tags
        };
    }

    return null;
}

export function validateBackup(payload) {
    if (!isRecord(payload) || payload.version !== 1
        || typeof payload.exportedAt !== "string"
        || Number.isNaN(Date.parse(payload.exportedAt))) {
        throw new Error("This is not a supported My Archive backup file.");
    }

    for (const table of IMPORT_TABLES) {
        if (!Array.isArray(payload[table])) {
            throw new Error(`The backup is missing its ${table} list.`);
        }
    }

    const itemCount = IMPORT_TABLES.reduce((total, table) => total + payload[table].length, 0);
    if (itemCount > MAX_IMPORT_ITEMS) {
        throw new Error(`The backup exceeds the ${MAX_IMPORT_ITEMS}-item import limit.`);
    }

    return itemCount;
}
