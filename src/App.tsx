import { useEffect, useMemo, useRef, useState } from 'react';
import Editor from '@monaco-editor/react';
import {
  Activity, AlertCircle, ArrowUpRight, Bot, Boxes, Braces, Check,
  ChevronDown, ChevronRight, CircleHelp, Clock3, Code2, Command, File,
  FileCode2, Folder, FolderGit2, GitBranch, Github, HardDrive, LayoutDashboard,
  Menu, Monitor, MoreHorizontal, PanelLeftClose, Play, Plus, Rocket, Search, Settings2,
  Shield, Sparkles, Upload, X, Zap,
} from 'lucide-react';
import { BESTTRADE_STUDIO_AREAS } from './studio/area-registry';
import { importZip } from './lib/importZip';
import { createProject, decodeText, getProjectFiles, listProjects, saveTextFile, type StudioProject, type WorkspaceFile } from './lib/workspace';

type Page = 'Overview' | 'My Projects' | 'Website Area Manager' | 'Code Editor' | 'AI Development Assistant' | 'GitHub Manager' | 'Changes and History' | 'Build Logs' | 'Preview Manager' | 'Deployments' | 'Workspace Settings' | 'Security' | 'Account Settings';

const NAV: Array<{ title: string; icon: typeof LayoutDashboard; section: string }> = [
  { title: 'Overview', icon: LayoutDashboard, section: 'WORKSPACE' },
  { title: 'My Projects', icon: Boxes, section: 'WORKSPACE' },
  { title: 'Website Area Manager', icon: PanelLeftClose, section: 'BUILD' },
  { title: 'Code Editor', icon: Code2, section: 'BUILD' },
  { title: 'AI Development Assistant', icon: Sparkles, section: 'BUILD' },
  { title: 'GitHub Manager', icon: Github, section: 'SOURCE CONTROL' },
  { title: 'Changes and History', icon: Clock3, section: 'SOURCE CONTROL' },
  { title: 'Build Logs', icon: Activity, section: 'DELIVERY' },
  { title: 'Preview Manager', icon: Monitor, section: 'DELIVERY' },
  { title: 'Deployments', icon: Rocket, section: 'DELIVERY' },
];
const SETTINGS_NAV = [
  { title: 'Workspace Settings' as Page, icon: Settings2 },
  { title: 'Security' as Page, icon: Shield },
  { title: 'Account Settings' as Page, icon: Command },
];
const AREAS = BESTTRADE_STUDIO_AREAS;

