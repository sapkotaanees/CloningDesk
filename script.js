
// ==========================================================
// CloningDesk v0.2.1
// Multiple Document Workspace
// Developed by Anish Sapkota
// ==========================================================

const $ = id => document.getElementById(id);

const storageKey = "CloningDesk-v01";

let library = [];
let documents = [];
let activeId = null;

// ==========================================================
// 1. IUPAC DEFINITIONS
// ==========================================================

const nucleotideCodes = {
    A: "A",
    T: "T",
    G: "G",
    C: "C",
    R: "AG",
    Y: "CT",
    S: "GC",
    W: "AT",
    K: "GT",
    M: "AC",
    B: "CGT",
    D: "AGT",
    H: "ACT",
    V: "ACG",
    N: "ATGC"
};

const nucleotideColors = {
    A: "#16a34a",
    T: "#dc2626",
    G: "#d97706",
    C: "#2563eb",
    R: "#9333ea",
    Y: "#db2777",
    S: "#0891b2",
    W: "#a16207",
    K: "#7c3aed",
    M: "#be185d",
    B: "#475569",
    D: "#475569",
    H: "#475569",
    V: "#475569",
    N: "#94a3b8"
};

// ==========================================================
// 2. GENERAL HELPERS
// ==========================================================

function status(message, error = false) {
    $("status").textContent = message;
    $("status").style.color =
        error ? "#fca5a5" : "#ffffff";
}

function cleanDNA(value) {
    return value
        .toUpperCase()
        .replace(/[^ATGCRYSWKMBDHVN]/g, "");
}

function getSequence() {
    return cleanDNA($("sequence").value);
}

function validSequence(seq) {
    return /^[ATGCRYSWKMBDHVN]*$/.test(seq);
}

function activeDocument() {
    return documents.find(
        doc => doc.id === activeId
    );
}

function newId() {
    return crypto.randomUUID();
}

// ==========================================================
// 3. WORKSPACE STYLING
// ==========================================================

const workspaceStyle = document.createElement("style");

workspaceStyle.textContent = `
    #documentTabs {
        display: flex;
        align-items: stretch;
        flex-shrink: 0;
        overflow-x: auto;
        background: #dce4ec;
        border-bottom: 1px solid #cbd5e1;
        min-height: 36px;
    }

    .document-tab {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 0 8px;
        border-right: 1px solid #cbd5e1;
        border-top: 3px solid transparent;
        min-width: 100px;
        max-width: 240px;
        flex-shrink: 0;
    }

    .document-tab.active {
        background: white;
        border-top-color: #0d9488;
    }

    .document-label {
        background: transparent;
        border: none;
        padding: 8px 3px;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        text-align: left;
        flex: 1;
    }

    .document-close {
        background: transparent;
        border: none;
        padding: 3px 6px;
        font-size: 16px;
        color: #64748b;
    }

    .document-close:hover {
        background: #fee2e2;
        color: #dc2626;
    }

    .document-add {
        border: none;
        background: transparent;
        font-size: 20px;
        padding: 3px 12px;
    }

    #sequenceViewer {
        background: #f8fafc;
        border: 1px solid #b8c5d1;
        border-radius: 6px;
        padding: 15px;
        min-height: 100px;
        overflow: auto;
        font-family: Consolas, monospace;
        font-size: 14px;
        line-height: 2;
        user-select: text;
    }

    .sequence-row {
        display: flex;
        gap: 20px;
        white-space: pre;
        width: max-content;
    }

    .sequence-position {
        min-width: 65px;
        text-align: right;
        color: #64748b;
        user-select: none;
    }

    #sequenceModeToolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        margin: 10px 0;
    }

    #sequenceModeToolbar button.selected {
        background: #0d9488;
        color: white;
        border-color: #0d9488;
    }

    #sequenceList button.current-document {
        background: #cce8e5;
        color: #153447;
        font-weight: bold;
    }

    #status.status-error {
        color: #fca5a5 !important;
    }

    button:disabled {
        opacity: 0.5;
        cursor: default;
    }
`;

document.head.append(workspaceStyle);

// ==========================================================
// 4. CREATE DOCUMENT TAB BAR
// ==========================================================

const documentTabs = document.createElement("div");

