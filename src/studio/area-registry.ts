import manifest from '../../besttrade-studio/manifest.json';

export type StudioEditorMode = 'visual' | 'code' | 'ai';
export type StudioSelectionKind = 'dom' | 'virtual';

export type StudioArea = {
  id: string;
  label: string;
  category: string;
  status: string;
  description: string;
  selection: { kind: StudioSelectionKind; selector: string };
  sourceFiles: string[];
  visualProperties?: Array<{ key: string; label: string; type: string; mode: StudioEditorMode; unit?: string }>;
  functionalCapabilities?: string[];
  notes?: string[];
  externalProject?: { url: string; editMode: string; reason: string };
};

export const BESTTRADE_STUDIO_MANIFEST = manifest;
export const BESTTRADE_STUDIO_AREAS = manifest.areas as StudioArea[];
export const BESTTRADE_STUDIO_AREA_IDS = BESTTRADE_STUDIO_AREAS.map(area => area.id);

export const getStudioArea = (id: string): StudioArea | undefined =>
  BESTTRADE_STUDIO_AREAS.find(area => area.id === id);

export const getStudioAreaForElement = (element: Element | null): StudioArea | undefined => {
  const areaId = element?.closest<HTMLElement>('[data-studio-area]')?.dataset.studioArea;
  return areaId ? getStudioArea(areaId) : undefined;
};
