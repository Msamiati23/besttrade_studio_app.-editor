# Besttrade Studio

This branch now includes an early, local-workspace application plus the existing NEXTTRADE visual-block adapter. It is not yet a hosted production service.

## Live site

The application is published on GitHub Pages: https://msamiati23.github.io/besttrade_studio_app.-editor/

Pushes to `studio/nexttrade-visual-blocks` rebuild the app and publish the `dist` output to the separate `gh-pages` branch through `.github/workflows/deploy-gh-pages.yml`. `main` is not written to. Projects you create on the live site are stored only in that browser's IndexedDB.

## Run locally

Requirements: Node.js 20 or newer and npm.

```sh
npm install
npm run dev
```

Then open the Vite URL shown in the terminal. Validate the TypeScript build and adapter manifest with:

```sh
npm run build
npm run validate:manifest
```

## Implemented application features

- Create local projects and import ZIP archives into browser IndexedDB.
- ZIP import guardrails for archive size, expanded size, file count, per-file size, and unsafe paths.
- Browse and edit text files with Monaco; edits save to this browser only.
- Preview selected HTML in a sandboxed, script-disabled frame.
- Honest configuration states for GitHub, AI, build workers, user accounts, and hosting. These services are not connected.

This version does not provide server-side persistence, authenticated users, remote Git operations, AI code execution, project dependency installation, isolated builds/tests, or production deployment. Local projects can be removed if browser site data is cleared. A GitHub push is not a production deployment.

The NEXTTRADE source archive has not been included in this repository branch or current task attachments. Its adapter source mappings are not verified against that application, and no NEXTTRADE code is included or changed. Import it as a separate managed project once the archive is supplied.

## Existing NEXTTRADE adapter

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