documentTabs.id = "documentTabs";

document.querySelector(".document-header")
    .before(documentTabs);

// ==========================================================
// 5. CREATE SEQUENCE VIEW AND EDIT CONTROLS
// ==========================================================

const editor = $("sequence");

const modeToolbar = document.createElement("div");
modeToolbar.id = "sequenceModeToolbar";

const viewButton = document.createElement("button");
viewButton.textContent = "View nucleotides";

const editButton = document.createElement("button");
editButton.textContent = "Edit nucleotides";

const copyButton = document.createElement("button");
copyButton.textContent = "Copy sequence";

modeToolbar.append(
    viewButton,
    editButton,
    copyButton
);

editor.before(modeToolbar);

const viewer = document.createElement("div");
viewer.id = "sequenceViewer";

editor.after(viewer);

// ==========================================================
// 6. DOCUMENT MANAGEMENT
// ==========================================================

function createDocument(record = null) {

    const doc = {
        id: record ? record.id : newId(),

        name: record
            ? record.name
            : "Untitled DNA",

        sequence: record
            ? record.sequence
            : "",

        topology: record
            ? record.topology
            : "Circular",

        mode: record ? "View" : "Edit",

        workspaceTab: "sequence",

        dirty: false
    };

    documents.push(doc);

    return doc;
}

function captureDocument() {

    const doc = activeDocument();

    if (!doc) return;

    const name = $("sequenceName").value;
    const sequence = getSequence();
    const topology = $("topology").value;

    if (
        doc.name !== name ||
        doc.sequence !== sequence ||
        doc.topology !== topology
    ) {
        doc.dirty = true;
    }

    doc.name = name;
    doc.sequence = sequence;
    doc.topology = topology;

    const currentTab = document.querySelector(
        ".tabs button.active"
    );

    if (currentTab) {
        doc.workspaceTab = currentTab.dataset.tab;
    }
}

function activateDocument(id) {

    captureDocument();

    const doc = documents.find(
        item => item.id === id
    );

    if (!doc) return;

    activeId = id;

    $("sequenceName").value = doc.name;
    editor.value = doc.sequence;
    $("topology").value = doc.topology;

    setMode(doc.mode, false);

    if (typeof showTab === "function") {
        showTab(doc.workspaceTab);
    }

    analyze();
    renderDocumentTabs();
    renderLibrary();
    updateControls();
}

function newSequence() {

    captureDocument();

    const doc = createDocument();

    activateDocument(doc.id);

    status("New DNA document.");

    editor.focus();
}

function openSavedSequence(record) {

    const existing = documents.find(
        doc => doc.id === record.id
    );

    if (existing) {
        activateDocument(existing.id);
        return;
    }

    const doc = createDocument(record);

    activateDocument(doc.id);

    status("Opened " + doc.name);
}

function closeDocument(id) {

    captureDocument();

    const index = documents.findIndex(
        doc => doc.id === id
    );

    if (index === -1) return;

    const doc = documents[index];

    if (doc.dirty) {

        const confirmed = window.confirm(
            '"' + doc.name + '"' +
            " has unsaved changes.\n\n" +
            "Close without saving?"
        );

        if (!confirmed) return;
    }

    documents.splice(index, 1);

    if (activeId === id) {

        activeId = null;

        if (documents.length) {

            const next = documents[
                Math.min(index, documents.length - 1)
            ];

            activateDocument(next.id);

        } else {

            clearWorkspace();
        }
    }

    renderDocumentTabs();
    renderLibrary();

    status("Document closed.");
}

function clearWorkspace() {

    activeId = null;

    $("sequenceName").value = "";
    editor.value = "";
    $("topology").value = "Circular";

    viewer.replaceChildren();
    viewer.textContent = "No open DNA document.";

    editor.style.display = "none";
    viewer.style.display = "block";

    viewButton.classList.remove("selected");
    editButton.classList.remove("selected");

    analyze();
    updateControls();
}

function updateControls() {

    const disabled = !activeDocument();

    [
        $("sequenceName"),
        $("topology"),
        $("saveBtn"),
        $("exportBtn"),
        viewButton,
        editButton,
        copyButton,
        editor
    ].forEach(element => {
        element.disabled = disabled;
    });
}

