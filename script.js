
const $ = id => document.getElementById(id);
const storageKey = "plasmidlab-v01";
let library = [];
let activeId = null;

function status(message, error = false) {
    $("status").textContent = message;
    $("status").style.color = error ? "#dc2626" : "#0d9488";
}

function getSequence() {
    return $("sequence").value
        .replace(/\s/g, "")
        .toUpperCase();
}

function validSequence(seq) {
    return /^[ATGCN]*$/.test(seq);
}

function analyze() {
    const seq = getSequence();

    if (!validSequence(seq)) {
        $("length").textContent = "Invalid";
        $("gc").textContent = "—";
        $("composition").replaceChildren();
        $("dnaMap").replaceChildren();
        status("Use only A, T, G, C and N.", true);
        return;
    }

    const counts = { A: 0, T: 0, G: 0, C: 0, N: 0 };

    for (const base of seq) {
        counts[base]++;
    }

    const gc = seq.length
        ? (counts.G + counts.C) / seq.length * 100
        : 0;

    $("length").textContent =
        seq.length.toLocaleString() + " bp";

    $("gc").textContent = gc.toFixed(2) + "%";

    const colors = {
        A: "#16a34a",
        T: "#dc2626",
        G: "#d97706",
        C: "#2563eb",
        N: "#64748b"
    };

    $("composition").replaceChildren();

    for (const base of Object.keys(counts)) {
        const item = document.createElement("div");
        item.className = "nucleotide";

        const letter = document.createElement("strong");
        letter.textContent = base;
        letter.style.color = colors[base];

        const count = document.createElement("p");
        count.textContent = counts[base];

        const percent = document.createElement("small");
        percent.textContent = (seq.length
            ? counts[base] / seq.length * 100
            : 0).toFixed(1) + "%";

        item.append(letter, count, percent);
        $("composition").append(item);
    }

    drawMap(seq.length);
    status(seq.length ? "Valid DNA sequence" : "Enter a sequence.");
}

function svgElement(tag, attributes, text) {
    const element = document.createElementNS(
        "http://www.w3.org/2000/svg", tag
    );

    for (const [key, value] of Object.entries(attributes)) {
        element.setAttribute(key, value);
    }

    if (text !== undefined) element.textContent = text;

    $("dnaMap").append(element);
}

function drawMap(length) {
    $("dnaMap").replaceChildren();

    if (!length) return;

    const name = $("sequenceName").value || "Untitled DNA";
    const circular = $("topology").value === "Circular";

    if (circular) {
        for (const radius of [105, 98]) {
            svgElement("circle", {
                cx: 250, cy: 150, r: radius,
                fill: "none", stroke: "#0d9488",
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
            x: 250, y: 25,
            "text-anchor": "middle",
            "font-size": 12
        }, "1");
    } else {
        for (const y of [145, 151]) {
            svgElement("line", {
                x1: 40, y1: y, x2: 460, y2: y,
                stroke: "#0d9488", "stroke-width": 3
            });
        }

        svgElement("text", {
            x: 40, y: 175,
            "text-anchor": "middle"
        }, "1");

        svgElement("text", {
            x: 460, y: 175,
            "text-anchor": "end"
        }, length);
    }

    svgElement("text", {
        x: 250, y: circular ? 145 : 110,
        "text-anchor": "middle",
        "font-size": 17,
        "font-weight": "bold"
    }, name.slice(0, 24));

    svgElement("text", {
        x: 250, y: circular ? 168 : 130,
        "text-anchor": "middle",
        "font-size": 14
    }, length.toLocaleString() + " bp");
}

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

function saveSequence() {
    const seq = getSequence();

    if (!seq || !validSequence(seq)) {
        status("Enter a valid sequence before saving.", true);
        return;
    }

    const record = {
        id: activeId || crypto.randomUUID(),
        name: $("sequenceName").value.trim() || "Untitled DNA",
        sequence: seq,
        topology: $("topology").value
    };

    const next = library.filter(r => r.id !== record.id);
    next.push(record);

    try {
        localStorage.setItem(storageKey, JSON.stringify(next));
        library = next;
        activeId = record.id;
        renderLibrary();
        status("Saved in this browser.");
    } catch {
        status("Unable to save. Export your sequence instead.", true);
    }
}

function newSequence() {
    activeId = null;
    $("sequenceName").value = "Untitled DNA";
    $("sequence").value = "";
    $("topology").value = "Circular";
    analyze();
}

function exportFasta() {
    const seq = getSequence();

    if (!seq || !validSequence(seq)) {
        status("Enter a valid sequence first.", true);
        return;
    }

    const name = ($("sequenceName").value || "Untitled DNA")
        .replace(/[\r\n]/g, " ");

    const fasta = ">" + name + "\n" +
        seq.match(/.{1,70}/g).join("\n") + "\n";

    const blob = new Blob([fasta], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = name.replace(/[^a-zA-Z0-9_-]/g, "_") + ".fasta";
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

$("fileInput").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file) return;

    try {
        const lines = (await file.text()).trim().split(/\r?\n/);
        const headers = lines.filter(line => line.startsWith(">"));

        if (headers.length > 1) {
            throw new Error("Only single-sequence FASTA is supported.");
        }

        let name = file.name;

        if (lines[0].startsWith(">")) {
            name = lines.shift().slice(1).trim();
        }

        const seq = lines.join("").replace(/\s/g, "").toUpperCase();

        if (!seq || !validSequence(seq)) {
            throw new Error("Invalid or unsupported DNA sequence.");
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
});

$("sequence").addEventListener("input", analyze);
$("sequenceName").addEventListener("input", analyze);
$("topology").addEventListener("change", analyze);

$("newBtn").onclick = newSequence;
$("saveBtn").onclick = saveSequence;
$("exportBtn").onclick = exportFasta;
$("importBtn").onclick = () => $("fileInput").click();

try {
    library = JSON.parse(localStorage.getItem(storageKey) || "[]");
    if (!Array.isArray(library)) library = [];
} catch {
    library = [];
}

renderLibrary();
analyze();
