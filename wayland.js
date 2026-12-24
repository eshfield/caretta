import Clutter from 'gi://Clutter';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

export class WaylandCaretProvider {
    constructor(callbacks) {
        this._callbacks = callbacks;
    }

    get hasFocus() {
        return Boolean(Main.inputMethod.currentFocus);
    }

    enable() {
        Main.inputMethod.connectObject(
            'input-panel-state', (_, state) => {
                if (state === Clutter.InputPanelState.OFF && !this.hasFocus)
                    this._callbacks.onReset(this);
            },
            'cursor-location-changed', (_, {origin, size}) => {
                if (this._callbacks.isCursorReset(origin, size))
                    return this._callbacks.onReset(this);

                this._callbacks.onCaret(this, origin.x, origin.y, size.height);
            },
            this,
        );
    }

    disable() {
        Main.inputMethod.disconnectObject(this);
    }
}
