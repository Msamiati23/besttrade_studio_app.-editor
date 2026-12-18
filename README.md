# Besttrade Studio — NEXTTRADE Visual Blocks Adapter

This branch adds the Besttrade Studio integration layer for the uploaded NEXTTRADE React + TypeScript + Rsbuild application.

## Included in this branch

- `besttrade-studio/manifest.json`: registry for the ten editable website areas.
- `besttrade-studio/README.md`: import, scope and preview-bridge instructions.
- `src/studio/area-registry.ts`: typed registry and element lookup helper.
- `src/studio/BesttradeStudioBridge.tsx`: opt-in, origin-allowlisted preview bridge.
- `scripts/validate-studio-manifest.js`: manifest validation utility.

## Important: source bundle

The original NEXTTRADE application is a separate Rsbuild project. This branch contains the Studio adapter layer, not a full copy of all 1,400+ source and asset files. Use the `nexttrade-besttrade-studio-ready.zip` source bundle supplied in the ChatGPT conversation as the application base, and apply this branch's adapter files at the matching paths. This repository branch by itself is not a complete buildable NEXTTRADE app.

## Editable areas

Theme and appearance; header and navigation; lists, tables and borders; loaders and animations; Blockly bot builder; bot cards and bot library; currency converter; Analysis Tool embed shell; tabs and navigation; social links panel.

## Compatibility and safe workflow

The target application uses React, TypeScript and Rsbuild. Do not convert it to Next.js. Import the full source bundle into an isolated workspace, load `besttrade-studio/manifest.json`, restrict AI edits to the selected area and declared dependencies, run checks, review the diff, then push approved work to a development branch. Production writes remain disabled by default.

The preview bridge is inactive until the exact Studio HTTPS origin is explicitly allowlisted. It does not itself implement AI code generation, GitHub synchronization or deployment; those remain responsibilities of the Besttrade Studio backend.