// ==========================================================
// 7. RENDER DOCUMENT TABS
// ==========================================================

function renderDocumentTabs() {

    documentTabs.replaceChildren();

    for (const doc of documents) {

        const tab = document.createElement("div");

        tab.className = "document-tab";

        if (doc.id === activeId) {
            tab.classList.add("active");
        }

        const label = document.createElement("button");

        label.className = "document-label";

        label.textContent =
            (doc.dirty ? "● " : "") +
            (doc.name || "Untitled DNA");

        label.title = doc.name || "Untitled DNA";

        label.onclick = () => {
            activateDocument(doc.id);
        };

        const close = document.createElement("button");

        close.className = "document-close";
        close.textContent = "×";
        close.title = "Close document";

        close.onclick = () => {
            closeDocument(doc.id);
        };

        tab.append(label, close);
        documentTabs.append(tab);
    }

    const add = document.createElement("button");

    add.className = "document-add";
    add.textContent = "+";
    add.title = "New DNA document";

    add.onclick = newSequence;

    documentTabs.append(add);
}

function documentChanged() {

    const doc = activeDocument();

    if (!doc) return;

    doc.name = $("sequenceName").value;
    doc.sequence = getSequence();
    doc.topology = $("topology").value;

    doc.dirty = true;

    renderDocumentTabs();
    analyze();
}

// ==========================================================
// 8. VIEW AND EDIT MODES
// ==========================================================

function setMode(mode, focus = true) {

    const doc = activeDocument();

    if (!doc) return;

    doc.mode = mode;

    const editing = mode === "Edit";

    editor.style.display =
        editing ? "block" : "none";

    editor.readOnly = !editing;

    viewer.style.display =
        editing ? "none" : "block";

    viewButton.classList.toggle(
        "selected", !editing
    );

    editButton.classList.toggle(
        "selected", editing
    );

    if (editing) {

        if (focus) editor.focus();

    } else {

        renderViewer();
    }
}

function renderViewer() {

    viewer.replaceChildren();

    const seq = getSequence();

    if (!seq.length) {

        viewer.textContent =
            "No sequence available.";

        return;
    }

    const basesPerLine = 60;

    const fragment =
        document.createDocumentFragment();

    for (
        let i = 0;
        i < seq.length;
        i += basesPerLine
    ) {

        const row = document.createElement("div");
        row.className = "sequence-row";

        const position =
            document.createElement("span");

        position.className = "sequence-position";
        position.textContent = (i + 1).toString();

        const bases =
            document.createElement("span");

        const line = seq.slice(
            i,
            i + basesPerLine
        );

        // Five bases: one space.
        // Ten bases: two spaces.

        bases.textContent = line
            .match(/.{1,10}/g)
            .map(block => block
                .match(/.{1,5}/g)
                .join(" ")
            )
            .join("  ");

        row.append(position, bases);

        fragment.append(row);
    }

    viewer.append(fragment);
}

viewButton.onclick = () => setMode("View");

editButton.onclick = () => setMode("Edit");

copyButton.onclick = async () => {

    try {

        await navigator.clipboard.writeText(
            getSequence()
        );

        status("DNA sequence copied.");

    } catch {

        status("Unable to copy sequence.", true);
    }
};

// ==========================================================
// 9. AUTOMATIC SEQUENCE CLEANING
// ==========================================================

editor.addEventListener("input", () => {

    const original = editor.value;
    const cursor = editor.selectionStart;

    const cleaned = cleanDNA(original);

    const newCursor = cleanDNA(
        original.slice(0, cursor)
    ).length;

    const removed =
        original.length - cleaned.length;

    editor.value = cleaned;

    editor.setSelectionRange(
        newCursor,
        newCursor
    );

    documentChanged();

    if (removed > 0) {

        status(
            removed +
            " unsupported character(s) removed."
        );
    }
});

