
// ===================================
// 1. DASHBOARD COUNTERS
// ===================================

let certificateTotal = 0;
let documentTotal = 0;
let noteTotal = 0;
let linkTotal = 0;

const certificateCount = document.getElementById("certificate-count");
const documentCount = document.getElementById("document-count");
const noteCount = document.getElementById("note-count");
const linkCount = document.getElementById("link-count");

function updateDashboard() {
    certificateCount.textContent = certificateTotal;
    documentCount.textContent = documentTotal;
    noteCount.textContent = noteTotal;
    linkCount.textContent = linkTotal;
}


// ===================================
// 2. ARRAYS
// ===================================

let certificates = [];
let documents = [];
let notes = [];
let links = [];


// ===================================
// 3. CERTIFICATES
// ===================================

const certificateForm = document.querySelector("#certificates form");

const certificateName = document.getElementById("certificate-name");
const certificateIssuer = document.getElementById("certificate-issuer");
const certificateDate = document.getElementById("certificate-date");
const certificateFile = document.getElementById("certificate-file");

const certificateList = document.getElementById("certificate-list");

certificateForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const name = certificateName.value.trim();
    const issuer = certificateIssuer.value.trim();
    const date = certificateDate.value;
    const file = certificateFile.files[0];

    if (name === "" || issuer === "" || date === "") {
        alert("Please fill in all certificate fields.");
        return;
    }

    const certificateData = {
        name: name,
        issuer: issuer,
        date: date,
        file: file ? file.name : "No file uploaded"
    };

    certificates.push(certificateData);

    const certificate = document.createElement("div");

    const heading = document.createElement("h4");
    heading.textContent = name;

    const issuerText = document.createElement("p");
    issuerText.textContent = "Issued by: " + issuer;

    const dateText = document.createElement("p");
    dateText.textContent = "Date: " + date;

    const fileText = document.createElement("p");
    fileText.textContent = "File: " + certificateData.file;

    certificate.appendChild(heading);
    certificate.appendChild(issuerText);
    certificate.appendChild(dateText);
    certificate.appendChild(fileText);

    certificateList.appendChild(certificate);

    certificateTotal++;
    updateDashboard();

    certificateForm.reset();

});


// ===================================
// 4. DOCUMENTS
// ===================================

const documentForm = document.querySelector("#documents form");

const documentName = document.getElementById("document-name");
const documentCategory = document.getElementById("document-category");
const documentFile = document.getElementById("document-file");

const documentList = document.getElementById("document-list");

documentForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const name = documentName.value.trim();
    const category = documentCategory.value;
    const file = documentFile.files[0];

    if (name === "" || category === "") {
        alert("Please enter the document name and category.");
        return;
    }

    const documentData = {
        name: name,
        category: category,
        file: file ? file.name : "No file uploaded"
    };

    documents.push(documentData);

    const documentCard = document.createElement("div");

    const title = document.createElement("h4");
    title.textContent = name;

    const categoryText = document.createElement("p");
    categoryText.textContent = "Category: " + category;

    const fileText = document.createElement("p");
    fileText.textContent = "File: " + documentData.file;

    documentCard.appendChild(title);
    documentCard.appendChild(categoryText);
    documentCard.appendChild(fileText);

    documentList.appendChild(documentCard);

    documentTotal++;
    updateDashboard();

    documentForm.reset();

});


// ===================================
// 5. NOTES
// ===================================

const noteForm = document.querySelector("#notes form");

const noteTitle = document.getElementById("note-title");
const noteCategory = document.getElementById("note-category");
const noteContent = document.getElementById("note-content");

const noteList = document.getElementById("note-list");

noteForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const title = noteTitle.value.trim();
    const category = noteCategory.value;
    const content = noteContent.value.trim();

    if (title === "" || category === "" || content === "") {
        alert("Please fill in all note fields.");
        return;
    }

    const noteData = {
        title: title,
        category: category,
        content: content
    };

    notes.push(noteData);

    const noteCard = document.createElement("div");

    const heading = document.createElement("h4");
    heading.textContent = title;

    const categoryText = document.createElement("p");
    categoryText.textContent = "Category: " + category;

    const contentText = document.createElement("p");
    contentText.textContent = content;

    noteCard.appendChild(heading);
    noteCard.appendChild(categoryText);
    noteCard.appendChild(contentText);

    noteList.appendChild(noteCard);

    noteTotal++;
    updateDashboard();

    noteForm.reset();

});


