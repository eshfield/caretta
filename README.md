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

1. Copy `sublime_text.desktop` or `com.gexperts.Tilix.desktop` from `/usr/share/applications/` to `~/.local/share/applications/` if you don’t already have a local copy.
2. In the local copy, prefix each `Exec=` command with `/usr/bin/env GTK_IM_MODULE=ibus`. For example, `Exec=tilix` becomes `Exec=/usr/bin/env GTK_IM_MODULE=ibus tilix`. Keep the original command and arguments, including those for **New Window** and **New File**.
3. For Tilix, set `DBusActivatable=false` under `[Desktop Entry]`. If a keyboard shortcut launches Tilix directly, set its command to `/usr/bin/env GTK_IM_MODULE=ibus tilix`.

The change takes effect the next time the app starts a new process.

</details>

## How it works

Caretta relies on apps to report the caret position. [extension.js](extension.js) gives priority to [native Wayland input](wayland.js) and uses [IBus](ibus.js) as a fallback, even in a Wayland session.

## Compatibility

Tested on **Ubuntu 26.04 LTS** with **GNOME Shell 50**.
