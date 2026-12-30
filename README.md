# Caretta

Caretta is a GNOME Shell extension that shows the active keyboard layout next to the text caret. The indicator updates as soon as you switch layouts, even when the caret stays still.

![Caretta showing EN in blue, RU in red and DE in green](assets/caretta-preview.png)

**EN** is blue, **RU** is red, and all other layouts are green.

## Installation

```sh
git clone https://github.com/eshfield/caretta.git
cd caretta
mkdir -p ~/.local/share/gnome-shell/extensions
ln -sT "$PWD" ~/.local/share/gnome-shell/extensions/caretta@eshfield.github.io
```

Sign out and back in so GNOME Shell discovers the extension. Then enable it.

```sh
gnome-extensions enable caretta@eshfield.github.io
```

Keep the cloned directory in place. To update, run `git pull --ff-only` there, then sign out and back in.

## Sublime Text and Tilix

If the indicator is missing or stays in the wrong place, try launching the app with IBus.

**Sublime Text** — Quit the editor completely before running this command.

```sh
GTK_IM_MODULE=ibus /opt/sublime_text/sublime_text
```

**Tilix** — Open a separate process without closing existing sessions.

```sh
GTK_IM_MODULE=ibus tilix --new-process
```

<details>
<summary>Make this permanent</summary>

Copy the app’s `.desktop` file from `/usr/share/applications/` to `~/.local/share/applications/` if you don’t already have a local copy. Edit only the local copy.

**Sublime Text** — `sublime_text.desktop`

Replace the `Exec=` line in each of the three existing sections. Leave all other settings unchanged.

```ini
[Desktop Entry]
Exec=/usr/bin/env GTK_IM_MODULE=ibus /opt/sublime_text/sublime_text %F

[Desktop Action new-window]
Exec=/usr/bin/env GTK_IM_MODULE=ibus /opt/sublime_text/sublime_text --launch-or-new-window

[Desktop Action new-file]
Exec=/usr/bin/env GTK_IM_MODULE=ibus /opt/sublime_text/sublime_text --command new_file
```

**Tilix** — `com.gexperts.Tilix.desktop`

Set `DBusActivatable=false` under `[Desktop Entry]`. Replace `Exec=tilix` with `Exec=/usr/bin/env GTK_IM_MODULE=ibus tilix` throughout the file, keeping any existing arguments.

If a keyboard shortcut launches Tilix directly, set its command to `/usr/bin/env GTK_IM_MODULE=ibus tilix`.

The change takes effect the next time the app starts a new process.

</details>

## How it works

Caretta relies on apps to report the caret position. [extension.js](extension.js) gives priority to [native Wayland input](wayland.js) and uses [IBus](ibus.js) as a fallback, even in a Wayland session.

## Compatibility

Caretta targets **GNOME Shell 46–50** and has been tested on **Ubuntu 26.04 LTS** (GNOME Shell 50). Support for GNOME Shell 46–49, including **Ubuntu 24.04 LTS**, is experimental.
