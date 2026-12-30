import Gio from 'gi://Gio';
import Mtk from 'gi://Mtk';
import St from 'gi://St';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import {getInputSourceManager} from 'resource:///org/gnome/shell/ui/status/keyboard.js';

import {IBusCaretProvider} from './ibus.js';
import {WaylandCaretProvider} from './wayland.js';

const VERTICAL_GAP = 2;

const DEFAULT_BACKGROUND = '#00843D';
const BACKGROUNDS = {
    EN: '#1554E8',
    RU: '#D62232',
};

const INDICATOR_STYLE = `
    font-size: 10px;
    font-weight: bold;
    color: white;
    border-radius: 4px;
    padding: 1px 4px 0;
`;

function isCursorReset(origin, size = origin) {
    return origin.x === 0 && origin.y === 0 &&
        size.width === 0 && size.height === 0;
}

function isCaretInsideFrame(x, y, height, frame) {
    return x >= frame.x &&
        x < frame.x + frame.width &&
        y + height > frame.y &&
        y < frame.y + frame.height;
}

function findMonitorForPoint(x, y) {
    const layout = Main.layoutManager;
    if (typeof layout.findMonitorForPoint === 'function')
        return layout.findMonitorForPoint(x, y);

    // GNOME Shell 46–48
    const point = new Mtk.Rectangle({
        x: Math.floor(x),
        y: Math.floor(y),
        width: 1,
        height: 1,
    });
    return layout.monitors[global.display.get_monitor_index_for_rect(point)];
}

export default class Caretta extends Extension {
    enable() {
        try {
            this._initialize();
        } catch (error) {
            this.disable();
            throw error;
        }
    }

    disable() {
        this._wayland?.disable();
        this._ibus?.disable();
        this._indicator?.destroy();
        this._panelIcon?.destroy();

        this._wayland = null;
        this._ibus = null;
        this._indicator = null;
        this._panelIcon = null;
        this._focusedWindow = null;
        this._caret = null;
        this._inputSourceManager = null;
    }

    _initialize() {
        this._inputSourceManager = getInputSourceManager();

        this._indicator = new St.Label({
            visible: false,
            reactive: false,
        });
        Main.uiGroup.add_child(this._indicator);

        this._connectShellSignals();
        this._enableCaretProviders();
        this._createPanelIcon();
    }

    _enableCaretProviders() {
        const callbacks = {
            isCursorReset,
            getWindowForIBus: () => this._wayland.hasFocus ? null : this._focusedWindow,
            onCaret: (source, x, y, height) => this._updateCaret(source, x, y, height),
            onReset: source => {
                if (this._caret?.source === source)
                    this._hideIndicator();
            },
        };

        this._wayland = new WaylandCaretProvider(callbacks);
        this._ibus = new IBusCaretProvider(callbacks);
        this._wayland.enable();
        this._ibus.enable();
    }

    _connectShellSignals() {
        const hide = () => this._hideIndicator();

        global.display.connectObject(
            'notify::focus-window',
            () => this._watchFocusedWindow(),
            this._indicator,
        );
        this._watchFocusedWindow();

        global.stage.connectObject(
            'notify::key-focus',
            () => {
                if (global.stage.key_focus)
                    hide();
            },
            this._indicator,
        );
        Main.overview.connectObject('showing', hide, this._indicator);
        Main.layoutManager.connectObject('monitors-changed', hide, this._indicator);
        this._inputSourceManager.connectObject(
            'current-source-changed',
            () => this._renderIndicator(),
            this._indicator,
        );
    }

    _watchFocusedWindow() {
        this._focusedWindow?.disconnectObject(this._indicator);
        this._hideIndicator();

        this._focusedWindow = global.display.focus_window;
        this._focusedWindow?.connectObject(
            'position-changed',
            () => this._hideIndicator(),
            this._indicator,
        );
    }

    _updateCaret(source, x, y, height) {
        if (!this._focusedWindow)
            return this._hideIndicator();

        if (!Number.isFinite(x) || !Number.isFinite(y) ||
            !Number.isFinite(height) || height < 0)
            return this._hideIndicator();

        if (height === 0)
            height = 1;

        const frame = this._focusedWindow.get_frame_rect();

        if (!isCaretInsideFrame(x, y, height, frame))
            return this._hideIndicator();

        this._caret = {
            x,
            y,
            height,
            source,
        };

        this._renderIndicator();
    }

    _hideIndicator() {
        this._caret = null;
        this._indicator.hide();
    }

    _canShowIndicator() {
        return !global.stage.key_focus &&
            !Main.overview.visible &&
            !Main.sessionMode.isLocked &&
            this._focusedWindow === global.display.focus_window;
    }

    _renderIndicator() {
        if (!this._caret)
            return;

        if (!this._canShowIndicator())
            return this._hideIndicator();

        const layout = this._inputSourceManager.currentSource?.shortName?.toUpperCase();

        if (!layout)
            return this._hideIndicator();

        if (this._indicator.text !== layout) {
            const background = BACKGROUNDS[layout] ?? DEFAULT_BACKGROUND;

            this._indicator.style = `${INDICATOR_STYLE} background-color: ${background};`;
            this._indicator.text = layout;
        }

        this._indicator.show();
        this._positionIndicator();
    }

    _positionIndicator() {
        const {x, y, height: caretHeight} = this._caret;
        const monitor = findMonitorForPoint(x, y);

        if (!monitor)
            return this._hideIndicator();

        const [, indicatorWidth] = this._indicator.get_preferred_width(-1);
        const [, indicatorHeight] = this._indicator.get_preferred_height(indicatorWidth);

        const rightLimit = monitor.x + monitor.width - indicatorWidth;
        const left = Math.max(monitor.x, Math.min(x, rightLimit));

        let top = y + caretHeight + VERTICAL_GAP;

        if (top + indicatorHeight > monitor.y + monitor.height)
            top = Math.max(monitor.y, y - indicatorHeight - VERTICAL_GAP);

        this._indicator.set_position(Math.round(left), Math.round(top));
    }

    _createPanelIcon() {
        const file = this.dir.get_child('caretta-symbolic.svg');

        const icon = new St.Icon({
            gicon: new Gio.FileIcon({file}),
            style_class: 'system-status-icon',
        });

        this._panelIcon = new PanelMenu.Button(0, this.metadata.name, true);
        this._panelIcon.reactive = false;
        this._panelIcon.can_focus = false;
        this._panelIcon.add_child(icon);

        Main.panel.addToStatusArea(this.uuid, this._panelIcon);
    }
}