editor.addEventListener("paste", event => {

    event.preventDefault();

    if (editor.readOnly || editor.disabled) return;

    let pasted = event.clipboardData.getData("text");

    const lines = pasted.split(/\r?\n/);

    const headers = lines.filter(
        line => line.trim().startsWith(">")
    );

    if (headers.length > 1) {

        status(
            "Paste only one FASTA sequence at a time.",
            true
        );

        return;
    }

    if (headers.length === 1) {

        pasted = lines.filter(
            line => !line.trim().startsWith(">")
        ).join("\n");
    }

    const cleaned = cleanDNA(pasted);

    if (!cleaned.length) {

        status("No valid nucleotides to paste.", true);
        return;
    }

    editor.setRangeText(
        cleaned,
        editor.selectionStart,
        editor.selectionEnd,
        "end"
    );

    documentChanged();

    status(
        "Pasted " + cleaned.length +
        " nucleotides. " +
        (pasted.length - cleaned.length) +
        " unsupported character(s) removed."
    );
});

// ==========================================================
// 10. SEQUENCE ANALYSIS
// ==========================================================

function analyze() {

    const seq = getSequence();

    const counts = {};

    for (const base of Object.keys(nucleotideCodes)) {
        counts[base] = 0;
    }

    for (const base of seq) {
        counts[base]++;
    }

    let gcTotal = 0;
    let ambiguousCount = 0;

    for (const base of Object.keys(counts)) {

        const possibilities = nucleotideCodes[base];

        const gcBases = [...possibilities].filter(
            b => b === "G" || b === "C"
        ).length;

        gcTotal += counts[base] *
            gcBases / possibilities.length;

        if (possibilities.length > 1) {
            ambiguousCount += counts[base];
        }
    }

    const gc = seq.length
        ? gcTotal / seq.length * 100
        : 0;

    const uncertainGC = /[RYKMBDHVN]/.test(seq);

    $("length").textContent =
        seq.length.toLocaleString() + " bp";

    $("gc").textContent = seq.length
        ? (uncertainGC ? "≈ " : "") +
          gc.toFixed(2) + "%"
        : "0%";

    $("gc").title = uncertainGC
        ? "Estimated GC content assuming equal probabilities."
        : "GC content";

    $("composition").replaceChildren();

    for (const base of Object.keys(counts)) {

        // Hide unused ambiguous nucleotides.

        if (
            !"ATGC".includes(base) &&
            counts[base] === 0
        ) {
            continue;
        }

        const item = document.createElement("div");
        item.className = "nucleotide";

        item.title = base + " = " +
            nucleotideCodes[base].split("").join(", ");

        const letter =
            document.createElement("strong");

        letter.textContent = base;
        letter.style.color = nucleotideColors[base];

        const count = document.createElement("p");

        count.textContent =
            counts[base].toLocaleString();

        const percent =
            document.createElement("small");

        percent.textContent = (
            seq.length
                ? counts[base] / seq.length * 100
                : 0
        ).toFixed(1) + "%";

        item.append(letter, count, percent);

        $("composition").append(item);
    }

    drawMap(seq.length);

    if (activeDocument()?.mode === "View") {
        renderViewer();
    }

    if (!activeDocument()) {

        status("No open document.");

    } else if (!seq.length) {

        status("Enter a sequence.");

    } else if (ambiguousCount > 0) {

        status(
            "Valid DNA sequence | " +
            ambiguousCount.toLocaleString() +
            " ambiguous nucleotide(s) | " +
            (ambiguousCount / seq.length * 100)
                .toFixed(2) +
            "% ambiguous"
        );

    } else {

        status("Valid DNA sequence");
    }
}

// ==========================================================
// 11. DNA MAP DRAWING
// ==========================================================

function svgElement(tag, attributes, text) {

    const element = document.createElementNS(
        "http://www.w3.org/2000/svg",
        tag
    );

    for (const [key, value] of Object.entries(attributes)) {
        element.setAttribute(key, value);
    }

    if (text !== undefined) {
        element.textContent = text;
    }

    $("dnaMap").append(element);
}

