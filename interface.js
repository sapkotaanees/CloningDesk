
// ==========================================================
// CloningDesk v0.2.5
// Compact Professional Interface
// Developed by Anish Sapkota
// ==========================================================

(function () {

    "use strict";

    const byId = id => document.getElementById(id);

    const workspace = document.querySelector(".workspace");
    const titlebar = document.querySelector(".titlebar");
    const toolbar = document.querySelector(".toolbar");
    const explorer = byId("explorer");
    const properties = byId("properties");
    const footer = document.querySelector("footer");
    const documentTabs = byId("documentTabs");
    const modeToolbar = byId("sequenceModeToolbar");
    const advancedControls = byId("advancedSequenceControls");
    const selectionToolbar = byId("selectionToolbar");
    const selectionStatistics = byId("selectionStatistics");

    const storageKey = "CloningDesk-interface-v025";

    // ======================================================
    // 1. INTERFACE SETTINGS
    // ======================================================

    const defaults = {
        explorerVisible: true,
        explorerWidth: 190,
        propertiesVisible: false,
        propertiesHeight: 155
    };

    let settings = { ...defaults };

    try {

        const saved = JSON.parse(
            localStorage.getItem(storageKey) || "{}"
        );

        settings = {
            ...defaults,
            ...saved
        };

    } catch {

        settings = { ...defaults };
    }

    settings.explorerWidth = Math.max(
        120,
        Math.min(450, Number(settings.explorerWidth) || 190)
    );

    settings.propertiesHeight = Math.max(
        100,
        Math.min(400, Number(settings.propertiesHeight) || 155)
    );

    let selectionVisible = false;
    let focusMode = false;
    let previousVisibility = null;

    function saveSettings() {

        try {

            const saved = { ...settings };

            if (focusMode && previousVisibility) {
                Object.assign(saved, previousVisibility);
            }

            localStorage.setItem(
                storageKey,
                JSON.stringify(saved)
            );

        } catch {
            // Interface remains usable without storage.
        }
    }

    // ======================================================
    // 2. COMPACT INTERFACE STYLING
    // ======================================================

    const style = document.createElement("style");

    style.textContent = `

        [hidden] {
            display: none !important;
        }

        body {
            font-size: 12px;
        }

        /* TOP TITLE BAR */

        .titlebar {
            height: 32px;
            min-height: 32px;
            padding: 0 8px;
            gap: 8px;
            overflow: hidden;
        }

        .brand {
            font-size: 14px;
            white-space: nowrap;
        }

        .version {
            font-size: 10px;
            white-space: nowrap;
        }

        /* DOCUMENT TABS IN TITLE BAR */

        #documentTabs {
            flex: 1;
            min-width: 0;
            height: 32px;
            min-height: 32px;
            background: transparent;
            border: none;
            overflow-x: auto;
            overflow-y: hidden;
            scrollbar-width: thin;
        }

        .document-tab {
            min-width: 80px;
            max-width: 210px;
            padding: 0 5px;
            gap: 3px;
            border-right: 1px solid #36596b;
            border-top: 2px solid transparent;
        }

        .document-tab.active {
            background: #36596b;
            border-top-color: #5eead4;
        }

        .document-label {
            color: #e2e8f0;
            padding: 4px 5px;
            font-size: 11px;
        }

        .document-label:hover {
            color: white;
            background: #36596b;
        }

        .document-close {
            color: #cbd5e1;
            padding: 0 4px;
            font-size: 14px;
        }

        .document-add {
            color: white;
            font-size: 17px;
            padding: 0 9px;
        }

        .document-add:hover {
            background: #36596b;
        }

        /* COMPACT MENU BAR */

        .toolbar {
            min-height: 26px;
            padding: 0 6px;
            gap: 0;
            background: #e8edf3;
            flex-wrap: nowrap;
            overflow: visible;
            position: relative;
            z-index: 100;
        }

        .menu-root {
            position: relative;
            flex-shrink: 0;
        }

        .menu-trigger {
            background: transparent;
            border: none;
            border-radius: 0;
            padding: 5px 11px;
            font-size: 12px;
            line-height: 16px;
        }

        .menu-trigger:hover,
        .menu-trigger.open {
            background: #cbd5e1;
        }

        .menu-popup {
            position: fixed;
            min-width: 220px;
            max-width: calc(100vw - 12px);
            max-height: calc(100vh - 70px);
            overflow: auto;
            padding: 4px;
            background: white;
            border: 1px solid #cbd5e1;
            border-radius: 4px;
            box-shadow: 0 5px 16px #0002;
            z-index: 1000;
        }

        .menu-item {
            display: flex;
            align-items: center;
            width: 100%;
            gap: 8px;
            border: none;
            border-radius: 3px;
            padding: 7px 8px;
            text-align: left;
            font-size: 12px;
            background: white;
        }

        .menu-item:hover:not(:disabled) {
            background: #dcefeb;
        }

        .menu-item:disabled {
            opacity: 0.4;
            cursor: default;
        }

        .menu-check {
            width: 14px;
            flex-shrink: 0;
            color: #0d9488;
        }

        .menu-text {
            flex: 1;
        }

        .menu-shortcut {
            font-size: 10px;
            color: #64748b;
            white-space: nowrap;
        }

        .menu-separator {
            height: 1px;
            background: #e2e8f0;
            margin: 4px;
        }

        /* MAIN WORKSPACE */

        .workspace {
            display: grid;
            grid-template-columns:
                var(--explorer-size, 190px)
                var(--explorer-divider, 5px)
                minmax(0, 1fr) !important;
            grid-template-rows: minmax(0, 1fr);
            flex: 1;
            min-height: 0;
            overflow: hidden;
        }

        .workspace > .activity-bar {
            display: none;
        }

        .workspace > #explorer {
            grid-column: 1;
            grid-row: 1;
            visibility: visible;
            padding: 8px;
            overflow: auto;
        }

        .workspace > main {
            grid-column: 3;
            grid-row: 1;
            min-width: 0;
            min-height: 0;
        }

        #explorerResize {
            grid-column: 2;
            grid-row: 1;
            background: #dce4ec;
            cursor: col-resize;
            touch-action: none;
        }

        #explorerResize:hover {
            background: #0d9488;
        }

        .explorer-heading {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
            margin-bottom: 8px;
        }

        .explorer-heading h3 {
            margin: 0;
        }

        .compact-close {
            background: transparent;
            border: none;
            padding: 0 5px;
            font-size: 16px;
            color: #64748b;
        }

        .compact-close:hover {
            color: #dc2626;
            background: #fee2e2;
        }

        .section-heading {
            padding: 4px;
            font-size: 11px;
        }

        /* HIDE REDUNDANT DOCUMENT NAME BAR */

        .document-header {
            display: none;
        }

        /* WORKSPACE NAVIGATION */

        .tabs {
            min-height: 28px;
            padding: 0 6px;
            gap: 1px;
            align-items: center;
        }

        .tabs button {
            padding: 5px 10px;
            font-size: 11px;
            line-height: 16px;
        }

        #compactViewControls {
            display: flex;
            align-items: center;
            gap: 4px;
            margin-left: auto;
            padding: 0 3px;
            flex-shrink: 0;
        }

        #compactViewControls button {
            border: 1px solid #cbd5e1;
            border-radius: 3px;
            padding: 2px 7px;
            line-height: 16px;
            font-size: 11px;
            background: white;
        }

        #compactViewControls button.active {
            background: #0d9488;
            color: white;
            border-color: #0d9488;
        }

        /* REMOVE PERMANENT SEQUENCE TOOLBARS */

        #sequenceModeToolbar {
            display: none !important;
        }

        #advancedSequenceControls {
            display: none !important;
        }

        #selectionStatistics {
            display: none !important;
        }

        #sequenceViewLegend {
            display: none !important;
        }

        #sequenceTab .panel-heading {
            display: none;
        }

        #sequenceTab {
            padding: 5px 7px;
        }

        #sequenceViewer {
            padding: 5px;
            border: none;
            max-height: none;
            border-radius: 0;
        }

        /* OPTIONAL SELECTION TOOLS */

        #selectionToolbar {
            display: none;
            padding: 3px 5px;
            margin: 0 0 5px;
            gap: 5px;
            border: 1px solid #dbe2e8;
            border-radius: 3px;
            background: #f1f5f9;
            align-items: center;
            flex-wrap: wrap;
        }

        #selectionToolbar.selection-expanded {
            display: flex;
        }

        #selectionToolbar button {
            padding: 3px 7px;
            font-size: 11px;
        }

        #selectionToolbar input {
            width: 70px;
            height: 24px;
            padding: 3px 5px;
            font-size: 11px;
        }

        .selection-hint {
            display: none;
        }

        /* BOTTOM PROPERTIES PANEL */

        body > #properties {
            flex-shrink: 0;
            min-height: 0;
            width: 100%;
            padding: 0 10px 8px;
            background: #f1f5f9;
            border: none;
            border-top: 1px solid #cbd5e1;
            overflow: auto;
        }

        #propertiesResize {
            height: 5px;
            margin: 0 -10px 5px;
            background: #dce4ec;
            cursor: row-resize;
            touch-action: none;
        }

        #propertiesResize:hover {
            background: #0d9488;
        }

        .bottom-properties-heading {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 6px;
        }

        .bottom-properties-heading h3 {
            margin: 0;
            font-size: 11px;
        }

        .bottom-property-row {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 15px;
        }

        #properties .property {
            margin: 0;
            min-width: 90px;
        }

        #properties .property label {
            margin-bottom: 3px;
            font-size: 10px;
        }

        #properties .property strong {
            font-size: 13px;
        }

        #properties select {
            padding: 3px 6px;
            font-size: 11px;
        }

        #properties .composition-panel {
            padding-top: 6px;
            margin-top: 7px;
        }

        #properties .composition-panel h3 {
            display: none;
        }

        #composition {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 5px;
        }

        #composition .nucleotide {
            display: flex;
            align-items: center;
            gap: 5px;
            padding: 3px 7px;
            border-radius: 3px;
        }

        #composition .nucleotide strong {
            font-size: 12px;
        }

        #composition .nucleotide p {
            margin: 0;
            font-size: 11px;
        }

        #composition .nucleotide small {
            font-size: 10px;
        }

        /* BOTTOM STATUS BAR */

        footer {
            min-height: 23px;
            padding: 2px 8px;
            gap: 10px;
            font-size: 10px;
            flex-wrap: wrap;
        }

        #compactStatus {
            display: flex;
            align-items: center;
            gap: 12px;
            flex: 1;
            flex-wrap: wrap;
        }

        #selectionSummary {
            color: #bfdbfe;
        }

        #status {
            font-size: 10px;
            opacity: 0.85;
        }

        #propertiesToggle {
            background: transparent;
            color: white;
            border: none;
            padding: 2px 6px;
            font-size: 11px;
        }

        #propertiesToggle:hover {
            background: #36596b;
        }

        body.interface-resizing {
            user-select: none;
        }

        @media (max-width: 650px) {

            .menu-trigger {
                padding: 4px 7px;
            }

            .tabs {
                overflow-x: auto;
            }

            #compactStatus {
                gap: 5px;
            }
        }

    `;

    document.head.append(style);

    // ======================================================
    // 3. MOVE DOCUMENT TABS INTO TITLE BAR
    // ======================================================

    titlebar.append(documentTabs);

    documentTabs.addEventListener(
        "dblclick",
        event => {

            const label = event.target.closest(
                ".document-label"
            );

            if (!label) return;

            const tab = label.closest(".document-tab");

            if (!tab) return;

            const tabs = Array.from(
                documentTabs.querySelectorAll(".document-tab")
            );

            const index = tabs.indexOf(tab);

            if (index < 0 || !documents[index]) return;

            activateDocument(documents[index].id);

            renameDocument();
        }
    );

    function renameDocument() {

        const doc = activeDocument();

        if (!doc) return;

        const name = window.prompt(
            "Rename DNA document:",
            doc.name
        );

        if (name === null) return;

        const cleaned = name.trim();

        if (!cleaned) return;

        byId("sequenceName").value = cleaned;

        byId("sequenceName").dispatchEvent(
            new Event("input", { bubbles: true })
        );
    }

    // ======================================================
    // 4. CREATE BOTTOM PROPERTIES PANEL
    // ======================================================

    footer.before(properties);

    const propertyHeading = properties.querySelector("h3");

    const propertyHeader = document.createElement("div");

    propertyHeader.className =
        "bottom-properties-heading";

    propertyHeading.before(propertyHeader);

    const closeProperties = document.createElement("button");

    closeProperties.className = "compact-close";
    closeProperties.textContent = "×";
    closeProperties.title = "Hide Properties";

    closeProperties.onclick = () => {
        toggleProperties(false);
    };

    propertyHeader.append(
        propertyHeading,
        closeProperties
    );

    const propertyRow = document.createElement("div");

    propertyRow.className = "bottom-property-row";

    propertyHeader.after(propertyRow);

    Array.from(
        properties.querySelectorAll(".property")
    ).forEach(item => {

        propertyRow.append(item);
    });

    const propertiesResize = document.createElement("div");

    propertiesResize.id = "propertiesResize";

    propertiesResize.title =
        "Drag to resize Properties";

    properties.prepend(propertiesResize);

    // ======================================================
    // 5. EXPLORER CONTROLS
    // ======================================================

    const explorerHeading = explorer.querySelector("h3");

    const explorerHeader = document.createElement("div");

    explorerHeader.className = "explorer-heading";

    explorerHeading.before(explorerHeader);

    const closeExplorer = document.createElement("button");

    closeExplorer.className = "compact-close";
    closeExplorer.textContent = "×";
    closeExplorer.title = "Hide Explorer";

    closeExplorer.onclick = () => {
        toggleExplorer(false);
    };

    explorerHeader.append(
        explorerHeading,
        closeExplorer
    );

    const explorerResize = document.createElement("div");

    explorerResize.id = "explorerResize";

    explorerResize.title =
        "Drag to resize Explorer";

    explorer.after(explorerResize);

    // ======================================================
    // 6. APPLY WORKSPACE SETTINGS
    // ======================================================

    function applyLayout() {

        const maxExplorerWidth = Math.max(
            0,
            workspace.clientWidth - 240
        );

        const width = settings.explorerVisible
            ? Math.min(
                settings.explorerWidth,
                maxExplorerWidth
            )
            : 0;

        workspace.style.setProperty(
            "--explorer-size",
            width + "px"
        );

        workspace.style.setProperty(
            "--explorer-divider",
            width > 0 ? "5px" : "0px"
        );

        explorer.hidden = width === 0;

        explorerResize.hidden = width === 0;

        properties.hidden =
            !settings.propertiesVisible;

        properties.style.height =
            Math.min(
                settings.propertiesHeight,
                Math.max(70, window.innerHeight - 230)
            ) + "px";

        propertiesToggle.textContent =
            settings.propertiesVisible
                ? "Properties ▼"
                : "Properties ▲";

        propertiesToggle.setAttribute(
            "aria-expanded",
            String(settings.propertiesVisible)
        );

        saveSettings();
    }

    function leaveFocusMode() {

        if (!focusMode) return;

        Object.assign(
            settings,
            previousVisibility || {}
        );

        previousVisibility = null;
        focusMode = false;
    }

    function toggleExplorer(force) {

        leaveFocusMode();

        settings.explorerVisible =
            typeof force === "boolean"
                ? force
                : !settings.explorerVisible;

        applyLayout();
    }

    function toggleProperties(force) {

        leaveFocusMode();

        settings.propertiesVisible =
            typeof force === "boolean"
                ? force
                : !settings.propertiesVisible;

        applyLayout();
    }

    function toggleFocus() {

        if (!focusMode) {

            previousVisibility = {
                explorerVisible:
                    settings.explorerVisible,

                propertiesVisible:
                    settings.propertiesVisible
            };

            settings.explorerVisible = false;
            settings.propertiesVisible = false;

            focusMode = true;

        } else {

            leaveFocusMode();
        }

        applyLayout();
    }

    function resetLayout() {

        settings = { ...defaults };

        focusMode = false;
        previousVisibility = null;

        applyLayout();
    }

    // ======================================================
    // 7. DRAG TO RESIZE PANELS
    // ======================================================

    function makeResizable(handle, direction) {

        let drag = null;

        handle.addEventListener(
            "pointerdown",
            event => {

                if (event.button !== 0) return;

                event.preventDefault();

                drag = {
                    x: event.clientX,
                    y: event.clientY,
                    width:
                        explorer.getBoundingClientRect().width,
                    height:
                        properties.getBoundingClientRect().height
                };

                handle.setPointerCapture(event.pointerId);

                document.body.classList.add(
                    "interface-resizing"
                );
            }
        );

        handle.addEventListener(
            "pointermove",
            event => {

                if (!drag) return;

                if (direction === "horizontal") {

                    const width =
                        drag.width +
                        event.clientX -
                        drag.x;

                    settings.explorerWidth =
                        Math.max(
                            120,
                            Math.min(450, width)
                        );

                } else {

                    const height =
                        drag.height +
                        drag.y -
                        event.clientY;

                    settings.propertiesHeight =
                        Math.max(
                            100,
                            Math.min(400, height)
                        );
                }

                applyLayout();
            }
        );

        function finish() {

            drag = null;

            document.body.classList.remove(
                "interface-resizing"
            );

            saveSettings();
        }

        handle.addEventListener(
            "pointerup",
            finish
        );

        handle.addEventListener(
            "pointercancel",
            finish
        );

        handle.addEventListener(
            "lostpointercapture",
            finish
        );

        handle.addEventListener(
            "dblclick",
            () => {

                if (direction === "horizontal") {

                    settings.explorerWidth =
                        defaults.explorerWidth;

                } else {

                    settings.propertiesHeight =
                        defaults.propertiesHeight;
                }

                applyLayout();
            }
        );
    }

    makeResizable(
        explorerResize,
        "horizontal"
    );

    makeResizable(
        propertiesResize,
        "vertical"
    );

    // ======================================================
    // 8. COMPACT STATUS BAR
    // ======================================================

    const originalStatus = byId("status");

    const statusContainer = document.createElement("div");

    statusContainer.id = "compactStatus";

    const sequenceSummary = document.createElement("span");

    sequenceSummary.id = "sequenceSummary";

    const selectionSummary = document.createElement("span");

    selectionSummary.id = "selectionSummary";

    const propertiesToggle = document.createElement("button");

    propertiesToggle.id = "propertiesToggle";

    propertiesToggle.onclick = () => {
        toggleProperties();
    };

    footer.replaceChildren(
        statusContainer,
        propertiesToggle
    );

    statusContainer.append(
        sequenceSummary,
        selectionSummary,
        originalStatus
    );

    function updateStatusBar() {

        const doc = activeDocument();

        if (!doc) {

            sequenceSummary.textContent =
                "No open document";

            selectionSummary.textContent = "";

            return;
        }

        const length = byId("length").textContent;

        const gc = byId("gc").textContent;

        const topology = byId("topology").value;

        sequenceSummary.textContent =
            length + " | " +
            topology + " | GC: " +
            gc;

        const values = selectionStatistics
            .querySelectorAll(".selection-stat strong");

        const region = values[0]?.textContent || "—";

        const selectedLength =
            values[1]?.textContent || "0 bp";

        const selectedGC =
            values[2]?.textContent || "—";

        selectionSummary.textContent =
            doc.mode === "View" &&
            region !== "—" &&
            selectedLength !== "0 bp"
                ? "Selected: " +
                  region + " | " +
                  selectedLength + " | GC: " +
                  selectedGC
                : "";
    }

    // ======================================================
    // 9. ACCESS EXISTING VIEWER CONTROLS
    // ======================================================

    const modeButtons = Array.from(
        modeToolbar.querySelectorAll("button")
    );

    const originalViewButton = modeButtons.find(
        b => /^View( nucleotides)?$/.test(
            b.textContent.trim()
        )
    );

    const originalEditButton = modeButtons.find(
        b => /^Edit( nucleotides)?$/.test(
            b.textContent.trim()
        )
    );

    const originalCopyButton = modeButtons.find(
        b => /^Copy (sequence|all)$/.test(
            b.textContent.trim()
        )
    );

    const strandButtons = Array.from(
        advancedControls.querySelectorAll("button")
    );

    const singleStrandButton = strandButtons[0];
    const doubleStrandButton = strandButtons[1];

    const displayCheckboxes = Array.from(
        advancedControls.querySelectorAll(
            'input[type="checkbox"]'
        )
    );

    const backboneCheckbox = displayCheckboxes[0];
    const colorCheckbox = displayCheckboxes[1];

    const selectionButtons = Array.from(
        selectionToolbar.querySelectorAll("button")
    );

    const copySelectedButton = selectionButtons.find(
        b => b.textContent.trim() === "Copy selected"
    );

    const clearSelectedButton = selectionButtons.find(
        b => b.textContent.trim() === "Clear"
    );

    function clickControl(control) {

        if (control && !control.disabled) {
            control.click();
        }

        refreshInterface();
    }

    function changeCheckbox(control) {

        if (!control || control.disabled) return;

        control.checked = !control.checked;

        control.dispatchEvent(
            new Event("change", { bubbles: true })
        );

        refreshInterface();
    }

    // ======================================================
    // 10. HIDEABLE SELECTION TOOLS
    // ======================================================

    const selectionClose = document.createElement("button");

    selectionClose.textContent = "×";

    selectionClose.title = "Hide selection tools";

    selectionClose.onclick = () => {
        toggleSelection(false);
    };

    selectionToolbar.append(selectionClose);

    function toggleSelection(force) {

        const doc = activeDocument();

        if (!doc) return;

        if (doc.mode !== "View") {

            setMode("View");
        }

        showTab("sequence");

        doc.workspaceTab = "sequence";

        selectionVisible =
            typeof force === "boolean"
                ? force
                : !selectionVisible;

        refreshInterface();
    }

    function selectAll() {

        const doc = activeDocument();

        if (!doc || !getSequence().length) return;

        if (doc.mode !== "View") {
            setMode("View");
        }

        showTab("sequence");

        doc.workspaceTab = "sequence";

        const inputs = selectionToolbar.querySelectorAll(
            'input[type="number"]'
        );

        if (inputs.length < 2) return;

        inputs[0].value = 1;
        inputs[1].value = getSequence().length;

        const button = selectionButtons.find(
            b => /^Select( region)?$/.test(
                b.textContent.trim()
            )
        );

        clickControl(button);
    }

    // ======================================================
    // 11. COMPACT VIEW CONTROLS
    // ======================================================

    const quickControls = document.createElement("div");

    quickControls.id = "compactViewControls";

    document.querySelector(".tabs").append(
        quickControls
    );

    function quickButton(text, title, action) {

        const button = document.createElement("button");

        button.textContent = text;
        button.title = title;
        button.onclick = action;

        quickControls.append(button);

        return button;
    }

    const quickMode = quickButton(
        "View",
        "Switch between View and Edit modes",
        () => {

            const doc = activeDocument();

            if (!doc) return;

            setMode(
                doc.mode === "View"
                    ? "Edit"
                    : "View"
            );

            refreshInterface();
        }
    );

    const quickStrand = quickButton(
        "dsDNA",
        "Switch strand display",
        () => {

            const doc = activeDocument();

            if (!doc) return;

            if (doc.mode !== "View") {
                setMode("View");
            }

            const doubleStranded =
                doc.sequenceViewSettings
                    ?.doubleStranded !== false;

            clickControl(
                doubleStranded
                    ? singleStrandButton
                    : doubleStrandButton
            );
        }
    );

    const quickSelection = quickButton(
        "Select",
        "Show or hide selection tools",
        () => toggleSelection()
    );

    // ======================================================
    // 12. DROPDOWN MENU SYSTEM
    // ======================================================

    let currentMenu = null;

    function closeMenus() {

        document.querySelectorAll(".menu-popup")
            .forEach(popup => {

                popup.hidden = true;
            });

        document.querySelectorAll(".menu-trigger")
            .forEach(trigger => {

                trigger.classList.remove("open");

                trigger.setAttribute(
                    "aria-expanded",
                    "false"
                );
            });

        currentMenu = null;
    }

    function createMenu(name, items) {

        const root = document.createElement("div");

        root.className = "menu-root";

        const trigger = document.createElement("button");

        trigger.className = "menu-trigger";
        trigger.textContent = name;

        trigger.setAttribute(
            "aria-expanded",
            "false"
        );

        const popup = document.createElement("div");

        popup.className = "menu-popup";
        popup.hidden = true;

        function renderMenu() {

            popup.replaceChildren();

            for (const item of items) {

                if (item === null) {

                    const separator =
                        document.createElement("div");

                    separator.className =
                        "menu-separator";

                    popup.append(separator);

                    continue;
                }

                const button =
                    document.createElement("button");

                button.className = "menu-item";

                button.disabled =
                    typeof item.disabled === "function"
                        ? item.disabled()
                        : Boolean(item.disabled);

                const check =
                    document.createElement("span");

                check.className = "menu-check";

                check.textContent =
                    item.checked && item.checked()
                        ? "✓"
                        : "";

                const text =
                    document.createElement("span");

                text.className = "menu-text";
                text.textContent = item.label;

                const shortcut =
                    document.createElement("span");

                shortcut.className = "menu-shortcut";

                shortcut.textContent =
                    item.shortcut || "";

                button.append(
                    check,
                    text,
                    shortcut
                );

                button.onclick = () => {

                    closeMenus();

                    if (item.action) {
                        item.action();
                    }

                    refreshInterface();
                };

                popup.append(button);
            }
        }

        trigger.onclick = event => {

            event.stopPropagation();

            const wasOpen = currentMenu === root;

            closeMenus();

            if (wasOpen) return;

            renderMenu();

            popup.hidden = false;

            const rect =
                trigger.getBoundingClientRect();

            popup.style.top =
                rect.bottom + "px";

            popup.style.left =
                Math.max(
                    4,
                    Math.min(
                        rect.left,
                        window.innerWidth -
                        popup.offsetWidth - 6
                    )
                ) + "px";

            trigger.classList.add("open");

            trigger.setAttribute(
                "aria-expanded",
                "true"
            );

            currentMenu = root;
        };

        root.append(trigger, popup);

        toolbar.append(root);
    }

    // ======================================================
    // 13. FILE MENU
    // ======================================================

    const noDocument = () => !activeDocument();

    createMenu("File", [

        {
            label: "New sequence",
            shortcut: "Ctrl+Alt+N",
            action: () => byId("newBtn").click()
        },

        {
            label: "Open / Import",
            shortcut: "Ctrl+O",
            action: () => byId("importBtn").click()
        },

        null,

        {
            label: "Save",
            shortcut: "Ctrl+S",
            disabled: noDocument,
            action: () => byId("saveBtn").click()
        },

        {
            label: "Save As",
            disabled: true
        },

        {
            label: "Rename document",
            disabled: noDocument,
            action: renameDocument
        },

        null,

        {
            label: "Export FASTA",
            disabled: noDocument,
            action: () => byId("exportBtn").click()
        },

        {
            label: "Export GenBank (planned)",
            disabled: true
        },

        {
            label: "Export .dna (planned)",
            disabled: true
        },

        null,

        {
            label: "Close document",
            disabled: noDocument,
            action: () => {

                const doc = activeDocument();

                if (doc) {
                    closeDocument(doc.id);
                }
            }
        }
    ]);

    // ======================================================
    // 14. EDIT MENU
    // ======================================================

    createMenu("Edit", [

        {
            label: "View nucleotides",
            disabled: noDocument,
            action: () => {

                showTab("sequence");

                if (activeDocument()) {
                    activeDocument().workspaceTab = "sequence";
                }

                clickControl(originalViewButton);
            }
        },

        {
            label: "Edit nucleotides",
            disabled: noDocument,
            action: () => {

                showTab("sequence");

                if (activeDocument()) {
                    activeDocument().workspaceTab = "sequence";
                }

                clickControl(originalEditButton);
            }
        },

        null,

        {
            label: "Copy entire sequence",
            disabled: noDocument,
            action: () => clickControl(originalCopyButton)
        },

        {
            label: "Copy selected sequence",
            disabled: () =>
                !copySelectedButton ||
                copySelectedButton.disabled,

            action: () =>
                clickControl(copySelectedButton)
        },

        null,

        {
            label: "Undo (planned)",
            disabled: true
        },

        {
            label: "Redo (planned)",
            disabled: true
        }
    ]);

    // ======================================================
    // 15. VIEW MENU
    // ======================================================

    createMenu("View", [

        {
            label: "Sequence Explorer",
            checked: () => settings.explorerVisible,
            shortcut: "Ctrl+Alt+E",
            action: () => toggleExplorer()
        },

        {
            label: "Properties panel",
            checked: () => settings.propertiesVisible,
            shortcut: "Ctrl+Alt+P",
            action: () => toggleProperties()
        },

        {
            label: "Focus mode",
            checked: () => focusMode,
            shortcut: "Ctrl+Alt+F",
            action: toggleFocus
        },

        {
            label: "Reset layout",
            action: resetLayout
        },

        null,

        {
            label: "Single-stranded view",
            disabled: noDocument,
            checked: () =>
                activeDocument()
                    ?.sequenceViewSettings
                    ?.doubleStranded === false,

            action: () => {

                showTab("sequence");

                if (activeDocument()) {
                    activeDocument().workspaceTab = "sequence";
                }

                setMode("View");

                clickControl(singleStrandButton);
            }
        },

        {
            label: "Double-stranded view",
            disabled: noDocument,
            checked: () =>
                activeDocument()
                    ?.sequenceViewSettings
                    ?.doubleStranded !== false,

            action: () => {

                showTab("sequence");

                if (activeDocument()) {
                    activeDocument().workspaceTab = "sequence";
                }

                setMode("View");

                clickControl(doubleStrandButton);
            }
        },

        {
            label: "Backbone and position ticks",
            disabled: () =>
                noDocument() ||
                backboneCheckbox.disabled,

            checked: () =>
                backboneCheckbox.checked,

            action: () =>
                changeCheckbox(backboneCheckbox)
        },

        {
            label: "Color nucleotides",
            disabled: noDocument,

            checked: () =>
                colorCheckbox.checked,

            action: () =>
                changeCheckbox(colorCheckbox)
        },

        null,

        {
            label: "Selection tools",
            checked: () => selectionVisible,
            disabled: noDocument,
            action: () => toggleSelection()
        }
    ]);

    // ======================================================
    // 16. SELECT MENU
    // ======================================================

    createMenu("Select", [

        {
            label: "Show / Hide selection tools",
            checked: () => selectionVisible,
            disabled: noDocument,
            action: () => toggleSelection()
        },

        {
            label: "Select by coordinates",
            disabled: noDocument,

            action: () => {

                toggleSelection(true);

                selectionToolbar.querySelector(
                    'input[type="number"]'
                )?.focus();
            }
        },

        {
            label: "Select all nucleotides",
            disabled: noDocument,
            action: selectAll
        },

        null,

        {
            label: "Copy selected",
            shortcut: "Ctrl+C",

            disabled: () =>
                !copySelectedButton ||
                copySelectedButton.disabled,

            action: () =>
                clickControl(copySelectedButton)
        },

        {
            label: "Clear selection",
            shortcut: "Esc",

            disabled: () =>
                !clearSelectedButton ||
                clearSelectedButton.disabled,

            action: () =>
                clickControl(clearSelectedButton)
        }
    ]);

    // ======================================================
    // 17. TOOLS AND HELP MENUS
    // ======================================================

    createMenu("Tools", [

        {
            label: "Sequence search (planned)",
            disabled: true
        },

        {
            label: "Feature annotations (planned)",
            disabled: true
        },

        {
            label: "Restriction enzymes (planned)",
            disabled: true
        }
    ]);

    createMenu("Help", [

        {
            label: "About CloningDesk",

            action: () => {

                window.alert(
                    "CloningDesk v0.2.5\n\n" +
                    "Molecular Biology Workspace\n" +
                    "Developed by Anish Sapkota\n\n" +
                    "Browser-based DNA visualization.\n" +
                    "Sequences are processed locally."
                );
            }
        },

        {
            label: "Keyboard shortcuts",

            action: () => {

                window.alert(
                    "Keyboard shortcuts\n\n" +
                    "Ctrl+S: Save\n" +
                    "Ctrl+O: Open / Import\n" +
                    "Ctrl+Alt+N: New document\n" +
                    "Ctrl+Alt+E: Explorer\n" +
                    "Ctrl+Alt+P: Properties\n" +
                    "Ctrl+Alt+F: Focus mode\n" +
                    "Ctrl+C: Copy selected DNA\n" +
                    "Esc: Clear selection"
                );
            }
        }
    ]);

    // ======================================================
    // 18. CLOSE DROPDOWN MENUS
    // ======================================================

    document.addEventListener(
        "click",
        event => {

            if (!event.target.closest(".menu-root")) {
                closeMenus();
            }
        }
    );

    document.addEventListener(
        "keydown",
        event => {

            if (event.key === "Escape") {
                closeMenus();
            }

            if (
                !(event.ctrlKey || event.metaKey) ||
                !event.altKey
            ) return;

            const key = event.key.toLowerCase();

            if (key === "e") {

                event.preventDefault();
                toggleExplorer();
            }

            if (key === "p") {

                event.preventDefault();
                toggleProperties();
            }

            if (key === "f") {

                event.preventDefault();
                toggleFocus();
            }
        }
    );

    // ======================================================
    // 19. SYNCHRONIZE COMPACT INTERFACE
    // ======================================================

    function refreshInterface() {

        const doc = activeDocument();

        const sequenceTab =
            byId("sequenceTab");

        const viewing =
            Boolean(doc && doc.mode === "View");

        quickControls.hidden =
            sequenceTab.hidden;

        quickMode.disabled = !doc;
        quickStrand.disabled = !doc;
        quickSelection.disabled = !doc;

        quickMode.textContent =
            viewing ? "View" : "Edit";

        quickMode.classList.toggle(
            "active",
            !viewing && Boolean(doc)
        );

        const doubleStranded =
            doc?.sequenceViewSettings
                ?.doubleStranded !== false;

        quickStrand.textContent =
            doubleStranded ? "dsDNA" : "ssDNA";

        quickSelection.classList.toggle(
            "active",
            selectionVisible && viewing
        );

        selectionToolbar.classList.toggle(
            "selection-expanded",
            selectionVisible && viewing
        );

        updateStatusBar();
    }

    // ======================================================
    // 20. OBSERVE APPLICATION CHANGES
    // ======================================================

    let refreshPending = false;

    function scheduleRefresh() {

        if (refreshPending) return;

        refreshPending = true;

        requestAnimationFrame(() => {

            refreshPending = false;

            refreshInterface();
        });
    }

    const observer = new MutationObserver(
        scheduleRefresh
    );

    [
        documentTabs,
        byId("length"),
        byId("gc"),
        selectionStatistics,
        originalStatus
    ].forEach(element => {

        observer.observe(element, {
            childList: true,
            subtree: true,
            characterData: true
        });
    });

    observer.observe(byId("sequenceTab"), {
        attributes: true,
        attributeFilter: ["hidden"]
    });

    observer.observe(modeToolbar, {
        attributes: true,
        subtree: true,
        attributeFilter: ["class", "disabled"]
    });

    observer.observe(advancedControls, {
        attributes: true,
        subtree: true,
        attributeFilter: ["class", "hidden"]
    });

    byId("topology").addEventListener(
        "change",
        scheduleRefresh
    );

    window.addEventListener(
        "resize",
        () => {

            closeMenus();
            applyLayout();
        }
    );

    // ======================================================
    // 21. VERSION AND INITIALIZATION
    // ======================================================

    document.querySelector(".version")
        .textContent = "v0.2.5";

    applyLayout();

    refreshInterface();

})();



