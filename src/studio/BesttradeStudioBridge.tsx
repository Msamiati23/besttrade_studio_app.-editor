import React from 'react';
import { BESTTRADE_STUDIO_MANIFEST, getStudioAreaForElement } from './area-registry';

type StudioBridgeConfig = { allowedOrigins?: string[] };
type StudioBridgeMessage = {
  channel: 'besttrade-studio-preview-v1';
  type: 'INIT' | 'GET_MANIFEST' | 'ENABLE_SELECTION' | 'DISABLE_SELECTION';
  requestId?: string;
};

declare global {
  interface Window { __BESTTRADE_STUDIO_CONFIG__?: StudioBridgeConfig; }
}

/** Inactive-by-default, origin-allowlisted bridge for the Studio preview iframe. */
const BesttradeStudioBridge = () => {
  React.useEffect(() => {
    const allowedOrigins = new Set(window.__BESTTRADE_STUDIO_CONFIG__?.allowedOrigins ?? []);
    if (window.parent === window || allowedOrigins.size === 0) return undefined;
    let selectionEnabled = false;

    const outlineStyle = document.createElement('style');
    outlineStyle.dataset.besttradeStudio = 'selection-style';
    outlineStyle.textContent = `
      body[data-besttrade-studio-selection="on"] [data-studio-area]:hover {
        outline: 2px solid #65D7D0 !important;
        outline-offset: 3px !important;
        cursor: crosshair !important;
      }
    `;
    document.head.appendChild(outlineStyle);

    const send = (origin: string, type: string, payload: Record<string, unknown> = {}) => {
      window.parent.postMessage({ channel: 'besttrade-studio-preview-v1', type, ...payload }, origin);
    };

    const onClick = (event: MouseEvent) => {
      if (!selectionEnabled) return;
      const target = event.target instanceof Element ? event.target : null;
      const selected = target?.closest<HTMLElement>('[data-studio-area]');
      if (!selected) return;
      event.preventDefault();
      event.stopPropagation();

      const area = getStudioAreaForElement(selected);
      const origin = document.documentElement.dataset.besttradeStudioParentOrigin;
      if (!area || !origin || !allowedOrigins.has(origin)) return;
      const bounds = selected.getBoundingClientRect();
      send(origin, 'AREA_SELECTED', {
        areaId: area.id, label: area.label, tagName: selected.tagName.toLowerCase(),
        className: typeof selected.className === 'string' ? selected.className : '',
        bounds: { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height },
        sourceFiles: area.sourceFiles
      });
    };

    const onMessage = (event: MessageEvent<StudioBridgeMessage>) => {
      if (event.source !== window.parent || !allowedOrigins.has(event.origin)) return;
      const message = event.data;
      if (!message || message.channel !== 'besttrade-studio-preview-v1') return;
      document.documentElement.dataset.besttradeStudioParentOrigin = event.origin;

      if (message.type === 'INIT') send(event.origin, 'READY', { protocolVersion: 1 });
      else if (message.type === 'GET_MANIFEST') send(event.origin, 'MANIFEST', { requestId: message.requestId, manifest: BESTTRADE_STUDIO_MANIFEST });
      else if (message.type === 'ENABLE_SELECTION') {
        selectionEnabled = true;
        document.body.dataset.besttradeStudioSelection = 'on';
        send(event.origin, 'SELECTION_ENABLED');
      } else if (message.type === 'DISABLE_SELECTION') {
        selectionEnabled = false;
        delete document.body.dataset.besttradeStudioSelection;
        send(event.origin, 'SELECTION_DISABLED');
      }
    };

    window.addEventListener('message', onMessage);
    document.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('message', onMessage);
      document.removeEventListener('click', onClick, true);
      delete document.body.dataset.besttradeStudioSelection;
      delete document.documentElement.dataset.besttradeStudioParentOrigin;
      outlineStyle.remove();
    };
  }, []);
  return null;
};

export default BesttradeStudioBridge;
