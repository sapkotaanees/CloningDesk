// Currently not loading.
// ==========================================================
// CloningDesk v0.2.2
// Workspace Layout Manager
// ==========================================================

(function () {

    "use strict";

    const workspace = document.querySelector(".workspace");
    const explorer = document.getElementById("explorer");
    const properties = document.getElementById("properties");
    const toolbar = document.querySelector(".toolbar");

    const storageKey = "CloningDesk-layout-v022";

    const defaults = {
        explorerWidth: 210,
        propertiesWidth: 235,
        explorerVisible: true,
        propertiesVisible: true
    };

    let layout = { ...defaults };
    let focusMode = false;
    let previousVisibility = null;

    // ======================================================
    // 1. LOAD SAVED LAYOUT
    // ======================================================

    try {

        const saved = JSON.parse(
            localStorage.getItem(storageKey) || "{}"
        );

        layout = {
            ...defaults,
            ...saved
        };

        for (const key of [
            "explorerWidth",
            "propertiesWidth"
        ]) {
            if (!Number.isFinite(layout[key])) {
                layout[key] = defaults[key];
            }

            layout[key] = Math.max(
                140,
                Math.min(500, layout[key])
            );
        }

        layout.explorerVisible =
            layout.explorerVisible !== false;

        layout.propertiesVisible =
            layout.propertiesVisible !== false;

    } catch {

        layout = { ...defaults };
    }

    function saveLayout() {

        try {

            const saved = { ...layout };

            if (focusMode && previousVisibility) {
                Object.assign(
                    saved,
                    previousVisibility
                );
            }

            localStorage.setItem(
                storageKey,
                JSON.stringify(saved)
            );

        } catch {

            // Layout still works if storage is unavailable.
        }
    }

    // ======================================================
    // 2. LAYOUT STYLING
    // ======================================================

    const style = document.createElement("style");

    style.textContent = `

        .workspace {
            grid-template-columns:
                44px
                var(--custom-left, 210px)
                var(--left-divider, 6px)
                minmax(0, 1fr)
                var(--right-divider, 6px)
                var(--custom-right, 235px)
                !important;
        }

        .workspace > .activity-bar {
            grid-column: 1;
        }

        .workspace > #explorer {
            grid-column: 2;
        }

        .workspace > #leftResizeHandle {
            grid-column: 3;
        }

        .workspace > main {
            grid-column: 4;
        }

        .workspace > #rightResizeHandle {
            grid-column: 5;
        }

        .workspace > #properties {
            grid-column: 6;
        }

        .workspace > * {
            grid-row: 1;
            min-width: 0;
            min-height: 0;
        }

        .workspace > #explorer,
        .workspace > #properties {
            visibility: visible;
            padding: 12px;
            overflow: auto;
        }

        .workspace > .panel-closed {
            display: none !important;
        }

        .resize-handle {
            position: relative;
            background: #dce4ec;
            cursor: col-resize;
            touch-action: none;
            user-select: none;
            transition: background 0.15s;
        }

        .resize-handle:hover,
        .resize-handle:focus,
        .resize-handle.dragging {
            background: #0d9488;
            outline: none;
        }

        .resize-handle::after {
            content: "";
            position: absolute;
            width: 2px;
            height: 30px;
            left: 2px;
            top: calc(50% - 15px);
            background: #94a3b8;
            border-radius: 2px;
        }

        .resize-handle:hover::after {
            background: white;
        }

        body.layout-resizing,
        body.layout-resizing * {
            cursor: col-resize !important;
            user-select: none !important;
        }

        .sidebar-heading {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 6px;
            margin-bottom: 12px;
        }

        .sidebar-heading h3 {
            margin: 0;
            min-width: 0;
            overflow-wrap: anywhere;
        }

        .sidebar-close {
            padding: 1px 6px;
            font-size: 18px;
            line-height: 1.3;
            border: none;
            background: transparent;
            color: #64748b;
        }

        .sidebar-close:hover {
            background: #fee2e2;
            color: #dc2626;
        }

        .layout-toolbar-spacer {
            flex: 1;
        }

        .layout-button {
            white-space: nowrap;
        }

        .layout-button.enabled {
            background: #dcefeb;
            border-color: #0d9488;
            color: #0d9488;
        }

        #sequenceViewer {
            max-height: none;
        }

        @media (max-width: 700px) {
            .layout-toolbar-spacer {
                display: none;
            }
        }
    `;

    document.head.append(style);

    // ======================================================
    // 3. CREATE RESIZE HANDLES
    // ======================================================

    function createHandle(id, label) {

        const handle = document.createElement("div");

        handle.id = id;
        handle.className = "resize-handle";
        handle.title = label +
            " | Double-click to reset";

        handle.tabIndex = 0;

        handle.setAttribute("role", "separator");

        handle.setAttribute(
            "aria-orientation",
            "vertical"
        );

        handle.setAttribute("aria-label", label);

        return handle;
    }

    const leftHandle = createHandle(
        "leftResizeHandle",
        "Resize Explorer"
    );

    const rightHandle = createHandle(
        "rightResizeHandle",
        "Resize Properties"
    );

    explorer.after(leftHandle);
    properties.before(rightHandle);

    // ======================================================
    // 4. CREATE SIDEBAR CLOSE BUTTONS
    // ======================================================

    function addCloseButton(panel, side) {

        const heading = panel.querySelector("h3");

        if (!heading) return;

        const wrapper = document.createElement("div");

        wrapper.className = "sidebar-heading";

        heading.before(wrapper);

        const close = document.createElement("button");

        close.className = "sidebar-close";
        close.textContent = "×";

        close.title = side === "left"
            ? "Hide Explorer"
            : "Hide Properties";

        close.setAttribute(
            "aria-label",
            close.title
        );

        close.onclick = () => {
            togglePanel(side, false);
        };

        wrapper.append(heading, close);
    }

    addCloseButton(explorer, "left");
    addCloseButton(properties, "right");

    // ======================================================
    // 5. CREATE LAYOUT TOOLBAR BUTTONS
    // ======================================================

    const spacer = document.createElement("div");

    spacer.className = "layout-toolbar-spacer";

    toolbar.append(spacer);

    function createButton(text, title, action) {

        const button = document.createElement("button");

        button.className = "layout-button";
        button.textContent = text;
        button.title = title;
        button.onclick = action;

        toolbar.append(button);

        return button;
    }

    const explorerButton = createButton(
        "Explorer",
        "Show or hide the sequence explorer",
        () => togglePanel("left")
    );

    const propertiesButton = createButton(
        "Properties",
        "Show or hide the details panel",
        () => togglePanel("right")
    );

    const focusButton = createButton(
        "Focus mode",
        "Hide both sidebars",
        toggleFocusMode
    );

    createButton(
        "Reset layout",
        "Restore default workspace layout",
        resetLayout
    );

    // ======================================================
    // 6. APPLY CURRENT LAYOUT
    // ======================================================

    function applyLayout() {

        workspace.classList.remove(
            "hide-explorer",
            "hide-properties"
        );

        const available = Math.max(
            0,
            workspace.clientWidth - 44 - 260
        );

        let leftWidth = layout.explorerVisible
            ? layout.explorerWidth
            : 0;

        let rightWidth = layout.propertiesVisible
            ? layout.propertiesWidth
            : 0;

        // Protect the central workspace on small screens.

        const handleSpace =
            (layout.explorerVisible ? 6 : 0) +
            (layout.propertiesVisible ? 6 : 0);

        const panelSpace = Math.max(
            0,
            available - handleSpace
        );

        const total = leftWidth + rightWidth;

        if (total > panelSpace && total > 0) {

            const scale = panelSpace / total;

            leftWidth *= scale;
            rightWidth *= scale;
        }

        workspace.style.setProperty(
            "--custom-left",
            Math.round(leftWidth) + "px"
        );

        workspace.style.setProperty(
            "--custom-right",
            Math.round(rightWidth) + "px"
        );

        workspace.style.setProperty(
            "--left-divider",
            leftWidth > 0 ? "6px" : "0px"
        );

        workspace.style.setProperty(
            "--right-divider",
            rightWidth > 0 ? "6px" : "0px"
        );

        explorer.classList.toggle(
            "panel-closed",
            leftWidth === 0
        );

        properties.classList.toggle(
            "panel-closed",
            rightWidth === 0
        );

        leftHandle.classList.toggle(
            "panel-closed",
            leftWidth === 0
        );

        rightHandle.classList.toggle(
            "panel-closed",
            rightWidth === 0
        );

        explorerButton.classList.toggle(
            "enabled",
            layout.explorerVisible
        );

        propertiesButton.classList.toggle(
            "enabled",
            layout.propertiesVisible
        );

        explorerButton.setAttribute(
            "aria-pressed",
            String(layout.explorerVisible)
        );

        propertiesButton.setAttribute(
            "aria-pressed",
            String(layout.propertiesVisible)
        );

        focusButton.classList.toggle(
            "enabled",
            focusMode
        );

        focusButton.textContent = focusMode
            ? "Exit focus"
            : "Focus mode";

        leftHandle.setAttribute(
            "aria-valuenow",
            Math.round(leftWidth)
        );

        rightHandle.setAttribute(
            "aria-valuenow",
            Math.round(rightWidth)
        );
    }

    // ======================================================
    // 7. SHOW OR HIDE PANELS
    // ======================================================

    function togglePanel(side, force) {

        if (focusMode) {

            Object.assign(
                layout,
                previousVisibility
            );

            focusMode = false;
            previousVisibility = null;
        }

        const key = side === "left"
            ? "explorerVisible"
            : "propertiesVisible";

        layout[key] = typeof force === "boolean"
            ? force
            : !layout[key];

        applyLayout();
        saveLayout();
    }

    // ======================================================
    // 8. REPLACE OLD SIDEBAR TOGGLE HANDLERS
    // ======================================================

    function replaceToggle(id, action) {

        const oldButton = document.getElementById(id);

        if (!oldButton) return;

        const newButton = oldButton.cloneNode(true);

        oldButton.replaceWith(newButton);

        newButton.onclick = action;
    }

    replaceToggle(
        "toggleExplorer",
        () => togglePanel("left")
    );

    replaceToggle(
        "toggleProperties",
        () => togglePanel("right")
    );

    // ======================================================
    // 9. DRAG TO RESIZE
    // ======================================================

    function enableResize(handle, side) {

        let drag = null;

        const key = side === "left"
            ? "explorerWidth"
            : "propertiesWidth";

        function setWidth(width) {

            const oppositePanel = side === "left"
                ? properties
                : explorer;

            const oppositeWidth =
                oppositePanel.getBoundingClientRect().width;

            const maxWidth = Math.max(
                140,
                Math.min(
                    500,
                    workspace.clientWidth -
                    44 - 260 - 12 - oppositeWidth
                )
            );

            layout[key] = Math.max(
                140,
                Math.min(maxWidth, width)
            );

            applyLayout();
        }

        handle.addEventListener(
            "pointerdown",
            event => {

                if (event.button !== 0) return;

                event.preventDefault();

                const panel = side === "left"
                    ? explorer
                    : properties;

                drag = {
                    startX: event.clientX,
                    startWidth:
                        panel.getBoundingClientRect().width
                };

                handle.setPointerCapture(
                    event.pointerId
                );

                handle.classList.add("dragging");

                document.body.classList.add(
                    "layout-resizing"
                );
            }
        );

        handle.addEventListener(
            "pointermove",
            event => {

                if (!drag) return;

                const delta =
                    event.clientX - drag.startX;

                const direction =
                    side === "left" ? 1 : -1;

                setWidth(
                    drag.startWidth +
                    delta * direction
                );
            }
        );

        function finishDrag() {

            if (!drag) return;

            drag = null;

            handle.classList.remove("dragging");

            document.body.classList.remove(
                "layout-resizing"
            );

            saveLayout();
        }

        handle.addEventListener(
            "pointerup",
            finishDrag
        );

        handle.addEventListener(
            "pointercancel",
            finishDrag
        );

        handle.addEventListener(
            "lostpointercapture",
            finishDrag
        );

        handle.addEventListener(
            "dblclick",
            () => {

                layout[key] = defaults[key];

                applyLayout();
                saveLayout();
            }
        );

        handle.addEventListener(
            "keydown",
            event => {

                if (
                    event.key !== "ArrowLeft" &&
                    event.key !== "ArrowRight"
                ) return;

                event.preventDefault();

                const direction =
                    side === "left" ? 1 : -1;

                const step =
                    event.key === "ArrowRight"
                        ? 10
                        : -10;

                setWidth(
                    layout[key] +
                    step * direction
                );

                saveLayout();
            }
        );
    }

    enableResize(leftHandle, "left");
    enableResize(rightHandle, "right");

    // ======================================================
    // 10. FOCUS MODE
    // ======================================================

    function toggleFocusMode() {

        if (!focusMode) {

            previousVisibility = {
                explorerVisible:
                    layout.explorerVisible,

                propertiesVisible:
                    layout.propertiesVisible
            };

            layout.explorerVisible = false;
            layout.propertiesVisible = false;

            focusMode = true;

        } else {

            Object.assign(
                layout,
                previousVisibility || defaults
            );

            previousVisibility = null;
            focusMode = false;
        }

        applyLayout();
        saveLayout();
    }

    // ======================================================
    // 11. RESET WORKSPACE
    // ======================================================

    function resetLayout() {

        layout = { ...defaults };

        focusMode = false;
        previousVisibility = null;

        applyLayout();
        saveLayout();
    }

    // ======================================================
    // 12. KEYBOARD SHORTCUTS
    // ======================================================

    document.addEventListener(
        "keydown",
        event => {

            if (
                !(event.ctrlKey || event.metaKey) ||
                !event.altKey
            ) return;

            const key = event.key.toLowerCase();

            if (key === "e") {

                event.preventDefault();
                togglePanel("left");
            }

            if (key === "p") {

                event.preventDefault();
                togglePanel("right");
            }

            if (key === "f") {

                event.preventDefault();
                toggleFocusMode();
            }
        }
    );

    // ======================================================
    // 13. RESPONSIVE WINDOW RESIZING
    // ======================================================

    window.addEventListener(
        "resize",
        applyLayout
    );

    // ======================================================
    // 14. UPDATE VERSION LABELS
    // ======================================================

    const version =
        document.querySelector(".version");

    if (version) {
        version.textContent = "v0.2.2";
    }

    const footerVersion =
        document.querySelector(
            "footer span:last-child"
        );

    if (footerVersion) {
        footerVersion.textContent =
            "CloningDesk v0.2.2";
    }

    // ======================================================
    // 15. INITIALIZE
    // ======================================================

    applyLayout();

})();

// ==========================================================
// END OF CloningDesk LAYOUT MANAGER
// ==========================================================
