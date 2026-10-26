# Tabs Manager

A small Firefox extension that opens my work tabs automatically when Firefox starts or a new window opens. I used it to get the same workspace in every window; I no longer use it.

The UI is in Czech.

## What it does

- On browser startup and on every new normal window, opens a configured list of tabs, optionally pinned.
- Default tabs: Gemini (pinned), Clockify, TickTick (pinned, opened last).
- Clockify login helper: a content script on `clockify.me` clicks the login button. When the window reaches `app.clockify.me`, the extension pins that tab, moves it to position 1, closes the original starter tab and then opens the tabs marked as *final*.
- Options page (click the toolbar icon): add, remove and reorder tabs by drag and drop, and set *Pinned*, *Special Rule* and *Final Tab* for each. The configuration is stored in `browser.storage.local`.

*Final* tabs are opened only after the Clockify login is detected. The *Special Rule* field is only acted on when it contains `clockify`; the only script is `clockify_login.js`, declared in `manifest.json`.

## Requirements

- Firefox (Manifest V2 extension)

## Installation

Temporary install for development:

1. Open `about:debugging#/runtime/this-firefox`.
2. Click *Load Temporary Add-on…* and select `manifest.json`.

The extension is removed when Firefox restarts. A permanent install requires a signed package from addons.mozilla.org.

## Tests

There are no tests.

## Structure

```
manifest.json      extension manifest (permissions: tabs, storage, webNavigation)
background.js      opens tabs, tracks the Clockify login, opens final tabs
clockify_login.js  content script that clicks the Clockify login button
options.html/.js   settings page
icon.png
```

Built with the help of AI coding tools.
