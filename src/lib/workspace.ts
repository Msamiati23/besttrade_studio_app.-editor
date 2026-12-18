export type ProjectOrigin = 'empty' | 'zip';
export type StudioProject = {
  id: string;
  name: string;
  origin: ProjectOrigin;
  createdAt: string;
  updatedAt: string;
  fileCount: number;
};
export type WorkspaceFile = {
  key: string;
  projectId: string;
  path: string;
  bytes: ArrayBuffer;
  isText: boolean;
  size: number;
};

const DB_NAME = 'besttrade-studio-workspace';
const DB_VERSION = 1;

function openDb(): Promise<IDBDatabase> {
  if (!('indexedDB' in window)) return Promise.reject(new Error('This browser does not support IndexedDB.'));
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('projects')) db.createObjectStore('projects', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('files')) {
        const store = db.createObjectStore('files', { keyPath: 'key' });
        store.createIndex('by-project', 'projectId', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open local project storage.'));
  });
}

function requestValue<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Local storage operation failed.'));
  });
}

export async function listProjects(): Promise<StudioProject[]> {
  const db = await openDb();
  try { return await requestValue(db.transaction('projects', 'readonly').objectStore('projects').getAll()); }
  finally { db.close(); }
}

export async function getProjectFiles(projectId: string): Promise<WorkspaceFile[]> {
  const db = await openDb();
  try {
    const tx = db.transaction('files', 'readonly');
    return await requestValue(tx.objectStore('files').index('by-project').getAll(IDBKeyRange.only(projectId)));
  } finally { db.close(); }
}

export async function createProject(name: string): Promise<StudioProject> {
  const cleanName = name.trim();
  if (!cleanName) throw new Error('Enter a project name.');
  const now = new Date().toISOString();
  const project: StudioProject = { id: crypto.randomUUID(), name: cleanName, origin: 'empty', createdAt: now, updatedAt: now, fileCount: 1 };
  const readme = `# ${cleanName}\n\nA local Besttrade Studio workspace. Add or import project files to get started.\n`;
  const starter: WorkspaceFile = {
    key: `${project.id}:README.md`, projectId: project.id, path: 'README.md',
    bytes: new TextEncoder().encode(readme).buffer, isText: true, size: new TextEncoder().encode(readme).byteLength,
  };
  const db = await openDb();
  try {
    const tx = db.transaction(['projects', 'files'], 'readwrite');
    tx.objectStore('projects').add(project);
    tx.objectStore('files').add(starter);
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Could not create the local project.'));
      tx.onabort = () => reject(tx.error ?? new Error('Project creation was rolled back.'));
    });
  } finally { db.close(); }
  return project;
}

export async function importProject(name: string, files: Array<{ path: string; bytes: ArrayBuffer; isText: boolean }>): Promise<StudioProject> {
  const cleanName = name.trim();
  if (!cleanName) throw new Error('Enter a project name.');
  if (files.length === 0) throw new Error('The ZIP archive did not contain any files.');
  const now = new Date().toISOString();
  const project: StudioProject = { id: crypto.randomUUID(), name: cleanName, origin: 'zip', createdAt: now, updatedAt: now, fileCount: files.length };
  const db = await openDb();
  try {
    const tx = db.transaction(['projects', 'files'], 'readwrite');
    tx.objectStore('projects').add(project);
    const store = tx.objectStore('files');
    for (const file of files) store.add({ ...file, key: `${project.id}:${file.path}`, projectId: project.id, size: file.bytes.byteLength });
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Could not save imported project.'));
      tx.onabort = () => reject(tx.error ?? new Error('Project import was rolled back.'));
    });
  } finally { db.close(); }
  return project;
}

export async function saveTextFile(file: WorkspaceFile, text: string): Promise<void> {
  const bytes = new TextEncoder().encode(text);
  const updated: WorkspaceFile = { ...file, bytes: bytes.buffer, size: bytes.byteLength, isText: true };
  const db = await openDb();
  try {
    const tx = db.transaction(['files', 'projects'], 'readwrite');
    tx.objectStore('files').put(updated);
    const projects = tx.objectStore('projects');
    const project = await requestValue<StudioProject | undefined>(projects.get(file.projectId));
    if (project) projects.put({ ...project, updatedAt: new Date().toISOString() });
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Could not save this file.'));
      tx.onabort = () => reject(tx.error ?? new Error('File save was rolled back.'));
    });
  } finally { db.close(); }
}

export function decodeText(file: WorkspaceFile): string {
  return new TextDecoder('utf-8', { fatal: false }).decode(file.bytes);
}
