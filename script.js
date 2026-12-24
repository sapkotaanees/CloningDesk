
// ==========================================================
// PLASMIDLAB v0.1.1
// Developed by Anish Sapkota
// ==========================================================

const $ = id => document.getElementById(id);
const storageKey = "plasmidlab-v01";

let library = [];
let activeId = null;

// ==========================================================
// 1. IUPAC NUCLEOTIDE DEFINITIONS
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
// 2. STATUS AND SEQUENCE VALIDATION
// ==========================================================

function status(message, error = false) {
    $("status").textContent = message;
    $("status").style.color =
        error ? "#dc2626" : "#0d9488";
}

function getSequence() {
    return $("sequence").value
        .replace(/\s/g, "")
        .toUpperCase();
}

function validSequence(seq) {
    return /^[ATGCRYSWKMBDHVN]*$/.test(seq);
}

// ==========================================================
// 3. SEQUENCE ANALYSIS
// ==========================================================

function analyze() {
    const seq = getSequence();

    if (!validSequence(seq)) {
        $("length").textContent = "Invalid";
        $("gc").textContent = "—";
        $("composition").replaceChildren();
        $("dnaMap").replaceChildren();

        status(
            "Use valid IUPAC DNA codes: " +
            "A, T, G, C, R, Y, S, W, K, M, B, D, H, V, N.",
            true
        );

        return;
    }

    const counts = {};

    for (const base of Object.keys(nucleotideCodes)) {
        counts[base] = 0;
    }

    for (const base of seq) {
        counts[base]++;
    }

    // Calculate expected GC content using
    // equal probabilities for possible bases.

    let gcTotal = 0;

    for (const base of Object.keys(counts)) {
        const possibilities = nucleotideCodes[base];

        const gcBases = [...possibilities].filter(
            b => b === "G" || b === "C"
        ).length;

        const gcWeight = gcBases / possibilities.length;

        gcTotal += counts[base] * gcWeight;
    }

    const gc = seq.length
        ? gcTotal / seq.length * 100
        : 0;

    // Count ambiguous nucleotide positions.

    const ambiguousCount = [...seq].filter(
        base => nucleotideCodes[base].length > 1
    ).length;

    // S and W are ambiguous, but their GC
    // contributions are known exactly.

    const uncertainGC = /[RYKMBDHVN]/.test(seq);

    $("length").textContent =
        seq.length.toLocaleString() + " bp";

    $("gc").textContent = seq.length
        ? (uncertainGC ? "≈ " : "") + gc.toFixed(2) + "%"
        : "0%";

    $("gc").title = uncertainGC
        ? "Estimated GC content assuming equal probabilities."
        : "GC content";

    // Display nucleotide composition.

    $("composition").replaceChildren();

for (const base of Object.keys(counts)) {

    // Hide ambiguous nucleotides with zero counts.
    if (!"ATGC".includes(base) && counts[base] === 0) {
        continue;
    }

    const item = document.createElement("div");
        item.className = "nucleotide";

        item.title =
            base + " = " +
            nucleotideCodes[base].split("").join(", ");

        const letter = document.createElement("strong");
        letter.textContent = base;
        letter.style.color = nucleotideColors[base];

        const count = document.createElement("p");
        count.textContent = counts[base].toLocaleString();

        const percent = document.createElement("small");

        percent.textContent = (
            seq.length
                ? counts[base] / seq.length * 100
                : 0
        ).toFixed(1) + "%";

        item.append(letter, count, percent);
        $("composition").append(item);
    }

    drawMap(seq.length);

    if (!seq.length) {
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
// 4. SVG DRAWING HELPER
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

// ==========================================================
// 5. CIRCULAR AND LINEAR DNA MAPS
// ==========================================================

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
// 6. LOCAL SEQUENCE LIBRARY
// ==========================================================

function renderLibrary() {
    $("sequenceList").replaceChildren();

    for (const record of library) {
        const button = document.createElement("button");

        button.textContent = record.name;

        button.onclick = () => {
            activeId = record.id;

            $("sequenceName").value = record.name;
            $("sequence").value = record.sequence;
            $("topology").value = record.topology;

            analyze();
        };

        $("sequenceList").append(button);
    }
}

// ==========================================================
// 7. SAVE SEQUENCE
// ==========================================================

function saveSequence() {
    const seq = getSequence();

    if (!seq || !validSequence(seq)) {
        status(
            "Enter a valid sequence before saving.",
            true
        );
        return;
    }

    const record = {
        id: activeId || crypto.randomUUID(),

        name: $("sequenceName").value.trim()
            || "Untitled DNA",

        sequence: seq,

        topology: $("topology").value
    };

    const next = library.filter(
        r => r.id !== record.id
    );

    next.push(record);

    try {
        localStorage.setItem(
            storageKey,
            JSON.stringify(next)
        );

        library = next;
        activeId = record.id;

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
// 8. CREATE NEW SEQUENCE
// ==========================================================

function newSequence() {
    activeId = null;

    $("sequenceName").value = "Untitled DNA";
    $("sequence").value = "";
    $("topology").value = "Circular";

    analyze();
}

// ==========================================================
// 9. EXPORT FASTA
// ==========================================================

function exportFasta() {
    const seq = getSequence();

    if (!seq || !validSequence(seq)) {
        status("Enter a valid sequence first.", true);
        return;
    }

    const name = (
        $("sequenceName").value || "Untitled DNA"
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

    status("FASTA file exported.");
}

// ==========================================================
// 10. IMPORT FASTA OR TEXT FILE
// ==========================================================

$("fileInput").addEventListener(
    "change",
    async event => {

        const file = event.target.files[0];

        if (!file) return;

        try {
            const lines = (await file.text())
                .trim()
                .split(/\r?\n/);

            const headers = lines.filter(
                line => line.startsWith(">")
            );

            if (headers.length > 1) {
                throw new Error(
                    "Only single-sequence FASTA is supported."
                );
            }

            let name = file.name;

            if (lines[0].startsWith(">")) {
                name = lines.shift().slice(1).trim()
                    || file.name;
            }

            const seq = lines
                .join("")
                .replace(/\s/g, "")
                .toUpperCase();

            if (!seq || !validSequence(seq)) {
                throw new Error(
                    "Invalid or unsupported DNA sequence."
                );
            }

            activeId = null;

            $("sequenceName").value = name;
            $("sequence").value = seq;
            $("topology").value = "Linear";

            analyze();

            status("File imported successfully.");

        } catch (error) {
            status(error.message, true);

        } finally {
            event.target.value = "";
        }
    }
);

// ==========================================================
// 11. EVENT LISTENERS
// ==========================================================

$("sequence").addEventListener(
    "input", analyze
);

$("sequenceName").addEventListener(
    "input", analyze
);

$("topology").addEventListener(
    "change", analyze
);

$("newBtn").onclick = newSequence;

$("saveBtn").onclick = saveSequence;

$("exportBtn").onclick = exportFasta;

$("importBtn").onclick = () => {
    $("fileInput").click();
};

// ==========================================================
// 12. LOAD PREVIOUSLY SAVED SEQUENCES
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
// 13. INITIALIZE APPLICATION
// ==========================================================

renderLibrary();
analyze();

// ==========================================================
// END OF PLASMIDLAB v0.1.1
// ==========================================================

// ==========================================================
// PLASMIDLAB v0.1.2
// Automatic cleaning and nucleotide viewing modes
// ==========================================================

(function () {

    const editor = $("sequence");
    let currentMode = "Edit";

    // ------------------------------------------------------
    // 1. Automatic sequence cleaning
    // ------------------------------------------------------

    function cleanDNA(value) {
        return value
            .toUpperCase()
            .replace(/[^ATGCRYSWKMBDHVN]/g, "");
    }

    editor.addEventListener("input", function () {

        const original = editor.value;
        const cursor = editor.selectionStart;

        const cleaned = cleanDNA(original);

        const newCursor = cleanDNA(
            original.slice(0, cursor)
        ).length;

        const removed = original.length - cleaned.length;

        editor.value = cleaned;

        editor.setSelectionRange(
            newCursor,
            newCursor
        );

        analyze();

        if (removed > 0) {
            status(
                removed +
                " unsupported character(s) removed."
            );
        }

    });

    // Handle pasted FASTA headers separately.

    editor.addEventListener("paste", function (event) {

        event.preventDefault();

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

        const start = editor.selectionStart;
        const end = editor.selectionEnd;

        const cleaned = cleanDNA(pasted);

        editor.setRangeText(
            cleaned,
            start,
            end,
            "end"
        );

        analyze();

        const removed = pasted.length - cleaned.length;

        status(
            "Pasted " + cleaned.length +
            " nucleotides. " + removed +
            " unsupported character(s) removed."
        );

    });

    // ------------------------------------------------------
    // 2. Create mode toolbar
    // ------------------------------------------------------

    const toolbar = document.createElement("div");

    toolbar.style.cssText = `
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
        margin: 10px 0;
    `;

    const viewButton = document.createElement("button");
    viewButton.textContent = "View nucleotides";

    const editButton = document.createElement("button");
    editButton.textContent = "Edit nucleotides";

    const copyButton = document.createElement("button");
    copyButton.textContent = "Copy sequence";

    toolbar.append(
        viewButton,
        editButton,
        copyButton
    );

    editor.before(toolbar);

    // ------------------------------------------------------
    // 3. Create numbered sequence viewer
    // ------------------------------------------------------

    const viewer = document.createElement("div");

    viewer.style.cssText = `
        background: #f8fafc;
        border: 1px solid #b8c5d1;
        border-radius: 6px;
        padding: 15px;
        min-height: 100px;
        max-height: 400px;
        overflow: auto;
        font-family: monospace;
        font-size: 14px;
        line-height: 2;
        user-select: text;
    `;

    editor.after(viewer);

    function renderViewer() {

        viewer.replaceChildren();

        const seq = cleanDNA(editor.value);

        if (!seq.length) {
            viewer.textContent = "No sequence available.";
            return;
        }

        const basesPerLine = 60;
        const fragment = document.createDocumentFragment();

        for (
            let i = 0;
            i < seq.length;
            i += basesPerLine
        ) {

            const row = document.createElement("div");

            row.style.cssText = `
                display: flex;
                gap: 20px;
                white-space: nowrap;
            `;

            const position = document.createElement("span");

            position.textContent = (i + 1).toString();

            position.style.cssText = `
                min-width: 65px;
                text-align: right;
                color: #64748b;
                user-select: none;
            `;

            const bases = document.createElement("span");

            const line = seq.slice(
                i,
                i + basesPerLine
            );

bases.textContent = line
    .match(/.{1,10}/g)
    .map(block => block
        .match(/.{1,5}/g)
        .join(" ")
    )
    .join("  ");

            bases.style.color = "#243447";

            row.append(position, bases);
            fragment.append(row);
        }

        viewer.append(fragment);
    }

    // ------------------------------------------------------
    // 4. Switch between View and Edit modes
    // ------------------------------------------------------

    function setMode(mode) {

        currentMode = mode;

        const editing = mode === "Edit";

        editor.style.display =
            editing ? "block" : "none";

        editor.readOnly = !editing;

        viewer.style.display =
            editing ? "none" : "block";

        viewButton.style.background =
            editing ? "white" : "#0d9488";

        viewButton.style.color =
            editing ? "#243447" : "white";

        editButton.style.background =
            editing ? "#0d9488" : "white";

        editButton.style.color =
            editing ? "white" : "#243447";

        if (editing) {
            editor.focus();
        } else {
            renderViewer();
        }
    }

    viewButton.onclick = function () {
        setMode("View");
    };

    editButton.onclick = function () {
        setMode("Edit");
    };

    // ------------------------------------------------------
    // 5. Copy nucleotide sequence
    // ------------------------------------------------------

    copyButton.onclick = async function () {

        try {
            await navigator.clipboard.writeText(
                cleanDNA(editor.value)
            );

            status("DNA sequence copied.");

        } catch {
            status("Unable to copy sequence.", true);
        }
    };

    // ------------------------------------------------------
    // 6. Integrate with existing buttons
    // ------------------------------------------------------

    const originalNew = $("newBtn").onclick;

    $("newBtn").onclick = function () {
        originalNew();
        setMode("Edit");
    };

    const originalSave = $("saveBtn").onclick;

    $("saveBtn").onclick = function () {
        originalSave();

        if (
            activeId &&
            $("status").textContent ===
                "Saved in this browser."
        ) {
            setMode("View");
        }
    };

    // Open saved sequences in View mode.

    $("sequenceList").addEventListener(
        "click",
        function (event) {

            if (event.target.closest("button")) {
                setMode("View");
            }

        }
    );

    // Update the viewer after successful file import.

    $("fileInput").addEventListener(
        "change",
        function (event) {

            const file = event.target.files[0];

            if (!file) return;

            const observer = new MutationObserver(
                function () {

                    const message =
                        $("status").textContent;

                    if (
                        message ===
                        "File imported successfully."
                    ) {
                        setMode("View");
                        observer.disconnect();
                    } else if (
                        $("status").style.color ===
                        "rgb(220, 38, 38)"
                    ) {
                        observer.disconnect();
                    }
                }
            );

            observer.observe($("status"), {
                childList: true,
                characterData: true,
                subtree: true
            });

            setTimeout(
                () => observer.disconnect(),
                30000
            );
        }
    );

    // ------------------------------------------------------
    // 7. Initialize
    // ------------------------------------------------------

    setMode("Edit");

})();

// ==========================================================
// END OF VERSION 0.1.2 MODULE
// ==========================================================
