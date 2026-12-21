# Z-Index Visualizer

**See your CSS stacking order before it bites you.** A VS Code extension that
turns a stylesheet's `z-index` values into a bar chart, a selector table, and
a 3D model of the matching HTML, and jumps you back to the declaration when
you click a layer.

https://github.com/user-attachments/assets/3c2664f3-7ede-4140-b23d-51148206f1e8

| Chart | Table | 3D view |
| --- | --- | --- |
| ![z-index bar chart](media/chart.png) | ![selector table](media/table.png) | ![3D stacking view](media/3d.png) |

<sub>Rendered from this repo's `test.css` + `test.html` by `npm run check:webview -- --screenshots media`
(the extension's real webview HTML in headless Chromium, outside VS Code, so no editor theme).</sub>

> The Marketplace currently has an older 0.0.1 build whose 3D view no longer
> loads. Until 0.1.0 is published there, install it from a `.vsix` (below).

## Features

- **Chart view**: every rule with a `z-index`, plotted with Chart.js so
  clashes (two modals both at `9999`) stand out.
- **Table view**: each HTML element and the `z-index` it ends up with.
- **3D view**: the HTML from the sibling `.html` file rendered with three.js.
  Each matched element is a box raised by its `z-index` and sized by its
  width/height/margin/padding. Orbit and zoom with the mouse; click a box to
  jump to its rule in the CSS file.
- **Editor highlights**: toggle highlighting of every `z-index` declaration in
  the stylesheet.
- **Explorer tree**: a "Z-Index Hierarchy" view lists the parsed rules.

## Usage

1. Put the stylesheet next to an HTML file with the same name
   (`styles.css` + `styles.html`; see `test.css` / `test.html` in this repo).
2. Open the `.css` file and run **Z-Index Visualizer: Parse Z-Index** from the
   Command Palette.
3. The visualizer opens beside the editor.

Limitations: rules are matched to HTML elements by exact `#id`, `.class` or
tag selectors, so compound/descendant selectors and inline styles aren't
reflected in the 3D view yet. Lengths are read as plain numbers (`px`).

## Install

```bash
npm install
npx @vscode/vsce package          # builds z-index-visualizer-0.1.0.vsix
code --install-extension z-index-visualizer-0.1.0.vsix
```

## Publishing (maintainer)

Publisher: `SahithBodla`. Bump `version` and move the CHANGELOG entry, then:

```bash
npx @vscode/vsce login SahithBodla   # Azure DevOps PAT with Marketplace > Manage
npx @vscode/vsce publish
```

## Development

```bash
npm install
npm run compile                   # or: npm run watch
npm run lint
npm run test:parse                # unit tests for the CSS/HTML parser (no VS Code needed)
npm run check:webview             # renders the webview in headless Chromium (needs Playwright)
                                  # add `-- --screenshots media` to refresh the README images
```

Press `F5` in VS Code to launch an Extension Development Host, then open
`test.css`.

## What's technically interesting

- **Two parsers, one model**: PostCSS walks the stylesheet's rules and
  declarations; cheerio walks the HTML and joins each element to its rule.
  The result drives all three views.
- **Webview ↔ editor round trip**: clicking a 3D box raycasts to the mesh,
  posts a message back to the extension host, and the extension moves the
  editor's cursor to that rule. The highlight toggle goes the same way with
  editor decorations.
- **Offline webview**: Chart.js and three.js ship inside the extension and
  load through `asWebviewUri`, so the views work without a network and the
  library versions can't drift (a floating CDN URL for three.js's
  OrbitControls broke the 3D view once three.js removed `examples/js`).

## License

MIT