function drawMap(length) {

    $("dnaMap").replaceChildren();

    if (!length) return;

    const name =
        $("sequenceName").value || "Untitled DNA";

    const circular =
        $("topology").value === "Circular";

    if (circular) {

        for (const radius of [105, 98]) {

            svgElement("circle", {
                cx: 250,
                cy: 150,
                r: radius,
                fill: "none",
                stroke: "#0d9488",
                "stroke-width": 2
            });
        }

        for (let i = 0; i < 4; i++) {

            const angle = i * Math.PI / 2;

            svgElement("line", {
                x1: 250 + 105 * Math.sin(angle),
                y1: 150 - 105 * Math.cos(angle),
                x2: 250 + 115 * Math.sin(angle),
                y2: 150 - 115 * Math.cos(angle),
                stroke: "#243447"
            });
        }

        svgElement("text", {
            x: 250,
            y: 25,
            "text-anchor": "middle",
            "font-size": 12
        }, "1");

    } else {

        for (const y of [145, 151]) {

            svgElement("line", {
                x1: 40,
                y1: y,
                x2: 460,
                y2: y,
                stroke: "#0d9488",
                "stroke-width": 3
            });
        }

        svgElement("text", {
            x: 40,
            y: 175,
            "text-anchor": "middle"
        }, "1");

        svgElement("text", {
            x: 460,
            y: 175,
            "text-anchor": "end"
        }, length.toLocaleString());
    }

    svgElement("text", {
        x: 250,
        y: circular ? 145 : 110,
        "text-anchor": "middle",
        "font-size": 17,
        "font-weight": "bold"
    }, name.slice(0, 24));

    svgElement("text", {
        x: 250,
        y: circular ? 168 : 130,
        "text-anchor": "middle",
        "font-size": 14
    }, length.toLocaleString() + " bp");
}

// ==========================================================
// 12. SAVED SEQUENCE EXPLORER
// ==========================================================

function renderLibrary() {

    $("sequenceList").replaceChildren();

    for (const record of library) {

        const button = document.createElement("button");

        button.textContent = record.name;
        button.title = record.name;

        if (record.id === activeId) {
            button.classList.add("current-document");
        }

        button.onclick = () => {
            openSavedSequence(record);
        };

        $("sequenceList").append(button);
    }
}

// ==========================================================
// 13. SAVE ACTIVE DOCUMENT
// ==========================================================

function saveSequence() {

    captureDocument();

    const doc = activeDocument();

    if (!doc) return;

    if (!doc.sequence || !validSequence(doc.sequence)) {

        status(
            "Enter a valid sequence before saving.",
            true
        );

        return;
    }

    doc.name = doc.name.trim() || "Untitled DNA";

    const record = {
        id: doc.id,
        name: doc.name,
        sequence: doc.sequence,
        topology: doc.topology
    };

    const next = library.filter(
        item => item.id !== record.id
    );

    next.push(record);

    try {

        localStorage.setItem(
            storageKey,
            JSON.stringify(next)
        );

        library = next;

        doc.dirty = false;

        $("sequenceName").value = doc.name;

        setMode("View");

        renderDocumentTabs();
        renderLibrary();

        status("Saved in this browser.");

    } catch {

        status(
            "Unable to save. Export your sequence instead.",
            true
        );
    }
}

// ==========================================================
// 14. EXPORT ACTIVE DOCUMENT AS FASTA
// ==========================================================

