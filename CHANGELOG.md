# Change Log

All notable changes to the "z-index-visualizer" extension are documented here
(format: [Keep a Changelog](http://keepachangelog.com/)).

## [0.1.0] - unreleased (publish pending)

### Fixed
- 3D view failed to load: it pulled `OrbitControls.js` from an unpinned CDN
  path (`three/examples/js/...`) that three.js removed in r148. Chart.js and
  three.js (r128) are now bundled with the extension and served from it, so
  the views also work offline.
- Rules with a plain tag selector (e.g. `nav { z-index: 5 }`) never matched
  any element in the 3D view: class-less elements got the selector `.`.

### Changed
- Marketplace metadata: publisher `SahithBodla`, 128×128 icon, description,
  keywords, "Visualization" category,
  license, and a Command Palette entry that only shows for CSS files.
- The `.vsix` ships only the two three.js files it needs (about 2 MB instead
  of about 9 MB).
- CSS/HTML parsing moved to `src/parse.ts` with unit tests
  (`npm run test:parse`); README screenshots of the chart, table and 3D view.

## [0.0.1]

- Initial release: chart, table and 3D views, editor highlights,
  jump-to-declaration, Z-Index Hierarchy tree view.
