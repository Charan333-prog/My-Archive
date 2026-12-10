import { initializeCertificates, listCertificates } from "./certificates.js";
import { initializeDocuments, listDocuments } from "./documents.js";
import { initializeLinks, listLinks } from "./links.js";
import { initializeNotes, listNotes } from "./notes.js";

function escapeSearchQuery(value) {
    return value.replace(/[.*+?^${}()|[\]\\%,]/g, "\\$&");
}

export function initializeArchive() {
    initializeCertificates();
    initializeDocuments();
    initializeLinks();
    initializeNotes();

    initializeGlobalSearch();
}

function initializeGlobalSearch() {
    const searchInput = document.getElementById("global-search-input");
    const resultsContainer = document.getElementById("global-search-results");
    if (!searchInput || !resultsContainer) {
        return;
    }

    let debounceTimer;
    let activeSearch = 0;

    searchInput.addEventListener("input", () => {
        window.clearTimeout(debounceTimer);
        const query = searchInput.value.trim();
        const searchId = ++activeSearch;
        resultsContainer.dataset.searchId = String(searchId);

        if (!query) {
            resultsContainer.textContent = "No results";
            return;
        }

        resultsContainer.textContent = "Searching...";
        debounceTimer = window.setTimeout(() => {
            runGlobalSearch(query, searchId, resultsContainer);
        }, 300);
    });
}

async function runGlobalSearch(query, searchId, resultsContainer) {
    const searchPattern = new RegExp(escapeSearchQuery(query), "i");
    const searches = [
        {
            label: "Notes",
            type: "note",
            load: listNotes,
            searchableValues: record => [record.title, record.content]
        },
        {
            label: "Links",
            type: "link",
            load: listLinks,
            searchableValues: record => [record.title, record.url, record.description]
        },
        {
            label: "Documents",
            type: "document",
            load: listDocuments,
            searchableValues: record => [record.title, record.description, ...(record.tags ?? [])]
        },
        {
            label: "Certificates",
            type: "certificate",
            load: listCertificates,
            searchableValues: record => [
                record.title,
                record.description,
                record.issuer,
                ...(record.tags ?? [])
            ]
        }
    ];
    const responses = await Promise.allSettled(searches.map(search => search.load()));
    if (searchId !== Number(resultsContainer.dataset.searchId)) {
        return;
    }

    const groups = [];
    let hadErrors = false;
    let count = 0;

    responses.forEach((response, index) => {
        const search = searches[index];
        if (response.status === "rejected") {
            hadErrors = true;
            console.error(`[search] ${search.label} query failed:`, response.reason);
            return;
        }

        const matchingRecords = response.value.filter(record =>
            search.searchableValues(record).some(value =>
                searchPattern.test(String(value ?? ""))
            )
        );
        if (matchingRecords.length === 0) {
            return;
        }

        count += matchingRecords.length;
        const group = document.createElement("section");
        group.className = "search-result-group";
        const heading = document.createElement("h4");
        heading.textContent = search.label;
        const resultList = document.createElement("ul");

        matchingRecords.forEach(record => {
            const item = document.createElement("li");
            const link = document.createElement("a");
            const targetId = `${search.type}-record-${record.id}`;
            link.href = `#${targetId}`;
            link.textContent = record.title || "Untitled";
            item.append(link);
            resultList.append(item);
        });

        group.append(heading, resultList);
        groups.push(group);
    });

    resultsContainer.replaceChildren(...groups);
    if (count === 0 && !hadErrors) {
        resultsContainer.textContent = "No results";
    } else if (hadErrors) {
        const status = document.createElement("p");
        status.className = "search-error";
        status.textContent = count
            ? "Some record types could not be searched."
            : "Could not search your archive. Please try again.";
        resultsContainer.prepend(status);
    }
}