function exportFasta() {

    const doc = activeDocument();

    if (!doc) return;

    captureDocument();

    const seq = doc.sequence;

    if (!seq || !validSequence(seq)) {

        status("Enter a valid sequence first.", true);
        return;
    }

    const name = (
        doc.name || "Untitled DNA"
    ).replace(/[\r\n]/g, " ");

    const fasta =
        ">" + name + "\n" +
        seq.match(/.{1,70}/g).join("\n") +
        "\n";

    const blob = new Blob(
        [fasta],
        { type: "text/plain" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download =
        name.replace(/[^a-zA-Z0-9_-]/g, "_")
        + ".fasta";

    link.click();

    setTimeout(
        () => URL.revokeObjectURL(url),
        1000
    );

    status("FASTA export requested.");
}

// ==========================================================
// 15. IMPORT FILES INTO NEW DOCUMENT TABS
// ==========================================================

$("fileInput").multiple = true;

$("fileInput").addEventListener(
    "change",
    async event => {

        const files = Array.from(
            event.target.files
        );

        if (!files.length) return;

        const errors = [];
        let imported = 0;

        for (const file of files) {

            try {

                const lines = (await file.text())
                    .trim()
                    .split(/\r?\n/);

                const headers = lines.filter(
                    line => line.trim().startsWith(">")
                );

                if (headers.length > 1) {

                    throw new Error(
                        "Only single-sequence FASTA is supported."
                    );
                }

                let name = file.name;

                if (lines[0].trim().startsWith(">")) {

                    name = lines.shift()
                        .trim()
                        .slice(1)
                        .trim() || file.name;
                }

                const seq = lines.join("")
                    .replace(/\s/g, "")
                    .toUpperCase();

                if (!seq || !validSequence(seq)) {

                    throw new Error(
                        "Invalid or unsupported DNA sequence."
                    );
                }

                captureDocument();

                const doc = createDocument();

                doc.name = name;
                doc.sequence = seq;
                doc.topology = "Linear";
                doc.mode = "View";
                doc.dirty = true;

                activateDocument(doc.id);

                imported++;

            } catch (error) {

                errors.push(
                    file.name + ": " + error.message
                );
            }
        }

        event.target.value = "";

        if (errors.length) {

            status(
                imported + " file(s) imported. " +
                errors.join(" | "),
                true
            );

        } else {

            status(
                imported + " file(s) imported successfully."
            );
        }
    }
);

// ==========================================================
// 16. EVENT LISTENERS
// ==========================================================

$("sequenceName").addEventListener(
    "input",
    documentChanged
);

$("topology").addEventListener(
    "change",
    documentChanged
);

$("newBtn").onclick = newSequence;

$("saveBtn").onclick = saveSequence;

$("exportBtn").onclick = exportFasta;

$("importBtn").onclick = () => {
    $("fileInput").click();
};

// Keep the current workspace tab for each document.

document.querySelectorAll("[data-tab]")
    .forEach(button => {

        button.addEventListener("click", () => {

            const doc = activeDocument();

            if (doc) {
                doc.workspaceTab = button.dataset.tab;
            }
        });
    });

// ==========================================================
// 17. KEYBOARD SHORTCUTS
// ==========================================================

document.addEventListener("keydown", event => {

    if (!(event.ctrlKey || event.metaKey)) return;

    const key = event.key.toLowerCase();

    if (key === "s") {

        event.preventDefault();
        saveSequence();
    }

    if (key === "o") {

        event.preventDefault();
        $("fileInput").click();
    }

    if (event.altKey && key === "n") {

        event.preventDefault();
        newSequence();
    }
});

// ==========================================================
// 18. UNSAVED CHANGES PROTECTION
// ==========================================================

window.addEventListener("beforeunload", event => {

    captureDocument();

    if (documents.some(doc => doc.dirty)) {

        event.preventDefault();
        event.returnValue = "";
    }
});

// ==========================================================
// 19. LOAD EXISTING SAVED SEQUENCES
// ==========================================================

try {

    library = JSON.parse(
        localStorage.getItem(storageKey) || "[]"
    );

    if (!Array.isArray(library)) {
        library = [];
    }

} catch {

    library = [];
}

// ==========================================================
// 20. UPDATE VERSION AND STATUS DISPLAY
// ==========================================================

const versionLabel =
    document.querySelector(".version");

if (versionLabel) {
    versionLabel.textContent = "v0.2.1";
}

const footerVersion =
    document.querySelector("footer span:last-child");

if (footerVersion) {
    footerVersion.textContent = "CloningDesk v0.2.1";
}

const statusObserver = new MutationObserver(() => {

    $("status").classList.toggle(
        "status-error",
        $("status").style.color === "rgb(252, 165, 165)"
    );
});

statusObserver.observe($("status"), {
    attributes: true,
    attributeFilter: ["style"]
});

// ==========================================================
// 21. INITIALIZE APPLICATION
// ==========================================================

renderLibrary();
newSequence();

// Preserve each document's workspace tab when opening
// it from the Explorer, overriding the older HTML listener.

$("sequenceList").addEventListener("click", event => {

    if (!event.target.closest("button")) return;

    const doc = activeDocument();

    if (doc && typeof showTab === "function") {

        const tab = doc.workspaceTab;

        queueMicrotask(() => showTab(tab));
    }
});

// ==========================================================
// END OF CloningDesk v0.2.1
// ==========================================================
