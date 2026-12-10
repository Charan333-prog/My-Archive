# My Archive

A lightweight, browser-based personal archive for certificates, documents, notes, and important links.

## Run locally

From the `My-Archive` folder, serve the project over HTTP. Don't open the files directly with `file://`:

```sh
cd /home/niggapeace/Documents/Projects/charan/My-Archive
python3 -m http.server 3001
```

Then visit `http://localhost:3001/`. Use `localhost` consistently (not `127.0.0.1` or `file://`) so the browser uses the same Supabase session-storage origin. If port 3001 is unavailable, choose a free port and update the Supabase URLs to match it.

## Supabase authentication

The login page uses the Supabase client in `supabase.js` for email/password and Google sign-in. In Supabase Authentication > URL Configuration, set the Site URL to `http://localhost:3001` and add `http://localhost:3001/**` to the allowed Redirect URLs. Configure the Google OAuth client ID and secret in the Supabase dashboard; never put the Google Client Secret or a Supabase secret/service-role key in browser code.

Email/password sign-in requires an existing Supabase user. This project does not include a sign-up page.

The profile icon in the archive header opens `profile.html`, which displays the signed-in user's account details.

## Archive data and files

Notes, links, documents, and certificates are stored in their Supabase tables; the dashboard uses exact table counts. User-owned document and certificate files are uploaded to the private `archive` bucket under the signed-in user's ID. Uploads are limited to 10 MiB and PDF, PNG, JPG, DOC, DOCX, and TXT files. Keep Row Level Security and the bucket's user-folder policies enabled. The browser sends only the anon/public key and relies on the user's Supabase session; it does not send `user_id`.

The certificate form uses the certificate columns in the supplied schema (`title`, `issuer`, dates, `credential_id`, and `tags`). That schema does not include `description` or `category` for certificates, so those fields are not written.

## Search and backups

The dashboard search checks the signed-in user's four record lists and groups matches by type. Backup export downloads version 1 JSON with an ISO export date and record metadata only; it excludes record IDs, ownership IDs, storage paths, and file contents. Import accepts that format, validates fields, skips invalid records, and limits a backup to 1,000 items. Imported documents and certificates are metadata-only rows with no attached file. The database must allow null file metadata for those rows.

## Manual checks

1. Sign in, create records in all four sections, then search for a title, note-content phrase, link URL, document tag, and certificate issuer. Confirm results are grouped by type and each result scrolls to its record. Try `%`, comma, and parentheses as literal search characters, then clear the field and confirm `No results`.
2. Select **Export Backup** and confirm the downloaded JSON has `version: 1`, `exportedAt`, and arrays for all four record types. Confirm there is no file content or storage path.
3. Import that export and confirm the summary reports counts. Confirm imported docs/certs show “Metadata only - no file attached.” Try malformed JSON, invalid record fields, and a backup with more than 1,000 entries.
4. On a phone-sized browser viewport, verify forms and buttons fit and remain usable. Confirm the user name/photo and sign-out appear on authenticated pages, and that sign-out returns to login.