function App() {
  const [page, setPage] = useState<Page>('Overview');
  const [projects, setProjects] = useState<StudioProject[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [files, setFiles] = useState<WorkspaceFile[]>([]);
  const [selectedFileKey, setSelectedFileKey] = useState('');
  const [draft, setDraft] = useState('');
  const [savedText, setSavedText] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [modal, setModal] = useState<'create' | 'import' | ''>('');
  const [projectName, setProjectName] = useState('');
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const selectedProject = projects.find(project => project.id === selectedProjectId);
  const selectedFile = files.find(file => file.key === selectedFileKey);
  const isDirty = draft !== savedText;
  const filteredFiles = useMemo(() => files.filter(file => file.path.toLowerCase().includes(search.toLowerCase())), [files, search]);

  const refreshProjects = async () => {
    const next = await listProjects();
    next.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    setProjects(next);
    return next;
  };

  useEffect(() => {
    refreshProjects().catch(reason => setError(reason instanceof Error ? reason.message : 'Could not load local workspace.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedProjectId) { setFiles([]); setSelectedFileKey(''); return; }
    getProjectFiles(selectedProjectId).then(next => {
      setFiles(next.sort((a, b) => a.path.localeCompare(b.path)));
      if (selectedFileKey && !next.some(file => file.key === selectedFileKey)) setSelectedFileKey('');
    }).catch(reason => setError(reason instanceof Error ? reason.message : 'Could not open this project.'));
  }, [selectedProjectId]);

  useEffect(() => {
    if (!selectedFile) { setDraft(''); setSavedText(''); return; }
    if (!selectedFile.isText) { setDraft(''); setSavedText(''); return; }
    const text = decodeText(selectedFile);
    setDraft(text);
    setSavedText(text);
  }, [selectedFileKey, files]);

  const addProject = async () => {
    try {
      setError('');
      const created = await createProject(projectName);
      const next = await refreshProjects();
      setSelectedProjectId(created.id);
      setProjectName(''); setModal(''); setPage('Code Editor');
      setNotice(`Created “${created.name}” in this browser’s local workspace.`);
      return next;
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not create project.'); }
  };

  const startImport = () => { setError(''); setProjectName(''); setModal('import'); };
  const importSelectedZip = async (file?: File) => {
    if (!file) return;
    try {
      setError('');
      const name = projectName.trim() || file.name.replace(/\.zip$/i, '');
      const imported = await importZip(file, name);
      await refreshProjects();
      setSelectedProjectId(imported.id);
      setModal(''); setProjectName(''); setPage('Code Editor');
      setNotice(`Imported ${imported.fileCount} files from ${file.name}. Files are stored in this browser only.`);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'ZIP import failed.'); }
  };

  const saveCurrentFile = async () => {
    if (!selectedFile || !isDirty) return;
    setSaving(true); setError('');
    try {
      await saveTextFile(selectedFile, draft);
      const updatedFiles = await getProjectFiles(selectedFile.projectId);
      setFiles(updatedFiles.sort((a, b) => a.path.localeCompare(b.path)));
      setSavedText(draft);
      await refreshProjects();
      setNotice('Saved to this browser’s local workspace. It has not been committed or pushed.');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not save file.'); }
    finally { setSaving(false); }
  };

  const showProject = (project: StudioProject) => {
    setSelectedProjectId(project.id); setPage('Code Editor');
  };

  const visibleHtml = selectedFile?.isText && /\.html?$/i.test(selectedFile.path) ? draft : '';
  const fileExtension = selectedFile?.path.split('.').pop()?.toUpperCase() ?? 'TEXT';

  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Braces size={21}/></div><div><strong>BESTTRADE</strong><span>STUDIO <i>PREVIEW</i></span></div><button className="icon-button mobile-menu" aria-label="Menu"><Menu size={18}/></button></div>
      <div className="workspace-picker"><span className="workspace-avatar">BT</span><div className="workspace-label"><strong>Personal workspace</strong><small>Local session</small></div><ChevronDown size={15}/></div>
      <nav className="nav-list">
        {['WORKSPACE','BUILD','SOURCE CONTROL','DELIVERY'].map(section => <div key={section}>
          <div className="nav-section">{section}</div>
          {NAV.filter(item => item.section === section).map(item => <button key={item.title} className={`nav-item ${page === item.title ? 'active' : ''}`} onClick={() => setPage(item.title as Page)}><item.icon size={17}/><span>{item.title}</span>{item.title === 'My Projects' && projects.length > 0 && <b className="nav-count">{projects.length}</b>}</button>)}
        </div>)}
      </nav>
      <div className="nav-bottom"><div className="nav-section">PREFERENCES</div>{SETTINGS_NAV.map(item => <button key={item.title} className={`nav-item ${page === item.title ? 'active' : ''}`} onClick={() => setPage(item.title)}><item.icon size={17}/><span>{item.title}</span></button>)}</div>
      <div className="sidebar-footer"><div className="connection-row"><span className="status-dot muted"/> Local workspace only</div><button className="help-link" onClick={() => setPage('Workspace Settings')}><CircleHelp size={15}/> Setup guide <ArrowUpRight size={13}/></button></div>
    </aside>

    <main className="main-area">
      <header className="topbar"><div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14}/><strong>{page}</strong>{selectedProject && <><ChevronRight size={14}/><span>{selectedProject.name}</span></>}</div><div className="topbar-right"><div className="local-pill"><HardDrive size={14}/> LOCAL ONLY</div><div className="avatar">M</div></div></header>
      {error && <div className="toast error-toast"><AlertCircle size={16}/><span>{error}</span><button onClick={() => setError('')}><X size={15}/></button></div>}
      {notice && <div className="toast success-toast"><Check size={16}/><span>{notice}</span><button onClick={() => setNotice('')}><X size={15}/></button></div>}
      {page === 'Code Editor' ? <>
        <div className="editor-toolbar"><div className="editor-project-select"><FolderGit2 size={17}/><select value={selectedProjectId} onChange={e => setSelectedProjectId(e.target.value)}><option value="">Select a project</option>{projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}</select><GitBranch size={15}/><span>local</span></div><div className="editor-toolbar-actions"><span className={`save-state ${isDirty ? 'unsaved' : ''}`}>{isDirty ? 'Unsaved changes' : 'All changes saved locally'}</span><button className="button secondary small" disabled={!isDirty || saving} onClick={() => void saveCurrentFile()}>{saving ? 'Saving…' : 'Save file'}</button><button className="button primary small" onClick={() => setPage('Preview Manager')}><Play size={14}/> Preview</button></div></div>
        <div className="editor-layout">
          <section className="file-panel"><div className="panel-head"><strong>EXPLORER</strong><button title="Import project ZIP" className="tiny-icon" onClick={startImport}><Upload size={15}/></button></div>{selectedProject ? <><div className="project-root"><ChevronDown size={14}/><Folder size={15}/><strong>{selectedProject.name}</strong></div><div className="file-search"><Search size={14}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Find a file"/></div><div className="file-tree">{filteredFiles.map(file => <button key={file.key} className={`file-row ${selectedFileKey === file.key ? 'selected' : ''}`} onClick={() => setSelectedFileKey(file.key)}><FileCode2 size={14}/><span>{file.path}</span></button>)}{filteredFiles.length === 0 && <div className="file-empty">{files.length ? 'No matching files.' : 'No files in this workspace yet.'}</div>}</div><div className="file-panel-foot">{files.length} file{files.length === 1 ? '' : 's'} · browser storage</div></> : <div className="file-empty centered">Choose a project to open its files.</div>}</section>
          <section className="code-panel"><div className="tab-strip">{selectedFile ? <div className="editor-tab active"><FileCode2 size={14}/><span>{selectedFile.path.split('/').pop()}</span>{isDirty && <i/>}</div> : <div className="empty-tab">No file open</div>}<span className="tab-spacer"/><span className="language-tag">{selectedFile ? fileExtension : 'BESTTRADE'}</span></div>{selectedFile && !selectedFile.isText ? <div className="binary-message"><File size={27}/><strong>Binary asset</strong><span>This file is stored in the local project workspace and is not shown in the text editor.</span></div> : selectedFile ? <Editor height="100%" language={languageFor(selectedFile.path)} theme="vs-dark" value={draft} onChange={value => setDraft(value ?? '')} options={{ minimap: { enabled: false }, fontSize: 13, fontFamily: 'JetBrains Mono, ui-monospace, monospace', lineNumbers: 'on', scrollBeyondLastLine: false, automaticLayout: true, tabSize: 2, wordWrap: 'on', padding: { top: 14 } }} /> : <div className="welcome-editor"><div className="welcome-icon"><Code2 size={25}/></div><h2>Open a project file</h2><p>{selectedProject ? 'Choose a text file in the explorer, or import a source ZIP to populate this workspace.' : 'Select an existing project or create a new local workspace to get started.'}</p><button className="button secondary" onClick={() => setModal('create')}><Plus size={15}/> New project</button><button className="button ghost" onClick={startImport}><Upload size={15}/> Import ZIP</button></div>}</section>
        </div>
        <div className="statusbar"><span><GitBranch size={13}/> local-workspace</span><span>{selectedFile?.path ?? 'No file selected'}</span><span>{isDirty ? 'Unsaved' : 'Saved locally'}</span></div>
      </> : <div className="page-content">
        {page === 'Overview' && <Overview projects={projects} loading={loading} onNavigate={setPage} onCreate={() => setModal('create')} onImport={startImport} onOpen={showProject}/>}
        {page === 'My Projects' && <ProjectsPage projects={projects} loading={loading} onCreate={() => setModal('create')} onImport={startImport} onOpen={showProject}/>}
        {page === 'Website Area Manager' && <AreaPage/>}
        {page === 'AI Development Assistant' && <IntegrationPage title="AI Development Assistant" icon={<Bot size={21}/>} intro="AI-assisted edits are not enabled in this build." details="Configure a server-side AI provider and isolated project tools before enabling source-reading or code-writing actions. No project source has been sent to an AI service."/>}
        {page === 'GitHub Manager' && <IntegrationPage title="GitHub Manager" icon={<Github size={21}/>} intro="A GitHub App is not connected to this workspace." details="Repository discovery, branches, commits, pull requests, and synchronization require a backend GitHub App installation. This browser-local workspace does not have repository credentials."/>}
        {page === 'Deployments' && <IntegrationPage title="Deployment manager" icon={<Rocket size={21}/>} intro="No deployment provider is configured." details="A successful code save or GitHub push is not a production deployment. Configure a hosting adapter and credentials before publishing a live application."/>}
        {page === 'Preview Manager' && <PreviewPage html={visibleHtml} path={selectedFile?.path ?? ''} onBack={() => setPage('Code Editor')}/>}
        {page === 'Changes and History' && <IntegrationPage title="Changes and history" icon={<Clock3 size={21}/>} intro="Local file edits are saved in this browser." details="Versioned changesets, Git diff against a remote branch, commit history and approvals require a connected repository backend. No remote Git state is available."/>}
        {page === 'Build Logs' && <IntegrationPage title="Build logs" icon={<Activity size={21}/>} intro="Build execution is not configured." details="Imported project code is not executed by this browser workspace. Add isolated build workers and resource limits before enabling install, build, or test commands."/>}
        {['Workspace Settings','Security','Account Settings'].includes(page) && <IntegrationPage title={page} icon={<Settings2 size={21}/>} intro="This is a local, single-browser workspace." details="Authentication, shared workspaces, server-side persistence and project access controls are not configured. Projects remain in this browser’s IndexedDB until browser data is cleared."/>}
      </div>}
    </main>

    <input ref={fileInput} type="file" accept=".zip,application/zip" hidden onChange={event => { const file = event.target.files?.[0]; if (file) { if (!projectName.trim()) setProjectName(file.name.replace(/\.zip$/i, '')); void importSelectedZip(file); } event.currentTarget.value = ''; }}/>
    {modal && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setModal(''); }}><div className="modal"><div className="modal-head"><div><span className="eyebrow">PROJECT WORKSPACE</span><h2>{modal === 'create' ? 'Create a project' : 'Import project ZIP'}</h2></div><button className="icon-button" onClick={() => setModal('')}><X size={18}/></button></div><p>{modal === 'create' ? 'Create a new empty workspace stored in this browser.' : 'Import a source archive into browser storage. ZIP extraction is size-limited and rejects unsafe paths.'}</p><label className="field-label">Project name<input autoFocus value={projectName} onChange={e => setProjectName(e.target.value)} placeholder="e.g. My website" onKeyDown={event => { if (event.key === 'Enter' && modal === 'create') void addProject(); }}/></label>{modal === 'import' && <div className="upload-note"><Upload size={17}/><span>Up to 50 MB compressed · 150 MB expanded · 500 files</span></div>}<div className="modal-actions"><button className="button ghost" onClick={() => setModal('')}>Cancel</button>{modal === 'create' ? <button className="button primary" onClick={() => void addProject()}><Plus size={15}/> Create locally</button> : <button className="button primary" onClick={() => { if (!projectName.trim()) { setError('Enter a project name or let the ZIP filename be used.'); } fileInput.current?.click(); }}><Upload size={15}/> Choose ZIP</button>}</div></div></div>}
  </div>;
}

function languageFor(path: string): string {
  const ext = path.split('.').pop()?.toLowerCase();
  const map: Record<string, string> = { ts: 'typescript', tsx: 'typescript', js: 'javascript', jsx: 'javascript', json: 'json', html: 'html', htm: 'html', css: 'css', scss: 'scss', md: 'markdown', yml: 'yaml', yaml: 'yaml', xml: 'xml', svg: 'xml', sh: 'shell', py: 'python', sql: 'sql' };
  return map[ext ?? ''] ?? 'plaintext';
}

function Overview({ projects, loading, onNavigate, onCreate, onImport, onOpen }: { projects: StudioProject[]; loading: boolean; onNavigate: (page: Page) => void; onCreate: () => void; onImport: () => void; onOpen: (project: StudioProject) => void }) {
  return <>
    <div className="page-heading"><div><div className="eyebrow">DEVELOPMENT WORKSPACE</div><h1>Good to see you.</h1><p>Manage web projects, inspect source, and make changes in a local workspace.</p></div><div className="heading-actions"><button className="button secondary" onClick={onImport}><Upload size={15}/> Import project</button><button className="button primary" onClick={onCreate}><Plus size={16}/> New project</button></div></div>
    <div className="notice-banner"><div className="notice-icon"><AlertCircle size={17}/></div><div><strong>Local workspace mode</strong><span>Projects are stored in this browser. GitHub, AI, build workers, accounts, and hosting are not connected.</span></div><button className="text-button" onClick={() => onNavigate('Workspace Settings')}>View setup <ArrowUpRight size={13}/></button></div>
    <div className="stats-grid"><Stat title="Projects" value={loading ? '—' : String(projects.length)} detail="Saved in this browser" icon={<Boxes size={17}/>} tone="teal"/><Stat title="Files imported" value={loading ? '—' : String(projects.reduce((sum, project) => sum + project.fileCount, 0))} detail="Across local workspaces" icon={<FileCode2 size={17}/>} tone="purple"/><Stat title="GitHub" value="Not connected" detail="Requires GitHub App setup" icon={<Github size={17}/>} tone="blue"/><Stat title="Deployments" value="Not configured" detail="No hosting provider" icon={<Rocket size={17}/>} tone="orange"/></div>
    <div className="section-title-row"><div><h2>Recent projects</h2><p>Projects you create or import will appear here.</p></div><button className="text-button" onClick={() => onNavigate('My Projects')}>View all <ArrowUpRight size={14}/></button></div>
    {!loading && projects.length === 0 ? <div className="empty-card"><div className="empty-illustration"><FolderGit2 size={26}/></div><h3>No projects yet</h3><p>Create a local workspace or import a ZIP source archive to begin. The NEXTTRADE source bundle has not been imported into this workspace.</p><div className="empty-actions"><button className="button primary" onClick={onCreate}><Plus size={15}/> Create project</button><button className="button secondary" onClick={onImport}><Upload size={15}/> Import ZIP</button></div></div> : projects.length > 0 && <div className="project-grid">{projects.slice(0, 4).map(project => <ProjectCard key={project.id} project={project} onOpen={() => onOpen(project)}/>)}</div>}
    <div className="section-title-row quick-title"><div><h2>Workspace modules</h2><p>Connect services before using remote or hosted workflows.</p></div></div>
    <div className="module-grid"><ModuleCard icon={<Github size={18}/>} title="GitHub Manager" label="Setup required" text="Repositories, branches and pull requests" onClick={() => onNavigate('GitHub Manager')}/><ModuleCard icon={<Sparkles size={18}/>} title="AI Assistant" label="Setup required" text="AI provider and controlled project tools" onClick={() => onNavigate('AI Development Assistant')}/><ModuleCard icon={<Rocket size={18}/>} title="Deployments" label="Setup required" text="Hosting adapter and deployment credentials" onClick={() => onNavigate('Deployments')}/></div>
  </>;
}
function Stat({ title, value, detail, icon, tone }: { title: string; value: string; detail: string; icon: React.ReactNode; tone: string }) { return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><div className="stat-title">{title}</div><div className="stat-value">{value}</div><div className="stat-detail">{detail}</div></div>; }
function ProjectCard({ project, onOpen }: { project: StudioProject; onOpen: () => void }) { return <button className="project-card" onClick={onOpen}><div className="project-card-top"><div className="project-logo"><FolderGit2 size={18}/></div><MoreHorizontal size={17}/></div><strong>{project.name}</strong><span className="project-origin">{project.origin === 'zip' ? 'Imported ZIP' : 'Local project'} <span>·</span> {project.fileCount} files</span><div className="project-card-bottom"><span><span className="status-dot teal-dot"/> Local storage</span><span>{new Date(project.updatedAt).toLocaleDateString()}</span></div></button>; }
function ProjectsPage({ projects, loading, onCreate, onImport, onOpen }: { projects: StudioProject[]; loading: boolean; onCreate: () => void; onImport: () => void; onOpen: (project: StudioProject) => void }) { return <><div className="page-heading"><div><div className="eyebrow">WORKSPACE</div><h1>My Projects</h1><p>Independent project files stored in this browser.</p></div><div className="heading-actions"><button className="button secondary" onClick={onImport}><Upload size={15}/> Import ZIP</button><button className="button primary" onClick={onCreate}><Plus size={15}/> New project</button></div></div>{loading ? <div className="empty-card">Loading local projects…</div> : projects.length ? <div className="project-grid">{projects.map(project => <ProjectCard key={project.id} project={project} onOpen={() => onOpen(project)}/>)}</div> : <div className="empty-card"><div className="empty-illustration"><Folder size={25}/></div><h3>Your project list is empty</h3><p>Create a blank local workspace or import a ZIP. Nothing is automatically sent to GitHub or a hosting provider.</p><div className="empty-actions"><button className="button primary" onClick={onCreate}><Plus size={15}/> New project</button><button className="button secondary" onClick={onImport}><Upload size={15}/> Import ZIP</button></div></div>}</>; }
function AreaPage() { return <><div className="page-heading"><div><div className="eyebrow">VISUAL EDITING</div><h1>Website Area Manager</h1><p>Area definitions from the existing Studio adapter manifest.</p></div><div className="configured-pill"><span className="status-dot amber-dot"/> Requires imported NEXTTRADE source</div></div><div className="notice-banner compact"><div className="notice-icon"><AlertCircle size={17}/></div><div><strong>Adapter present; source project absent</strong><span>The ten-area manifest exists in this branch, but the NEXTTRADE archive and matching component source are not in this repository workspace. No source edit controls are enabled until mappings can be verified.</span></div></div><div className="area-grid">{AREAS.map((area, index) => <div className="area-card" key={area.id}><div className="area-number">{String(index + 1).padStart(2, '0')}</div><div className="area-card-content"><strong>{area.label}</strong><p>{area.description}</p><div className="area-meta"><span>{area.category}</span><span>{area.sourceFiles.length} source mapping{area.sourceFiles.length === 1 ? '' : 's'}</span></div></div><span className="area-lock"><Shield size={14}/> Not mapped</span></div>)}</div></>; }
function IntegrationPage({ title, icon, intro, details }: { title: string; icon: React.ReactNode; intro: string; details: string }) { return <><div className="page-heading"><div><div className="eyebrow">WORKSPACE MODULE</div><h1>{title}</h1><p>Actual integration state for this workspace.</p></div></div><div className="integration-card"><div className="integration-icon">{icon}</div><span className="integration-state"><span className="status-dot amber-dot"/> NOT CONFIGURED</span><h2>{intro}</h2><p>{details}</p><div className="integration-foot"><Shield size={15}/><span>No credentials or external service status are being simulated.</span></div></div></>; }
function PreviewPage({ html, path, onBack }: { html: string; path: string; onBack: () => void }) { return <><div className="page-heading preview-heading"><div><div className="eyebrow">SAFE STATIC PREVIEW</div><h1>Preview Manager</h1><p>{path ? `Showing ${path} in a sandboxed, script-disabled frame.` : 'Open an HTML file in Code Editor to preview its markup.'}</p></div><button className="button secondary" onClick={onBack}><Code2 size={15}/> Back to editor</button></div><div className="preview-window"><div className="preview-chrome"><div className="browser-dots"><i/><i/><i/></div><div className="preview-url"><Shield size={12}/> local preview · scripts disabled</div><button className="tiny-icon" title="Refresh preview" onClick={() => window.dispatchEvent(new Event('resize'))}><Zap size={14}/></button></div>{html ? <iframe title="Static project HTML preview" sandbox="" srcDoc={html}/> : <div className="preview-placeholder"><Monitor size={27}/><strong>No HTML file selected</strong><span>Select an .html file in the code editor first. Imported application code is not executed here.</span></div>}</div><div className="security-note"><Shield size={15}/><span>This preview sandbox does not allow scripts, forms, popups, or same-origin access. Full application previews require an isolated execution service.</span></div></>; }
function ModuleCard({ icon, title, label, text, onClick }: { icon: React.ReactNode; title: string; label: string; text: string; onClick: () => void }) { return <button className="module-card" onClick={onClick}><div className="module-icon">{icon}</div><div className="module-copy"><strong>{title}</strong><span>{text}</span></div><div className="module-label">{label}<ArrowUpRight size={13}/></div></button>; }

export default App;
