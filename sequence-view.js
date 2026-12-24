
// ==========================================================
// PLASMIDLAB v0.2.3
// Advanced Nucleotide Sequence Viewer
// Horizontal Backbone and Graduated Position Ticks
// Developed by Anish Sapkota
// ==========================================================

(function () {

    "use strict";

    const viewer = document.getElementById(
        "sequenceViewer"
    );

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

    let basesPerLine = 60;  function calculateBasesPerLine() {      const styles = getComputedStyle(viewer);      const probe = document.createElement("span");      probe.textContent = "0000000000";      probe.style.cssText = `         position: absolute;         visibility: hidden;         white-space: nowrap;     `;      viewer.append(probe);      const baseWidth =         probe.getBoundingClientRect().width / 10;      probe.remove();      if (!baseWidth || !viewer.clientWidth) {         return basesPerLine;     }      const padding =         parseFloat(styles.paddingLeft) +         parseFloat(styles.paddingRight);      // Reserve space for position and direction labels.      const labelWidth = baseWidth * 15;      const availableWidth =         viewer.clientWidth -         padding -         labelWidth -         8;      const capacity = Math.floor(         availableWidth / baseWidth     );      // Round down to a multiple of ten.      return Math.max(         10,         Math.floor(capacity / 10) * 10     ); }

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
            line-height: 20px;
        }

        /* Individual sequence blocks */

        .dna-block {
            width: max-content;
            margin-bottom: 18px;
        }

        .dna-block:last-child {
            margin-bottom: 0;
        }

        /* Nucleotide rows */

        .dna-strand-row {
            display: flex;
            align-items: center;
            width: max-content;
            white-space: pre;
            min-height: 20px;
            line-height: 20px;
        }

        /* Position numbers */

        .dna-position {
            display: inline-block;
            width: 8ch;
            text-align: right;
            padding-right: 2ch;
            color: #64748b;
            user-select: none;
            flex-shrink: 0;
        }

        /* Strand direction labels */

        .dna-direction {
            display: inline-block;
            width: 3ch;
            color: #64748b;
            font-size: inherit;
            user-select: none;
            flex-shrink: 0;
        }

        /* Nucleotide containers */

        .dna-bases {
            display: inline-flex;
            align-items: center;
            white-space: pre;
            font-family: inherit;
            font-size: inherit;
            font-weight: normal;
        }

        .dna-base {
            display: inline-block;
            width: 1ch;
            text-align: center;
            flex-shrink: 0;
        }

        /* Five-nucleotide spacing */

        .dna-space {
            display: inline-block;
            width: 1ch;
            flex-shrink: 0;
        }

        /* Ten-nucleotide spacing */

        .dna-space.wide {
            width: 2ch;
        }

        /* Complementary strand */

        .dna-complement {
            color: #475569;
        }

        /* End direction labels */

        .dna-end {
            display: inline-block;
            margin-left: 1ch;
            color: #64748b;
            user-select: none;
        }

        /* =================================================
           HORIZONTAL DNA BACKBONE
           ================================================= */

        .dna-backbone-row {
            min-height: 20px;
            height: 20px;
            line-height: 20px;
            user-select: none;
        }

        .dna-connection {
            position: relative;
            display: inline-flex;
            align-items: center;
            height: 20px;
            user-select: none;
        }

        /* Continuous horizontal line */

        .dna-connection::before {
            content: "";
            position: absolute;
            left: 0;
            right: 0;
            top: 50%;
            height: 2px;
            background: #737373;
            transform: translateY(-50%);
        }

        /* Individual nucleotide tick containers */

        .dna-connection .dna-base {
            position: relative;
            width: 1ch;
            height: 20px;
            flex-shrink: 0;
            color: transparent;
        }

        /* Standard nucleotide tick */

        .dna-connection .dna-base::after {
            content: "";
            position: absolute;
            left: 50%;
            top: 50%;
            width: 2px;
            height: 6px;
            background: #737373;
            transform: translate(-50%, -50%);
        }

        /* Every fifth nucleotide */

        .dna-connection .dna-base.tick-five::after {
            height: 12px;
        }

        /* Every tenth nucleotide */

        .dna-connection .dna-base.tick-ten::after {
            height: 18px;
        }

        /* =================================================
           COLOR LEGEND
           ================================================= */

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
        "Backbone and position ticks"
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

            const unknown =
                document.createElement("span");

            unknown.textContent = "N";
            unknown.style.color = baseColors.N;

            legend.append(unknown);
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
    // 8. FORMAT NUCLEOTIDES AND BACKBONE
    // ======================================================

    function makeBases(
        sequence,
        start,
        type,
        settings
    ) {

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

            container.setAttribute(
                "aria-hidden",
                "true"
            );
        }

        for (let i = 0; i < sequence.length; i++) {

            const original = sequence[i];

            let base = original;

            if (type === "complement") {

                base = complements[original] || "N";
            }

            const cell =
                document.createElement("span");

            cell.className = "dna-base";

            // Global nucleotide coordinate.

            const position = start + i + 1;

            cell.dataset.position = position;

            // Create backbone ticks.

            if (type === "connection") {

                cell.textContent = "";

                if (position % 10 === 0) {

                    cell.classList.add("tick-ten");

                } else if (position % 5 === 0) {

                    cell.classList.add("tick-five");
                }

            } else {

                cell.textContent = base;

                if (settings.colorBases) {

                    cell.style.color =
                        baseColors[base] || "#64748b";
                }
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

        if (type === "connection") {

            row.classList.add("dna-backbone-row");

            row.setAttribute(
                "aria-hidden",
                "true"
            );
        }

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
                start,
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

    // ======================================================
    // 10. RESPONSIVE SEQUENCE RENDERING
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

        // Automatically calculate available line width.

        basesPerLine = calculateBasesPerLine();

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

                // Optional horizontal backbone.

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

    renderViewer = renderAdvancedViewer;

    const originalSetMode = setMode;

    setMode = function (mode, focus = true) {

        originalSetMode(mode, focus);

        syncControls();
    };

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

    // ======================================================
    // 14. INITIALIZE RESPONSIVE VIEWER
    // ======================================================

    let resizeTimer = null;

    const sequenceResizeObserver =
        new ResizeObserver(() => {

            const doc = activeDocument();

            if (!doc || doc.mode !== "View") {
                return;
            }

            if (!viewer.clientWidth) {
                return;
            }

            clearTimeout(resizeTimer);

            resizeTimer = setTimeout(() => {

                const currentDoc = activeDocument();

                if (
                    !currentDoc ||
                    currentDoc.mode !== "View"
                ) {
                    return;
                }

                const newCapacity =
                    calculateBasesPerLine();

                if (newCapacity !== basesPerLine) {

                    renderAdvancedViewer();
                }

            }, 100);
        });

    sequenceResizeObserver.observe(viewer);

    syncControls();

    if (activeDocument()?.mode === "View") {

        renderAdvancedViewer();
    }

})();

// ==========================================================
// END OF PLASMIDLAB SEQUENCE VIEWER
// ==========================================================

// ==========================================================
// END OF PLASMIDLAB SEQUENCE VIEWER v0.2.3
// ==========================================================
