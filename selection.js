
// ==========================================================
// CloningDesk v0.2.4
// Interactive Nucleotide Selection
// Developed by Anish Sapkota
// ==========================================================

(function () {

    "use strict";

    const viewer = document.getElementById(
        "sequenceViewer"
    );

    const controls = document.getElementById(
        "advancedSequenceControls"
    );

    // ======================================================
    // 1. SELECTION STATE
    // ======================================================

    let dragging = false;
    let dragDocumentId = null;
    let dragPointerId = null;
    let highlighted = [];

    const selections = new WeakMap();

    const gcWeights = {
        A: 0,
        T: 0,
        G: 1,
        C: 1,
        R: 0.5,
        Y: 0.5,
        S: 1,
        W: 0,
        K: 0.5,
        M: 0.5,
        B: 2 / 3,
        D: 1 / 3,
        H: 1 / 3,
        V: 2 / 3,
        N: 0.5
    };

    function getSelectionState() {

        const doc = activeDocument();

        if (!doc) return null;

        const sequence = getSequence();

        let state = selections.get(doc);

        if (!state || state.sequence !== sequence) {

            state = {
                sequence: sequence,
                anchor: null,
                end: null
            };

            selections.set(doc, state);
        }

        return state;
    }

    function getRange() {

        const state = getSelectionState();

        if (
            !state ||
            state.anchor === null ||
            state.end === null
        ) {
            return null;
        }

        return {
            start: Math.min(state.anchor, state.end),
            end: Math.max(state.anchor, state.end)
        };
    }

    // ======================================================
    // 2. SELECTION STYLING
    // ======================================================

    const style = document.createElement("style");

    style.textContent = `

        #selectionToolbar {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 8px;
            padding: 10px 0;
            margin-bottom: 8px;
            border-top: 1px solid #dbe2e8;
        }

        #selectionToolbar input {
            width: 85px;
            padding: 7px;
            font-size: 12px;
            border: 1px solid #cbd5e1;
            border-radius: 4px;
        }

        #selectionToolbar label {
            font-size: 12px;
            color: #64748b;
        }

        #selectionStatistics {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 18px;
            padding: 10px 12px;
            margin-bottom: 10px;
            background: #f1f5f9;
            border: 1px solid #dbe2e8;
            border-radius: 5px;
            font-size: 12px;
        }

        .selection-stat {
            display: flex;
            flex-direction: column;
            gap: 4px;
        }

        .selection-stat span {
            color: #64748b;
            font-size: 11px;
        }

        .selection-stat strong {
            color: #153447;
            font-size: 14px;
        }

        #sequenceViewer .dna-base {
            cursor: crosshair;
            user-select: none;
        }

        #sequenceViewer .dna-base.selected-base {
            background: #bfdbfe;
            color: #1e3a8a !important;
        }

        #sequenceViewer
        .dna-connection
        .dna-base.selected-base {
            background: #bfdbfe;
        }

        #sequenceViewer
        .dna-connection
        .dna-base.selected-base::after {
            background: #2563eb;
        }

        #sequenceViewer.selecting {
            cursor: crosshair;
            user-select: none;
        }

        #selectionToolbar button:disabled {
            opacity: 0.45;
            cursor: default;
        }

        .selection-hint {
            color: #64748b;
            font-size: 11px;
        }

    `;

    document.head.append(style);

    // ======================================================
    // 3. CREATE SELECTION TOOLBAR
    // ======================================================

    const selectionToolbar =
        document.createElement("div");

    selectionToolbar.id = "selectionToolbar";

    controls.after(selectionToolbar);

    function createCoordinateInput(labelText) {

        const label = document.createElement("label");

        label.textContent = labelText;

        const input = document.createElement("input");

        input.type = "number";
        input.min = "1";
        input.step = "1";

        input.setAttribute(
            "aria-label",
            labelText
        );

        selectionToolbar.append(label, input);

        return input;
    }

    const startInput = createCoordinateInput("Start");

    const endInput = createCoordinateInput("End");

    function createButton(text, action) {

        const button = document.createElement("button");

        button.textContent = text;
        button.onclick = action;

        selectionToolbar.append(button);

        return button;
    }

    const selectButton = createButton(
        "Select region",
        selectCoordinates
    );

    const copySelectedButton = createButton(
        "Copy selected",
        copySelected
    );

    const clearButton = createButton(
        "Clear",
        clearSelection
    );

    const hint = document.createElement("span");

    hint.className = "selection-hint";

    hint.textContent =
        "Click and drag to select nucleotides";

    selectionToolbar.append(hint);

    // ======================================================
    // 4. CREATE STATISTICS PANEL
    // ======================================================

    const statistics =
        document.createElement("div");

    statistics.id = "selectionStatistics";

    selectionToolbar.after(statistics);

    function createStatistic(labelText) {

        const item = document.createElement("div");

        item.className = "selection-stat";

        const label = document.createElement("span");

        label.textContent = labelText;

        const value = document.createElement("strong");

        value.textContent = "—";

        item.append(label, value);

        statistics.append(item);

        return value;
    }

    const regionValue =
        createStatistic("Selected region");

    const lengthValue =
        createStatistic("Selected length");

    const gcValue =
        createStatistic("Selected GC");

    const ambiguousValue =
        createStatistic("Ambiguous bases");

    // ======================================================
    // 5. CALCULATE SELECTED-REGION STATISTICS
    // ======================================================

    function getSelectedSequence() {

        const range = getRange();

        if (!range) return "";

        return getSequence().slice(
            range.start - 1,
            range.end
        );
    }

    function updateStatistics() {

        const range = getRange();

        const sequence = getSelectedSequence();

        if (!range || !sequence.length) {

            regionValue.textContent = "—";
            lengthValue.textContent = "0 bp";
            gcValue.textContent = "—";
            ambiguousValue.textContent = "0";

            return;
        }

        let gcTotal = 0;
        let ambiguous = 0;

        for (const base of sequence) {

            gcTotal += gcWeights[base] || 0;

            if (!"ATGC".includes(base)) {
                ambiguous++;
            }
        }

        const gc =
            gcTotal / sequence.length * 100;

        const uncertainGC =
            /[RYKMBDHVN]/.test(sequence);

        regionValue.textContent =
            range.start.toLocaleString() +
            " – " +
            range.end.toLocaleString();

        lengthValue.textContent =
            sequence.length.toLocaleString() +
            " bp";

        gcValue.textContent =
            (uncertainGC ? "≈ " : "") +
            gc.toFixed(2) + "%";

        gcValue.title = uncertainGC
            ? "Estimated GC content"
            : "GC content";

        ambiguousValue.textContent =
            ambiguous.toLocaleString();
    }

    // ======================================================
    // 6. HIGHLIGHT SELECTED NUCLEOTIDES
    // ======================================================

    function renderSelection() {

        for (const cell of highlighted) {

            cell.classList.remove("selected-base");
        }

        highlighted = [];

        const range = getRange();

        if (!range) return;

        const cells = viewer.querySelectorAll(
            ".dna-base[data-position]"
        );

        for (const cell of cells) {

            const position = Number(
                cell.dataset.position
            );

            if (
                position >= range.start &&
                position <= range.end
            ) {

                cell.classList.add("selected-base");

                highlighted.push(cell);
            }
        }
    }

    // ======================================================
    // 7. SYNCHRONIZE SELECTION CONTROLS
    // ======================================================

    function syncSelection() {

        const doc = activeDocument();

        const visible =
            Boolean(doc && doc.mode === "View");

        selectionToolbar.hidden = !visible;
        statistics.hidden = !visible;

        if (!visible) {

            for (const cell of highlighted) {
                cell.classList.remove("selected-base");
            }

            highlighted = [];

            return;
        }

        const length = getSequence().length;

        startInput.max = String(length);
        endInput.max = String(length);

        startInput.disabled = !length;
        endInput.disabled = !length;
        selectButton.disabled = !length;

        const range = getRange();

        if (range) {

            startInput.value = range.start;
            endInput.value = range.end;

        } else {

            startInput.value = "";
            endInput.value = "";
        }

        copySelectedButton.disabled = !range;
        clearButton.disabled = !range;

        renderSelection();
        updateStatistics();
    }

    // ======================================================
    // 8. SET A SELECTION
    // ======================================================

    function setSelection(anchor, end) {

        const doc = activeDocument();

        if (!doc || doc.mode !== "View") return;

        const length = getSequence().length;

        if (!length) return;

        if (
            !Number.isInteger(anchor) ||
            !Number.isInteger(end)
        ) return;

        const state = getSelectionState();

        if (!state) return;

        state.anchor = Math.max(
            1,
            Math.min(length, anchor)
        );

        state.end = Math.max(
            1,
            Math.min(length, end)
        );

        syncSelection();
    }

    // ======================================================
    // 9. COORDINATE-BASED SELECTION
    // ======================================================

    function selectCoordinates() {

        const start = Number(startInput.value);
        const end = Number(endInput.value);

        const length = getSequence().length;

        if (
            !Number.isInteger(start) ||
            !Number.isInteger(end) ||
            start < 1 ||
            end < 1 ||
            start > length ||
            end > length
        ) {

            status(
                "Enter coordinates between 1 and " +
                length.toLocaleString() + ".",
                true
            );

            return;
        }

        setSelection(start, end);

        const range = getRange();

        const firstCell = viewer.querySelector(
            '.dna-base[data-position="' +
            range.start + '"]'
        );

        if (firstCell) {

            firstCell.scrollIntoView({
                block: "nearest",
                inline: "nearest"
            });
        }

        status(
            "Selected " +
            (range.end - range.start + 1) +
            " nucleotides."
        );
    }

    startInput.addEventListener(
        "keydown",
        event => {

            if (event.key === "Enter") {
                selectCoordinates();
            }
        }
    );

    endInput.addEventListener(
        "keydown",
        event => {

            if (event.key === "Enter") {
                selectCoordinates();
            }
        }
    );

    // ======================================================
    // 10. CLEAR SELECTION
    // ======================================================

    function clearSelection() {

        const state = getSelectionState();

        if (!state) return;

        state.anchor = null;
        state.end = null;

        syncSelection();

        status("Selection cleared.");
    }

    // ======================================================
    // 11. COPY SELECTED SEQUENCE
    // ======================================================

    async function copySelected() {

        const sequence = getSelectedSequence();

        if (!sequence.length) {

            status(
                "Select nucleotides first.",
                true
            );

            return;
        }

        try {

            await navigator.clipboard.writeText(
                sequence
            );

            status(
                sequence.length.toLocaleString() +
                " selected nucleotides copied."
            );

        } catch {

            status(
                "Unable to copy selected sequence.",
                true
            );
        }
    }

    // ======================================================
    // 12. FIND NUCLEOTIDE UNDER POINTER
    // ======================================================

    function positionFromElement(element) {

        if (!(element instanceof Element)) {
            return null;
        }

        const cell = element.closest(
            ".dna-base[data-position]"
        );

        if (!cell || !viewer.contains(cell)) {
            return null;
        }

        const position = Number(
            cell.dataset.position
        );

        return Number.isInteger(position)
            ? position
            : null;
    }

    // ======================================================
    // 13. START MOUSE OR POINTER SELECTION
    // ======================================================

    viewer.addEventListener(
        "pointerdown",
        event => {

            const doc = activeDocument();

            if (!doc || doc.mode !== "View") {
                return;
            }

            if (
                event.button !== 0 ||
                !event.isPrimary
            ) return;

            const position = positionFromElement(
                event.target
            );

            if (position === null) return;

            event.preventDefault();

            const state = getSelectionState();

            const anchor =
                event.shiftKey &&
                state.anchor !== null
                    ? state.anchor
                    : position;

            dragging = true;
            dragDocumentId = doc.id;
            dragPointerId = event.pointerId;

            viewer.classList.add("selecting");

            viewer.setPointerCapture(
                event.pointerId
            );

            setSelection(anchor, position);
        }
    );

    // ======================================================
    // 14. DRAG ACROSS NUCLEOTIDES AND ROWS
    // ======================================================

    viewer.addEventListener(
        "pointermove",
        event => {

            if (!dragging) return;

            if (
                event.pointerId !== dragPointerId
            ) return;

            const doc = activeDocument();

            if (
                !doc ||
                doc.id !== dragDocumentId ||
                doc.mode !== "View"
            ) {

                finishSelection();
                return;
            }

            const target =
                document.elementFromPoint(
                    event.clientX,
                    event.clientY
                );

            const position =
                positionFromElement(target);

            if (position === null) return;

            const state = getSelectionState();

            if (
                !state ||
                state.anchor === null ||
                state.end === position
            ) return;

            setSelection(
                state.anchor,
                position
            );
        }
    );

    // ======================================================
    // 15. FINISH POINTER SELECTION
    // ======================================================

    function finishSelection() {

        if (!dragging) return;

        const pointerId = dragPointerId;

        dragging = false;
        dragDocumentId = null;
        dragPointerId = null;

        viewer.classList.remove("selecting");

        if (
            pointerId !== null &&
            viewer.hasPointerCapture(pointerId)
        ) {

            viewer.releasePointerCapture(pointerId);
        }

        const range = getRange();

        if (range) {

            status(
                "Selected " +
                range.start.toLocaleString() +
                "–" +
                range.end.toLocaleString() +
                " | " +
                (range.end - range.start + 1)
                    .toLocaleString() +
                " bp"
            );
        }
    }

    viewer.addEventListener(
        "pointerup",
        finishSelection
    );

    viewer.addEventListener(
        "pointercancel",
        finishSelection
    );

    viewer.addEventListener(
        "lostpointercapture",
        finishSelection
    );

    // ======================================================
    // 16. KEYBOARD SHORTCUTS
    // ======================================================

    document.addEventListener(
        "keydown",
        event => {

            const doc = activeDocument();

            if (!doc || doc.mode !== "View") {
                return;
            }

            const sequenceTab =
                document.getElementById("sequenceTab");

            if (sequenceTab.hidden) return;

            const target = event.target;

            if (
                target instanceof Element &&
                target.closest(
                    "input, textarea, select, [contenteditable]"
                )
            ) return;

            if (event.key === "Escape") {

                if (getRange()) {

                    event.preventDefault();
                    clearSelection();
                }

                return;
            }

            if (!(event.ctrlKey || event.metaKey)) {
                return;
            }

            const key = event.key.toLowerCase();

            if (key === "c" && getRange()) {

                const nativeSelection =
                    window.getSelection();

                if (
                    nativeSelection &&
                    !nativeSelection.isCollapsed
                ) return;

                event.preventDefault();

                copySelected();
            }
        }
    );

    // ======================================================
    // 17. PRESERVE SELECTION AFTER VIEWER REDRAW
    // ======================================================

    const observer = new MutationObserver(() => {

        syncSelection();
    });

    observer.observe(viewer, {
        childList: true
    });

    // ======================================================
    // 18. INTEGRATE WITH EXISTING VIEW AND EDIT MODES
    // ======================================================

    const previousSetMode = setMode;

    setMode = function (mode, focus = true) {

        previousSetMode(mode, focus);

        syncSelection();
    };

    const previousClearWorkspace = clearWorkspace;

    clearWorkspace = function () {

        previousClearWorkspace();

        syncSelection();
    };

    // ======================================================
    // 19. UPDATE VERSION LABELS
    // ======================================================

    const version =
        document.querySelector(".version");

    if (version) {

        version.textContent = "v0.2.4";
    }

    const footerVersion =
        document.querySelector(
            "footer span:last-child"
        );

    if (footerVersion) {

        footerVersion.textContent =
            "CloningDesk v0.2.4";
    }

    // ======================================================
    // 20. INITIALIZE
    // ======================================================

    syncSelection();

})();

// ==========================================================
// END OF CloningDesk SELECTION MODULE v0.2.4
// ==========================================================
