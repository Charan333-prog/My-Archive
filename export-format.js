function projectFields(record, fields) {
    return Object.fromEntries(fields.map(field => [field, record[field] ?? null]));
}

export function createArchiveExportPayload(records, exportedAt = new Date().toISOString()) {
    return {
        version: 1,
        exportedAt,
        notes: records.notes.map(note => projectFields(note, ["title", "content", "tags"])),
        links: records.links.map(link => projectFields(link, [
            "title",
            "url",
            "description",
            "tags"
        ])),
        documents: records.documents.map(document => projectFields(document, [
            "title",
            "description",
            "category",
            "tags",
            "file_name",
            "file_size",
            "mime_type"
        ])),
        certificates: records.certificates.map(certificate => projectFields(certificate, [
            "title",
            "issuer",
            "issue_date",
            "expiry_date",
            "credential_id",
            "tags",
            "file_name",
            "file_size",
            "mime_type"
        ]))
    };
}
