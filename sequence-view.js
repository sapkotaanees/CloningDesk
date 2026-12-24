
// ==========================================================
// PLASMIDLAB v0.2.3
// Advanced Nucleotide Sequence Viewer
// Developed by Anish Sapkota
// ==========================================================

(function () {

    "use strict";

    const viewer = document.getElementById("sequenceViewer");

    const toolbar = document.getElementById(
        "sequenceModeToolbar"
    );

    // ======================================================
    // 1. IUPAC COMPLEMENT DEFINITIONS
    // ======================================================

    const complements = {
        A: "T",
        T: "A",
        G: "C",
        C: "G",
        R: "Y",
        Y: "R",
        S: "S",
        W: "W",
        K: "M",
        M: "K",
        B: "V",
        V: "B",
        D: "H",
        H: "D",
        N: "N"
    };

    const baseColors = {
        A: "#16a34a",
        T: "#dc2626",
        G: "#b7791f",
        C: "#2563eb",
        R: "#9333ea",
        Y: "#9333ea",
        S: "#9333ea",
        W: "#9333ea",
        K: "#9333ea",
        M: "#9333ea",
        B: "#9333ea",
        D: "#9333ea",
        H: "#9333ea",
        V: "#9333ea",
        N: "#64748b"
    };

    const defaults = {
        doubleStranded: true,
        showConnections: true,
        colorBases: false
    };

    const basesPerLine = 60;

    // ======================================================
    // 2. DOCUMENT-SPECIFIC VIEW SETTINGS
    // ======================================================

    function getSettings() {

        const doc = activeDocument();

        if (!doc) return { ...defaults };

        if (!doc.sequenceViewSettings) {

            doc.sequenceViewSettings = {
                ...defaults
            };
        }

        return doc.sequenceViewSettings;
    }

    // ======================================================
    // 3. VIEWER STYLING
    // ======================================================

    const style = document.createElement("style");

    style.textContent = `

        #advancedSequenceControls {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 10px;
            padding: 10px 0;
            margin-bottom: 8px;
            border-top: 1px solid #dbe2e8;
        }

        .strand-switch {
            display: flex;
            gap: 0;
        }

        .strand-switch button {
            border-radius: 0;
            padding: 7px 10px;
        }

        .strand-switch button:first-child {
            border-radius: 4px 0 0 4px;
        }

        .strand-switch button:last-child {
            border-radius: 0 4px 4px 0;
        }

        .strand-switch button.active {
            background: #0d9488;
            color: white;
            border-color: #0d9488;
        }

        .sequence-option {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            font-size: 12px;
            cursor: pointer;
            white-space: nowrap;
        }

        .sequence-option input {
            width: 14px;
            height: 14px;
            accent-color: #0d9488;
        }

        #sequenceViewer {
            background: #ffffff;
            padding: 16px;
            overflow: auto;
            font-family: Consolas, monospace;
            font-size: 14px;
            line-height: 1.5;
        }

        .dna-block {
            width: max-content;
            margin-bottom: 20px;
        }

        .dna-block:last-child {
            margin-bottom: 0;
        }

        .dna-strand-row {
            display: flex;
            align-items: center;
            width: max-content;
            white-space: pre;
            min-height: 22px;
        }

        .dna-position {
            display: inline-block;
            width: 8ch;
            text-align: right;
            padding-right: 2ch;
            color: #64748b;
            user-select: none;
            flex-shrink: 0;
        }

        .dna-direction {
            display: inline-block;
            width: 3ch;
            color: #64748b;
            font-size: inherit;
            user-select: none;
            flex-shrink: 0;
        }

        .dna-bases {
            display: inline-block;
            white-space: pre;
            font-family: inherit;
            font-size: inherit;
            font-weight: normal;
        }

        .dna-base {
            display: inline-block;
            width: 1ch;
            text-align: center;
        }

        .dna-space {
            display: inline-block;
            width: 1ch;
        }

        .dna-space.wide {
            width: 2ch;
        }

        .dna-connection {
            color: #94a3b8;
            user-select: none;
        }

        .dna-complement {
            color: #475569;
        }

        .dna-end {
            display: inline-block;
            margin-left: 1ch;
            color: #64748b;
            user-select: none;
        }

        #sequenceViewLegend {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 14px;
            padding: 8px 0;
            color: #64748b;
            font-size: 11px;
        }

        .legend-base {
            font-weight: bold;
        }

        .sequence-view-note {
            color: #64748b;
            font-size: 11px;
        }

    `;

    document.head.append(style);

    // ======================================================
    // 4. CREATE DISPLAY CONTROLS
    // ======================================================

    const controls = document.createElement("div");

    controls.id = "advancedSequenceControls";

    toolbar.after(controls);

    const strandSwitch = document.createElement("div");

    strandSwitch.className = "strand-switch";

    const singleButton = document.createElement("button");

    singleButton.textContent = "Single strand";

    const doubleButton = document.createElement("button");

    doubleButton.textContent = "Double strand";

    strandSwitch.append(
        singleButton,
        doubleButton
    );

    controls.append(strandSwitch);

    function createCheckbox(text) {

        const label = document.createElement("label");

        label.className = "sequence-option";

        const checkbox = document.createElement("input");

        checkbox.type = "checkbox";

        label.append(
            checkbox,
            document.createTextNode(text)
        );

        controls.append(label);

        return checkbox;
    }

    const connectionCheckbox = createCheckbox(
        "Base-pair connections"
    );

    const colorCheckbox = createCheckbox(
        "Color nucleotides"
    );

    // ======================================================
    // 5. CREATE COLOR LEGEND
    // ======================================================

    const legend = document.createElement("div");

    legend.id = "sequenceViewLegend";

    viewer.after(legend);

    function renderLegend() {

        legend.replaceChildren();

        const doc = activeDocument();

        if (!doc || doc.mode !== "View") {

            legend.hidden = true;
            return;
        }

        const settings = getSettings();

        legend.hidden = false;

        if (settings.colorBases) {

            for (const base of ["A", "T", "G", "C"]) {

                const item = document.createElement("span");

                item.className = "legend-base";
                item.textContent = base;
                item.style.color = baseColors[base];

                legend.append(item);
            }

            const ambiguous =
                document.createElement("span");

            ambiguous.textContent = "Ambiguous bases";
            ambiguous.style.color = "#9333ea";

            legend.append(ambiguous);
        }

        const note = document.createElement("span");

        note.className = "sequence-view-note";

        note.textContent = settings.doubleStranded
            ? "Top: 5′ → 3′ | Bottom: 3′ → 5′"
            : "Reference strand: 5′ → 3′";

        legend.append(note);
    }

    // ======================================================
    // 6. SYNCHRONIZE VIEW CONTROLS
    // ======================================================

    function syncControls() {

        const doc = activeDocument();

        const settings = getSettings();

        controls.hidden =
            !doc || doc.mode !== "View";

        singleButton.classList.toggle(
            "active",
            !settings.doubleStranded
        );

        doubleButton.classList.toggle(
            "active",
            settings.doubleStranded
        );

        singleButton.setAttribute(
            "aria-pressed",
            String(!settings.doubleStranded)
        );

        doubleButton.setAttribute(
            "aria-pressed",
            String(settings.doubleStranded)
        );

        connectionCheckbox.checked =
            settings.showConnections;

        connectionCheckbox.disabled =
            !settings.doubleStranded;

        colorCheckbox.checked =
            settings.colorBases;

        renderLegend();
    }

    // ======================================================
    // 7. CREATE POSITION AND DIRECTION LABELS
    // ======================================================

    function makeLabel(className, text) {

        const span = document.createElement("span");

        span.className = className;
        span.textContent = text;

        return span;
    }

    // ======================================================
    // 8. FORMAT NUCLEOTIDES
    // ======================================================

    function makeBases(sequence, type, settings) {

        const container =
            document.createElement("span");

        container.className = "dna-bases";

        if (type === "complement") {

            container.classList.add(
                "dna-complement"
            );
        }

        if (type === "connection") {

            container.classList.add(
                "dna-connection"
            );
        }

        for (let i = 0; i < sequence.length; i++) {

            // One space after five bases.
            // Two spaces after ten bases.

            if (i > 0 && i % 5 === 0) {

                const space =
                    document.createElement("span");

                space.className = "dna-space";

                if (i % 10 === 0) {

                    space.classList.add("wide");
                    space.textContent = "  ";

                } else {

                    space.textContent = " ";
                }

                container.append(space);
            }

            const original = sequence[i];

            let base = original;

            if (type === "complement") {

                base = complements[original] || "N";
            }

            if (type === "connection") {

                base = "│";
            }

            const cell =
                document.createElement("span");

            cell.className = "dna-base";
            cell.textContent = base;

            if (
                settings.colorBases &&
                type !== "connection"
            ) {

                cell.style.color =
                    baseColors[base] || "#64748b";
            }

            container.append(cell);
        }

        return container;
    }

    // ======================================================
    // 9. BUILD INDIVIDUAL STRAND ROWS
    // ======================================================

    function makeStrandRow(
        sequence,
        start,
        type,
        settings,
        totalLength
    ) {

        const row = document.createElement("div");

        row.className = "dna-strand-row";

        const isFirst = start === 0;

        const isLast =
            start + sequence.length === totalLength;

        let position = "";
        let direction = "";
        let end = "";

        if (type === "reference") {

            position = (start + 1).toString();

            direction = isFirst ? "5′" : "";

            end = isLast ? "3′" : "";
        }

        if (type === "complement") {

            direction = isFirst ? "3′" : "";

            end = isLast ? "5′" : "";
        }

        row.append(

            makeLabel(
                "dna-position",
                position
            ),

            makeLabel(
                "dna-direction",
                direction
            ),

            makeBases(
                sequence,
                type,
                settings
            ),

            makeLabel(
                "dna-end",
                end
            )
        );

        return row;
    }

    // ======================================================
    // 10. ADVANCED SEQUENCE RENDERING
    // ======================================================

    function renderAdvancedViewer() {

        viewer.replaceChildren();

        const doc = activeDocument();

        syncControls();

        if (!doc) {

            viewer.textContent =
                "No open DNA document.";

            return;
        }

        const sequence = getSequence();

        if (!sequence.length) {

            viewer.textContent =
                "No sequence available.";

            return;
        }

        const settings = getSettings();

        const fragment =
            document.createDocumentFragment();

        for (
            let start = 0;
            start < sequence.length;
            start += basesPerLine
        ) {

            const line = sequence.slice(
                start,
                start + basesPerLine
            );

            const block =
                document.createElement("div");

            block.className = "dna-block";

            // Reference strand.

            block.append(

                makeStrandRow(
                    line,
                    start,
                    "reference",
                    settings,
                    sequence.length
                )
            );

            if (settings.doubleStranded) {

                // Optional pairing connections.

                if (settings.showConnections) {

                    block.append(

                        makeStrandRow(
                            line,
                            start,
                            "connection",
                            settings,
                            sequence.length
                        )
                    );
                }

                // Complementary strand.

                block.append(

                    makeStrandRow(
                        line,
                        start,
                        "complement",
                        settings,
                        sequence.length
                    )
                );
            }

            fragment.append(block);
        }

        viewer.append(fragment);
    }

    // ======================================================
    // 11. DISPLAY CONTROL EVENTS
    // ======================================================

    singleButton.onclick = () => {

        if (!activeDocument()) return;

        getSettings().doubleStranded = false;

        renderAdvancedViewer();
    };

    doubleButton.onclick = () => {

        if (!activeDocument()) return;

        getSettings().doubleStranded = true;

        renderAdvancedViewer();
    };

    connectionCheckbox.onchange = () => {

        if (!activeDocument()) return;

        getSettings().showConnections =
            connectionCheckbox.checked;

        renderAdvancedViewer();
    };

    colorCheckbox.onchange = () => {

        if (!activeDocument()) return;

        getSettings().colorBases =
            colorCheckbox.checked;

        renderAdvancedViewer();
    };

    // ======================================================
    // 12. INTEGRATE WITH EXISTING APPLICATION
    // ======================================================

    // Replace the existing single-strand renderer.

    renderViewer = renderAdvancedViewer;

    // Keep the display controls synchronized
    // when switching between View and Edit modes.

    const originalSetMode = setMode;

    setMode = function (mode, focus = true) {

        originalSetMode(mode, focus);

        syncControls();
    };

    // Keep controls synchronized when closing
    // the final document.

    const originalClearWorkspace = clearWorkspace;

    clearWorkspace = function () {

        originalClearWorkspace();

        syncControls();
    };

    // ======================================================
    // 13. UPDATE APPLICATION VERSION
    // ======================================================

    const version =
        document.querySelector(".version");

    if (version) {

        version.textContent = "v0.2.3";
    }

    const footerVersion =
        document.querySelector(
            "footer span:last-child"
        );

    if (footerVersion) {

        footerVersion.textContent =
            "PlasmidLab v0.2.3";
    }

    // ======================================================
    // 14. INITIALIZE
    // ======================================================

    syncControls();

    if (activeDocument()?.mode === "View") {

        renderAdvancedViewer();
    }

})();

// ==========================================================
// END OF PLASMIDLAB SEQUENCE VIEWER v0.2.3
// ==========================================================