// ===================================
// 6. IMPORTANT LINKS
// ===================================

const linkForm = document.querySelector("#links form");

const linkName = document.getElementById("link-name");
const linkUrl = document.getElementById("link-url");
const linkCategory = document.getElementById("link-category");

const linkList = document.getElementById("link-list");

linkForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const name = linkName.value.trim();
    const url = linkUrl.value.trim();
    const category = linkCategory.value;

    if (name === "" || url === "" || category === "") {
        alert("Please fill in all fields.");
        return;
    }

    const linkData = {
        name: name,
        url: url,
        category: category
    };

    links.push(linkData);

    const linkCard = document.createElement("div");

    const heading = document.createElement("h4");
    heading.textContent = name;

    const categoryText = document.createElement("p");
    categoryText.textContent = "Category: " + category;

    const website = document.createElement("a");
    website.textContent = "Visit Website";
    website.href = url;
    website.target = "_blank";
    website.rel = "noopener noreferrer";

    linkCard.appendChild(heading);
    linkCard.appendChild(categoryText);
    linkCard.appendChild(website);

    linkList.appendChild(linkCard);

    linkTotal++;
    updateDashboard();

    linkForm.reset();

});


// ===================================
// 7. SEARCH FEATURE
// ===================================

const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("archive-search");
const searchResults = document.getElementById("search-results");

searchForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const searchText = searchInput.value.trim().toLowerCase();

    searchResults.innerHTML = "";

    if (searchText === "") {
        searchResults.textContent = "Please enter something to search.";
        return;
    }

    let foundResults = 0;

    // Search certificates
    certificates.forEach(function(certificate) {

        const searchableText =
            certificate.name + " " +
            certificate.issuer + " " +
            certificate.date + " " +
            certificate.file;

        if (searchableText.toLowerCase().includes(searchText)) {

            displaySearchResult(
                "Certificate",
                certificate.name,
                "Issued by: " + certificate.issuer
            );

            foundResults++;
        }

    });


    // Search documents
    documents.forEach(function(document) {

        const searchableText =
            document.name + " " +
            document.category + " " +
            document.file;

        if (searchableText.toLowerCase().includes(searchText)) {

            displaySearchResult(
                "Document",
                document.name,
                "Category: " + document.category
            );

            foundResults++;
        }

    });


    // Search notes
    notes.forEach(function(note) {

        const searchableText =
            note.title + " " +
            note.category + " " +
            note.content;

        if (searchableText.toLowerCase().includes(searchText)) {

            displaySearchResult(
                "Note",
                note.title,
                "Category: " + note.category +
                " | Content: " + note.content
            );

            foundResults++;
        }

    });


    // Search links
    links.forEach(function(link) {

        const searchableText =
            link.name + " " +
            link.url + " " +
            link.category;

        if (searchableText.toLowerCase().includes(searchText)) {

            displaySearchResult(
                "Important Link",
                link.name,
                "Category: " + link.category
            );

            foundResults++;
        }

    });


    // No results message
    if (foundResults === 0) {
        searchResults.textContent = "No matching records found.";
    } else {
        const resultMessage = document.createElement("p");

        resultMessage.textContent =
            foundResults + " matching record(s) found.";

        searchResults.prepend(resultMessage);
    }

});


// ===================================
// 8. DISPLAY SEARCH RESULTS
// ===================================

function displaySearchResult(type, title, description) {

    const resultCard = document.createElement("div");

    const resultType = document.createElement("p");
    resultType.textContent = type;

    const resultTitle = document.createElement("h4");
    resultTitle.textContent = title;

    const resultDescription = document.createElement("p");
    resultDescription.textContent = description;

    resultCard.appendChild(resultType);
    resultCard.appendChild(resultTitle);
    resultCard.appendChild(resultDescription);

    searchResults.appendChild(resultCard);

}


// ===================================
// 9. INITIAL DASHBOARD UPDATE
// ===================================

updateDashboard();
