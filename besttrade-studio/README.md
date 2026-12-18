# Besttrade Studio adapter — NEXTTRADE

This adapter describes editable areas in the NEXTTRADE React/Rsbuild application.

## Included
- `manifest.json`: ten-area editing manifest.
- `src/studio/area-registry.ts`: typed runtime registry.
- `src/studio/BesttradeStudioBridge.tsx`: opt-in preview iframe bridge.

## Import
1. Import the full NEXTTRADE app source bundle as a React + TypeScript + Rsbuild project.
2. Load this manifest from the repository root.
3. Populate the Studio Area Manager with each area's `sourceFiles`, `selection.selector`, `visualProperties` and `functionalCapabilities`.
4. Run the project in an isolated preview.
5. Limit edits to the selected area's files and approved dependencies.
6. Show diffs and build/test results before allowing GitHub push.

## Bridge security
The bridge is inactive by default. Before the app loads, set:
```html
<script>
window.__BESTTRADE_STUDIO_CONFIG__ = {
  allowedOrigins: ["https://YOUR-STUDIO-HOST"]
};
</script>
```
Use only the exact Studio HTTPS origin; never use `*`. The bridge accepts messages only from `window.parent` and an explicitly allowed origin.

Supported messages: `INIT`, `GET_MANIFEST`, `ENABLE_SELECTION`, `DISABLE_SELECTION`.

## Known boundaries
- Theme edits can affect the whole app.
- Blockly is the trading-strategy editor, not the website visual editor.
- Analysis Tool embeds `https://digit-distribution.base44.app` cross-origin. This adapter can edit the embed shell; import the analyzer's source separately to edit its internals.
- Currency Converter selects display currency and shows converted account balance; it is not a general amount converter.
- Social Links currently edits a panel/modal, not a full page builder.
- Preserve Deriv authorization, trading execution and WebSocket functionality unless separately authorized and tested.