// ==========================================================
// END OF CloningDesk INTERFACE v0.2.5
// ==========================================================


// ==========================================================
// CloningDesk v0.2.5
// Improved Document Renaming
// ==========================================================

(function () {

    const tabs = document.getElementById("documentTabs");

    let lastClickId = null;
    let lastClickTime = 0;

    // ======================================================
    // 1. RENAME DOCUMENT
    // ======================================================

    function renameActiveDocument() {

        const doc = activeDocument();

        if (!doc) return;

        const name = window.prompt(
            "Rename DNA document:",
            doc.name
        );

        if (name === null || !name.trim()) return;

        const input =
            document.getElementById("sequenceName");

        input.value = name.trim();

        input.dispatchEvent(
            new Event("input", { bubbles: true })
        );

        status("Document renamed. Save to keep changes.");
    }

    function getDocumentFromTab(element) {

        const tab = element.closest(".document-tab");

        if (!tab) return null;

        const allTabs = Array.from(
            tabs.querySelectorAll(".document-tab")
        );

        const index = allTabs.indexOf(tab);

        return documents[index] || null;
    }

    // ======================================================
    // 2. DOUBLE-CLICK RENAMING
    // ======================================================

    tabs.addEventListener("click", event => {

        const label = event.target.closest(
            ".document-label"
        );

        if (!label) return;

        const doc = getDocumentFromTab(label);

        if (!doc) return;

        const now = performance.now();

        if (
            lastClickId === doc.id &&
            now - lastClickTime < 400
        ) {

            event.preventDefault();
            event.stopImmediatePropagation();

            lastClickId = null;
            lastClickTime = 0;

            activateDocument(doc.id);
            renameActiveDocument();

            return;
        }

        lastClickId = doc.id;
        lastClickTime = now;

    }, true);

    // Prevent the older double-click handler
    // from opening a second rename prompt.

    tabs.addEventListener("dblclick", event => {

        if (event.target.closest(".document-label")) {

            event.preventDefault();
            event.stopImmediatePropagation();
        }

    }, true);

    // ======================================================
    // 3. RIGHT-CLICK CONTEXT MENU
    // ======================================================

    const menu = document.createElement("div");

    menu.hidden = true;

    menu.style.cssText = `
        position: fixed;
        min-width: 170px;
        background: white;
        border: 1px solid #cbd5e1;
        border-radius: 4px;
        padding: 4px;
        box-shadow: 0 5px 16px #0002;
        z-index: 2000;
    `;

    document.body.append(menu);

    function closeContextMenu() {
        menu.hidden = true;
    }

    function addMenuItem(label, action) {

        const button = document.createElement("button");

        button.textContent = label;

        button.className = "menu-item";

        button.onclick = () => {

            closeContextMenu();
            action();
        };

        menu.append(button);
    }

    tabs.addEventListener("contextmenu", event => {

        const doc = getDocumentFromTab(event.target);

        if (!doc) return;

        event.preventDefault();

        menu.replaceChildren();

        addMenuItem("Rename document", () => {

            activateDocument(doc.id);
            renameActiveDocument();
        });

        addMenuItem("Save document", () => {

            activateDocument(doc.id);
            saveSequence();
        });

        addMenuItem("Export FASTA", () => {

            activateDocument(doc.id);
            exportFasta();
        });

        addMenuItem("Close document", () => {

            closeDocument(doc.id);
        });

        menu.hidden = false;

        menu.style.left = Math.max(
            0,
            Math.min(
                event.clientX,
                window.innerWidth - menu.offsetWidth - 5
            )
        ) + "px";

        menu.style.top = Math.max(
            0,
            Math.min(
                event.clientY,
                window.innerHeight - menu.offsetHeight - 5
            )
        ) + "px";
    });

    document.addEventListener("click", event => {

        if (!menu.contains(event.target)) {
            closeContextMenu();
        }
    });

    window.addEventListener(
        "resize",
        closeContextMenu
    );

    // ======================================================
    // 4. F2 KEYBOARD SHORTCUT
    // ======================================================

    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {
            closeContextMenu();
        }

        if (event.key === "F2" && activeDocument()) {

            event.preventDefault();

            closeContextMenu();

            renameActiveDocument();
        }
    });

})();

// ==========================================================
// END OF DOCUMENT RENAMING MODULE
// ==========================================================

