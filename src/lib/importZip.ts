import JSZip from 'jszip';
import { importProject, type StudioProject } from './workspace';

const MAX_ARCHIVE_BYTES = 50 * 1024 * 1024;
const MAX_FILES = 500;
const MAX_EXPANDED_BYTES = 150 * 1024 * 1024;
const MAX_SINGLE_FILE_BYTES = 20 * 1024 * 1024;
const TEXT_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.json', '.html', '.htm', '.css', '.scss', '.sass', '.md', '.txt', '.yml', '.yaml', '.xml', '.svg', '.env.example', '.gitignore', '.toml', '.sh', '.py', '.sql']);

function safePath(path: string): string {
  const normalized = path.replaceAll('\\', '/');
  if (!normalized || normalized.startsWith('/') || /^[a-zA-Z]:/.test(normalized) || normalized.includes('\0')) {
    throw new Error(`Unsafe archive path: ${path}`);
  }
  const segments = normalized.split('/');
  if (segments.some(segment => segment === '..' || segment === '.')) throw new Error(`Unsafe archive path: ${path}`);
  return segments.filter(Boolean).join('/');
}

function textCandidate(path: string, bytes: Uint8Array): boolean {
  const name = path.toLowerCase();
  const extension = name.slice(name.lastIndexOf('.'));
  if (name.endsWith('.env.example') || name.endsWith('.gitignore')) return true;
  if (!TEXT_EXTENSIONS.has(extension)) return false;
  return !bytes.subarray(0, Math.min(bytes.length, 8192)).includes(0);
}

export async function importZip(file: File, projectName: string): Promise<StudioProject> {
  if (file.size > MAX_ARCHIVE_BYTES) throw new Error('ZIP archives must be 50 MB or smaller.');
  if (!file.name.toLowerCase().endsWith('.zip')) throw new Error('Choose a .zip archive.');
  const zip = await JSZip.loadAsync(file, { checkCRC32: true });
  const entries = Object.values(zip.files).filter(entry => !entry.dir);
  if (entries.length === 0) throw new Error('The ZIP archive contains no files.');
  if (entries.length > MAX_FILES) throw new Error(`The archive contains more than ${MAX_FILES} files.`);

  const result: Array<{ path: string; bytes: ArrayBuffer; isText: boolean }> = [];
  let expanded = 0;
  for (const entry of entries) {
    const path = safePath(entry.name);
    const bytes = await entry.async('uint8array');
    expanded += bytes.byteLength;
    if (bytes.byteLength > MAX_SINGLE_FILE_BYTES) throw new Error(`${path} exceeds the 20 MB per-file limit.`);
    if (expanded > MAX_EXPANDED_BYTES) throw new Error('The expanded archive exceeds the 150 MB limit.');
    result.push({ path, bytes: bytes.slice().buffer, isText: textCandidate(path, bytes) });
  }
  return importProject(projectName, result);
}
