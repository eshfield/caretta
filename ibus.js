import Mtk from 'gi://Mtk';

import {getIBusManager} from 'resource:///org/gnome/shell/misc/ibusManager.js';

export class IBusCaretProvider {
    constructor(callbacks) {
        this._callbacks = callbacks;
        this._manager = getIBusManager();
    }

    enable() {
        this._manager.connectObject(
            'ready', () => this._attachPanel(),
            'focus-out', () => this._callbacks.onReset(this),
            'set-cursor-location', (_, rect) => this._handleCursorLocation(rect),
            this,
        );

        this._attachPanel();
    }

    disable() {
        this._panel?.disconnectObject(this);
        this._manager.disconnectObject(this);
        this._panel = null;
    }

    _attachPanel() {
        const panel = this._manager._panelService;

        if (panel === this._panel)
            return;

        this._panel?.disconnectObject(this);
        this._panel = panel;

        if (!panel)
            return this._callbacks.onReset(this);

        panel.connectObject(
            'set-cursor-location-relative',
            (_, x, y, width, height) => this._handleCursorLocation({x, y, width, height}, {relative: true}),
            this,
        );
    }

    _handleCursorLocation(rect, options) {
        const window = this._callbacks.getWindowForIBus();
        if (!window)
            return;

        if (this._callbacks.isCursorReset(rect))
            return this._callbacks.onReset(this);

        // Mutter 46 has no protocol-to-stage conversion API.
        const stageRect = typeof window.protocol_to_stage_rect === 'function'
            ? window.protocol_to_stage_rect(new Mtk.Rectangle(rect))
            : rect;

        if (options?.relative)
            return this._updateRelativeCaret(window, stageRect);

        this._callbacks.onCaret(this, stageRect.x, stageRect.y, stageRect.height);
    }

    _updateRelativeCaret(window, {x, y, height}) {
        const windowActor = window.get_compositor_private();

        if (!windowActor)
            return this._callbacks.onReset(this);

        // GTK IBus reports offsets in the window's resource pixels.
        const scale = windowActor.get_resource_scale();

        this._callbacks.onCaret(
            this,
            windowActor.x + x / scale,
            windowActor.y + y / scale,
            height / scale,
        );
    }
}
