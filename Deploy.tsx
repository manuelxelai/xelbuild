import { useState, useRef, useCallback } from 'react';
import { useAppStore, type DeployFile, type DeployError, type DeployStatus } from '../store/appStore';
import { cn } from '../utils/cn';
import {
  Upload, FolderArchive, Rocket, AlertTriangle, CheckCircle2,
  XCircle, Wand2, Trash2, FileCode, FolderOpen,
  ChevronRight, ChevronDown, Terminal, Sparkles,
  Eye, X, File, Loader2, Globe, Download, Code, Play
} from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

// ============= CODE FIXER ENGINE =============

const fixCode = (content: string, errors: DeployError[]): string => {
  let fixed = content;
  
  // Sort errors by line number descending (fix from bottom to top to preserve line numbers)
  const sortedErrors = [...errors].filter(e => e.fixable).sort((a, b) => b.line - a.line);
  
  const lines = fixed.split('\n');
  
  for (const error of sortedErrors) {
    const lineIndex = error.line - 1;
    if (lineIndex < 0 || lineIndex >= lines.length) continue;
    
    switch (error.rule) {
      case 'html-doctype':
        if (!fixed.toLowerCase().includes('<!doctype')) {
          fixed = '<!DOCTYPE html>\n' + fixed;
        }
        break;
        
      case 'html-charset':
        if (fixed.includes('<head>') && !fixed.includes('<meta charset')) {
          fixed = fixed.replace('<head>', '<head>\n  <meta charset="UTF-8">');
        }
        break;
        
      case 'html-viewport':
        if (fixed.includes('<head>') && !fixed.includes('viewport')) {
          fixed = fixed.replace('<head>', '<head>\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">');
        }
        break;
        
      case 'a11y-img-alt':
        lines[lineIndex] = lines[lineIndex].replace(/<img([^>]*)>/g, (match, attrs) => {
          if (!attrs.includes('alt=')) {
            return `<img${attrs} alt="">`;
          }
          return match;
        });
        fixed = lines.join('\n');
        break;
        
      case 'no-console':
        lines[lineIndex] = lines[lineIndex].replace(/console\.log\s*\([^)]*\)\s*;?/g, '/* console.log removed */');
        fixed = lines.join('\n');
        break;
        
      case 'no-debugger':
        lines[lineIndex] = lines[lineIndex].replace(/debugger\s*;?/g, '/* debugger removed */');
        fixed = lines.join('\n');
        break;
        
      case 'no-var':
        lines[lineIndex] = lines[lineIndex].replace(/\bvar\s+/g, 'let ');
        fixed = lines.join('\n');
        break;
        
      case 'eqeqeq':
        lines[lineIndex] = lines[lineIndex].replace(/([^=!])={2}(?!=)/g, '$1===');
        lines[lineIndex] = lines[lineIndex].replace(/!={1}(?!=)/g, '!==');
        fixed = lines.join('\n');
        break;
        
      case 'css-important':
        lines[lineIndex] = lines[lineIndex].replace(/\s*!important/g, '');
        fixed = lines.join('\n');
        break;
        
      case 'security-env':
        // Mark file for exclusion
        fixed = '/* THIS FILE SHOULD NOT BE DEPLOYED - Contains secrets */\n' + fixed;
        break;
        
      case 'security-hardcoded':
        lines[lineIndex] = lines[lineIndex].replace(
          /(['"])(sk-[a-zA-Z0-9]+|api[_-]?key['"]\s*[:=]\s*['"][^'"]+)(['"])/gi,
          '$1process.env.API_KEY$3'
        );
        fixed = lines.join('\n');
        break;
    }
  }
  
  return fixed;
};

// ============= ANALYSIS ENGINE =============

const FILE_EXTENSIONS: Record<string, string> = {
  '.html': 'HTML', '.htm': 'HTML', '.css': 'CSS', '.scss': 'SCSS', '.sass': 'SASS',
  '.js': 'JavaScript', '.jsx': 'JSX', '.ts': 'TypeScript', '.tsx': 'TSX',
  '.json': 'JSON', '.md': 'Markdown', '.yaml': 'YAML', '.yml': 'YAML',
  '.py': 'Python', '.rb': 'Ruby', '.php': 'PHP', '.vue': 'Vue', '.svelte': 'Svelte',
};

function getFileType(name: string): string {
  const ext = '.' + name.split('.').pop()?.toLowerCase();
  return FILE_EXTENSIONS[ext] || 'Other';
}

function detectFramework(files: DeployFile[]): string {
  const names = files.map(f => f.name.toLowerCase());
  const hasPackageJson = files.find(f => f.name === 'package.json');

  if (names.includes('next.config.js') || names.includes('next.config.ts') || names.includes('next.config.mjs')) return 'Next.js';
  if (names.includes('nuxt.config.ts') || names.includes('nuxt.config.js')) return 'Nuxt';
  if (names.includes('svelte.config.js')) return 'SvelteKit';
  if (names.includes('astro.config.mjs') || names.includes('astro.config.ts')) return 'Astro';
  if (names.includes('vite.config.ts') || names.includes('vite.config.js')) {
    if (hasPackageJson) {
      if (hasPackageJson.content.includes('"react"')) return 'React + Vite';
      if (hasPackageJson.content.includes('"vue"')) return 'Vue + Vite';
      return 'Vite';
    }
    return 'Vite';
  }
  if (names.includes('angular.json')) return 'Angular';

  const hasHtml = names.some(n => n.endsWith('.html'));
  const hasCss = names.some(n => n.endsWith('.css'));
  const hasJs = names.some(n => n.endsWith('.js'));
  
  if (hasHtml && hasCss && hasJs) return 'Static HTML/CSS/JS';
  if (hasHtml && hasCss) return 'Static HTML/CSS';
  if (hasHtml) return 'Static HTML';

  return 'Unbekannt';
}

function analyzeFile(file: DeployFile): DeployError[] {
  const errors: DeployError[] = [];
  const lines = file.content.split('\n');
  const ext = '.' + file.name.split('.').pop()?.toLowerCase();

  // HTML checks
  if (['.html', '.htm'].includes(ext)) {
    if (!file.content.includes('<!DOCTYPE') && !file.content.includes('<!doctype')) {
      errors.push({ id: uuidv4(), file: file.path, line: 1, message: 'Fehlende DOCTYPE-Deklaration', severity: 'warning', rule: 'html-doctype', fixable: true, fixSuggestion: '<!DOCTYPE html> am Dateianfang hinzufügen', fixed: false });
    }
    if (!file.content.includes('<meta charset')) {
      errors.push({ id: uuidv4(), file: file.path, line: 1, message: 'Fehlende charset Meta-Tag', severity: 'warning', rule: 'html-charset', fixable: true, fixSuggestion: '<meta charset="UTF-8"> im <head> hinzufügen', fixed: false });
    }
    if (!file.content.includes('<meta name="viewport"')) {
      errors.push({ id: uuidv4(), file: file.path, line: 1, message: 'Fehlende viewport Meta-Tag – nicht mobile-responsive', severity: 'warning', rule: 'html-viewport', fixable: true, fixSuggestion: '<meta name="viewport" content="width=device-width, initial-scale=1.0"> hinzufügen', fixed: false });
    }
    lines.forEach((line, i) => {
      if (line.includes('<img') && !line.includes('alt=')) {
        errors.push({ id: uuidv4(), file: file.path, line: i + 1, message: 'Bild ohne alt-Attribut – Accessibility-Problem', severity: 'warning', rule: 'a11y-img-alt', fixable: true, fixSuggestion: 'alt="" Attribut zum <img> Tag hinzufügen', fixed: false });
      }
    });
  }

  // CSS checks
  if (['.css', '.scss', '.sass'].includes(ext)) {
    lines.forEach((line, i) => {
      if (line.includes('!important') && !line.trim().startsWith('//') && !line.trim().startsWith('/*')) {
        errors.push({ id: uuidv4(), file: file.path, line: i + 1, message: '!important verwendet – vermeidbarer Spezifitäts-Hack', severity: 'warning', rule: 'css-important', fixable: true, fixSuggestion: '!important entfernen', fixed: false });
      }
    });
  }

  // JS/TS checks
  if (['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs'].includes(ext)) {
    lines.forEach((line, i) => {
      const trimmed = line.trim();
      if ((trimmed.includes('console.log(') || trimmed.includes('console.log (')) && !trimmed.startsWith('//')) {
        errors.push({ id: uuidv4(), file: file.path, line: i + 1, message: 'console.log() gefunden – sollte in Produktion entfernt werden', severity: 'warning', rule: 'no-console', fixable: true, fixSuggestion: 'console.log() entfernen', fixed: false });
      }
      if (trimmed.includes('debugger') && !trimmed.startsWith('//')) {
        errors.push({ id: uuidv4(), file: file.path, line: i + 1, message: 'debugger Statement gefunden', severity: 'error', rule: 'no-debugger', fixable: true, fixSuggestion: 'debugger entfernen', fixed: false });
      }
      if (trimmed.includes('var ') && !trimmed.startsWith('//') && !trimmed.startsWith('*')) {
        errors.push({ id: uuidv4(), file: file.path, line: i + 1, message: '"var" verwendet – besser "const" oder "let"', severity: 'warning', rule: 'no-var', fixable: true, fixSuggestion: '"var" durch "let" ersetzen', fixed: false });
      }
      if (/[^=!<>]={2}[^=]/.test(line) && !trimmed.startsWith('//')) {
        errors.push({ id: uuidv4(), file: file.path, line: i + 1, message: 'Lose Gleichheit (==) statt strenger Gleichheit (===)', severity: 'warning', rule: 'eqeqeq', fixable: true, fixSuggestion: '== durch === ersetzen', fixed: false });
      }
      if (trimmed.includes('eval(') && !trimmed.startsWith('//')) {
        errors.push({ id: uuidv4(), file: file.path, line: i + 1, message: 'eval() ist ein Sicherheitsrisiko', severity: 'error', rule: 'no-eval', fixable: false, fixed: false });
      }
    });
  }

  // JSON checks
  if (ext === '.json') {
    try {
      JSON.parse(file.content);
    } catch (e: any) {
      errors.push({ id: uuidv4(), file: file.path, line: 1, message: `JSON Syntax-Fehler: ${e.message}`, severity: 'error', rule: 'json-valid', fixable: false, fixed: false });
    }
  }

  // ENV check
  if (file.name === '.env' || file.name.startsWith('.env.')) {
    errors.push({ id: uuidv4(), file: file.path, line: 1, message: '.env Datei gefunden – sollte nicht deployed werden!', severity: 'error', rule: 'security-env', fixable: true, fixSuggestion: '.env aus Deployment ausschließen', fixed: false });
  }

  // Security checks
  if (['.js', '.ts', '.jsx', '.tsx'].includes(ext)) {
    lines.forEach((line, i) => {
      if (/(['"])(sk-[a-zA-Z0-9]{20,})\1/.test(line)) {
        errors.push({ id: uuidv4(), file: file.path, line: i + 1, message: 'Hardcodierter API-Key gefunden!', severity: 'error', rule: 'security-hardcoded', fixable: true, fixSuggestion: 'API-Key in Umgebungsvariable auslagern', fixed: false });
      }
    });
  }

  return errors;
}

// ============= DEPLOY COMPONENT =============

export default function Deploy() {
  const {
    darkMode, deployProjects, activeDeployId, setActiveDeployId,
    createDeployProject, updateDeployProject, addDeployLog,
    addDeployFiles, setDeployErrors,
    deleteDeployProject, addNotification
  } = useAppStore();

  const [dragOver, setDragOver] = useState(false);
  const [viewFile, setViewFile] = useState<DeployFile | null>(null);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(['.']));
  const [tab, setTab] = useState<'files' | 'errors' | 'logs' | 'preview'>('files');
  const [fixingAll, setFixingAll] = useState(false);
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const activeProject = deployProjects.find(p => p.id === activeDeployId);

  const readFileContent = (file: globalThis.File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target?.result as string || '');
      reader.onerror = () => resolve('[Binärdatei]');
      reader.readAsText(file);
    });
  };

  const isTextFile = (name: string): boolean => {
    const textExts = ['.html','.htm','.css','.scss','.sass','.less','.js','.jsx','.ts','.tsx','.mjs','.cjs','.json','.md','.yaml','.yml','.xml','.svg','.txt','.py','.rb','.php','.vue','.svelte','.env','.gitignore','.sh'];
    const ext = '.' + name.split('.').pop()?.toLowerCase();
    return textExts.includes(ext);
  };

  const skipPaths = ['node_modules', '.git', '.next', 'dist', 'build', '__pycache__', '.cache'];

  const shouldSkip = (path: string): boolean => {
    return skipPaths.some(skip => path.includes('/' + skip + '/') || path.includes('/' + skip) || path.startsWith(skip + '/') || path === skip);
  };

  // Process files
  const processFiles = useCallback(async (fileList: globalThis.File[], projectName: string) => {
    const id = createDeployProject(projectName);
    addDeployLog(id, `📦 Projekt "${projectName}" erstellt`, 'info');
    updateDeployProject(id, { status: 'uploading' });

    const deployFiles: DeployFile[] = [];
    let skipped = 0;

    for (const file of fileList) {
      const relativePath = (file as any).webkitRelativePath || file.name;
      if (shouldSkip(relativePath)) { skipped++; continue; }
      
      if (!isTextFile(file.name)) {
        deployFiles.push({
          path: relativePath, name: file.name,
          content: `[Binärdatei: ${file.name}]`,
          size: file.size, type: getFileType(file.name), hasError: false, errors: [], fixed: false,
        });
        continue;
      }
      
      const content = await readFileContent(file);
      deployFiles.push({
        path: relativePath, name: file.name, content, size: file.size,
        type: getFileType(file.name), hasError: false, errors: [], fixed: false,
      });
    }

    if (skipped > 0) {
      addDeployLog(id, `⏭️ ${skipped} Dateien übersprungen (node_modules, etc.)`, 'info');
    }

    addDeployFiles(id, deployFiles);
    addDeployLog(id, `✅ ${deployFiles.length} Dateien geladen`, 'success');

    const framework = detectFramework(deployFiles);
    updateDeployProject(id, { framework, status: 'analyzing' });
    addDeployLog(id, `🔍 Framework: ${framework}`, 'info');

    await new Promise(r => setTimeout(r, 500));
    
    const allErrors: DeployError[] = [];
    for (const file of deployFiles) {
      if (file.content.startsWith('[Binärdatei:')) continue;
      const fileErrors = analyzeFile(file);
      allErrors.push(...fileErrors);
    }

    setDeployErrors(id, allErrors);

    const errorCount = allErrors.filter(e => e.severity === 'error').length;
    const warningCount = allErrors.filter(e => e.severity === 'warning').length;
    const fixableCount = allErrors.filter(e => e.fixable).length;

    if (allErrors.length === 0) {
      addDeployLog(id, `✨ Perfekt! Keine Probleme gefunden.`, 'success');
      updateDeployProject(id, { status: 'building' });
    } else {
      addDeployLog(id, `⚠️ ${errorCount} Fehler, ${warningCount} Warnungen gefunden`, errorCount > 0 ? 'error' : 'warning');
      addDeployLog(id, `🤖 ${fixableCount} können automatisch gefixt werden`, 'ai');
      updateDeployProject(id, { status: errorCount > 0 ? 'failed' : 'building' });
    }

    setTab('errors');
  }, [createDeployProject, addDeployLog, updateDeployProject, addDeployFiles, setDeployErrors]);

  // ECHTER KI-FIX - ändert den Code wirklich!
  const handleFixAll = async () => {
    if (!activeProject) return;
    setFixingAll(true);

    const fixableErrors = activeProject.errors.filter(e => e.fixable && !e.fixed);
    addDeployLog(activeProject.id, `🧠 KI-Fix startet: ${fixableErrors.length} Probleme...`, 'ai');
    updateDeployProject(activeProject.id, { status: 'fixing' });

    // Group errors by file
    const errorsByFile = new Map<string, DeployError[]>();
    for (const error of fixableErrors) {
      const existing = errorsByFile.get(error.file) || [];
      existing.push(error);
      errorsByFile.set(error.file, existing);
    }

    // Fix each file
    const updatedFiles = [...activeProject.files];
    let totalFixed = 0;

    for (const [filePath, fileErrors] of errorsByFile) {
      const fileIndex = updatedFiles.findIndex(f => f.path === filePath);
      if (fileIndex === -1) continue;

      const file = updatedFiles[fileIndex];
      const fixedContent = fixCode(file.content, fileErrors);
      
      updatedFiles[fileIndex] = {
        ...file,
        content: fixedContent,
        fixed: true,
        errors: file.errors.map(e => ({ ...e, fixed: e.fixable })),
      };

      totalFixed += fileErrors.length;
      addDeployLog(activeProject.id, `✅ ${file.name}: ${fileErrors.length} Fixes angewendet`, 'success');
      
      await new Promise(r => setTimeout(r, 200));
    }

    // Update project with fixed files
    updateDeployProject(activeProject.id, {
      files: updatedFiles,
      errors: activeProject.errors.map(e => e.fixable ? { ...e, fixed: true } : e),
      fixedCount: totalFixed,
      status: 'building',
    });

    addDeployLog(activeProject.id, `🎉 ${totalFixed} Probleme behoben!`, 'ai');
    setFixingAll(false);
    addNotification({ title: 'KI-Fix abgeschlossen', message: `${totalFixed} Probleme automatisch behoben`, type: 'success' });
  };

  // Download als ZIP
  const handleDownload = async () => {
    if (!activeProject) return;

    addDeployLog(activeProject.id, `📦 ZIP wird erstellt...`, 'info');

    const zip = new JSZip();
    
    for (const file of activeProject.files) {
      if (!file.content.startsWith('[Binärdatei:')) {
        zip.file(file.path, file.content);
      }
    }

    const blob = await zip.generateAsync({ type: 'blob' });
    saveAs(blob, `${activeProject.name}-fixed.zip`);
    
    addDeployLog(activeProject.id, `✅ Download gestartet: ${activeProject.name}-fixed.zip`, 'success');
    addNotification({ title: 'Download', message: 'ZIP-Datei wird heruntergeladen', type: 'success' });
  };

  // Live Preview für statische Seiten
  const handlePreview = () => {
    if (!activeProject) return;

    const indexFile = activeProject.files.find(f => 
      f.name === 'index.html' || f.path.endsWith('/index.html')
    );

    if (!indexFile) {
      addNotification({ title: 'Keine Preview', message: 'Keine index.html gefunden', type: 'warning' });
      return;
    }

    let html = indexFile.content;

    // Inline CSS
    const cssFiles = activeProject.files.filter(f => f.name.endsWith('.css'));
    for (const css of cssFiles) {
      const linkRegex = new RegExp(`<link[^>]*href=["']([^"']*${css.name})["'][^>]*>`, 'gi');
      html = html.replace(linkRegex, `<style>${css.content}</style>`);
    }

    // Inline JS
    const jsFiles = activeProject.files.filter(f => f.name.endsWith('.js') && !f.name.includes('.min.'));
    for (const js of jsFiles) {
      const scriptRegex = new RegExp(`<script[^>]*src=["']([^"']*${js.name})["'][^>]*></script>`, 'gi');
      html = html.replace(scriptRegex, `<script>${js.content}</script>`);
    }

    setPreviewHtml(html);
    setTab('preview');
    addDeployLog(activeProject.id, `👁️ Live-Preview geladen`, 'success');
  };

  // Drag & Drop
  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);

    const items = e.dataTransfer.items;
    const allFiles: globalThis.File[] = [];

    const readEntries = (entry: any): Promise<globalThis.File[]> => {
      return new Promise((resolve) => {
        if (entry.isFile) {
          entry.file((f: globalThis.File) => {
            Object.defineProperty(f, 'webkitRelativePath', { value: entry.fullPath.substring(1), writable: false });
            resolve([f]);
          });
        } else if (entry.isDirectory) {
          const reader = entry.createReader();
          reader.readEntries(async (entries: any[]) => {
            const results: globalThis.File[] = [];
            for (const e of entries) {
              const files = await readEntries(e);
              results.push(...files);
            }
            resolve(results);
          });
        } else {
          resolve([]);
        }
      });
    };

    if (items) {
      for (let i = 0; i < items.length; i++) {
        const entry = items[i].webkitGetAsEntry?.();
        if (entry) {
          const files = await readEntries(entry);
          allFiles.push(...files);
        }
      }
    }

    if (allFiles.length > 0) {
      const name = (allFiles[0] as any).webkitRelativePath?.split('/')[0] || 'Projekt';
      await processFiles(allFiles, name);
    }
  };

  const handleFileInput = async (e: React.ChangeEvent<HTMLInputElement>, isFolder: boolean) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const name = isFolder
      ? (files[0] as any).webkitRelativePath?.split('/')[0] || 'Projekt'
      : 'Projekt';
    await processFiles(files, name);
    e.target.value = '';
  };

  const toggleFolder = (path: string) => {
    setExpandedFolders(prev => {
      const next = new Set(prev);
      next.has(path) ? next.delete(path) : next.add(path);
      return next;
    });
  };

  // Status config
  const statusConfig: Record<DeployStatus, { label: string; color: string; icon: React.ReactNode }> = {
    idle: { label: 'Bereit', color: 'text-dark-400', icon: <FolderOpen size={14} /> },
    uploading: { label: 'Upload...', color: 'text-blue-500', icon: <Loader2 size={14} className="animate-spin" /> },
    analyzing: { label: 'Analyse...', color: 'text-amber-500', icon: <Loader2 size={14} className="animate-spin" /> },
    building: { label: 'Bereit', color: 'text-green-500', icon: <CheckCircle2 size={14} /> },
    fixing: { label: 'KI fixt...', color: 'text-purple-500', icon: <Loader2 size={14} className="animate-spin" /> },
    deploying: { label: 'Deploy...', color: 'text-orange-500', icon: <Loader2 size={14} className="animate-spin" /> },
    deployed: { label: 'Fertig ✨', color: 'text-green-500', icon: <Globe size={14} /> },
    failed: { label: 'Fehler', color: 'text-red-500', icon: <XCircle size={14} /> },
  };

  const severityConfig = {
    error: { color: 'text-red-500', bg: 'bg-red-500/10', icon: <XCircle size={14} /> },
    warning: { color: 'text-amber-500', bg: 'bg-amber-500/10', icon: <AlertTriangle size={14} /> },
    info: { color: 'text-blue-500', bg: 'bg-blue-500/10', icon: <Sparkles size={14} /> },
  };

  // Build file tree
  const buildFileTree = (files: DeployFile[]) => {
    const tree: Record<string, DeployFile[]> = {};
    files.forEach(f => {
      const parts = f.path.split('/');
      const folder = parts.length > 1 ? parts.slice(0, -1).join('/') : '.';
      if (!tree[folder]) tree[folder] = [];
      tree[folder].push(f);
    });
    return tree;
  };

  return (
    <div className="flex h-full animate-fade-in">
      {/* Left Panel */}
      <div className={cn('w-72 border-r flex flex-col shrink-0',
        darkMode ? 'bg-dark-900 border-dark-700' : 'bg-white border-dark-100')}>

        <div className={cn('px-4 py-4 border-b shrink-0',
          darkMode ? 'border-dark-700' : 'border-dark-100')}>
          <h2 className={cn('text-sm font-bold flex items-center gap-2', darkMode ? 'text-white' : 'text-dark-900')}>
            <Rocket size={16} className="text-xel-500" /> Deploy Center
          </h2>
          <p className="text-[10px] text-dark-400 mt-0.5">Echter Code-Fix • Download • Preview</p>
        </div>

        <div className="p-3 space-y-2 shrink-0">
          <input ref={fileInputRef} type="file" multiple className="hidden" onChange={(e) => handleFileInput(e, false)} />
          <input ref={folderInputRef} type="file" multiple className="hidden"
            {...{ webkitdirectory: '', directory: '' } as any}
            onChange={(e) => handleFileInput(e, true)} />

          <button onClick={() => folderInputRef.current?.click()}
            className="w-full flex items-center gap-2 px-3 py-2.5 bg-gradient-to-r from-xel-500 to-xel-700 text-white rounded-xl text-xs font-medium hover:shadow-lg transition-all">
            <FolderOpen size={14} /> Ordner hochladen
          </button>
          <button onClick={() => fileInputRef.current?.click()}
            className={cn('w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium border',
              darkMode ? 'border-dark-600 text-dark-300 hover:bg-dark-800' : 'border-dark-200 text-dark-600 hover:bg-dark-50')}>
            <Upload size={14} /> Dateien wählen
          </button>
        </div>

        {/* Project List */}
        <div className="flex-1 overflow-y-auto px-2 py-1">
          {deployProjects.length === 0 ? (
            <div className="text-center py-8 px-4">
              <FolderArchive size={32} className="text-dark-300 mx-auto mb-2" />
              <p className={cn('text-xs', darkMode ? 'text-dark-400' : 'text-dark-500')}>
                Lade einen Ordner hoch
              </p>
            </div>
          ) : (
            deployProjects.map(proj => {
              const errCount = proj.errors.filter(e => e.severity === 'error' && !e.fixed).length;
              const warnCount = proj.errors.filter(e => e.severity === 'warning' && !e.fixed).length;
              return (
                <button key={proj.id}
                  onClick={() => { setActiveDeployId(proj.id); setTab('files'); setPreviewHtml(null); }}
                  className={cn('w-full text-left p-3 rounded-xl mb-1 transition-all group',
                    activeDeployId === proj.id
                      ? darkMode ? 'bg-dark-800 ring-1 ring-xel-500/50' : 'bg-xel-50 ring-1 ring-xel-200'
                      : darkMode ? 'hover:bg-dark-800' : 'hover:bg-dark-50')}>
                  <div className="flex items-center justify-between">
                    <span className={cn('text-sm font-medium truncate', darkMode ? 'text-dark-100' : 'text-dark-800')}>
                      {proj.name}
                    </span>
                    <button onClick={(e) => { e.stopPropagation(); deleteDeployProject(proj.id); }}
                      className="opacity-0 group-hover:opacity-100 text-dark-400 hover:text-red-500 p-0.5">
                      <Trash2 size={12} />
                    </button>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={cn('flex items-center gap-1 text-[10px] font-medium', statusConfig[proj.status].color)}>
                      {statusConfig[proj.status].icon} {statusConfig[proj.status].label}
                    </span>
                    {errCount > 0 && <span className="text-[10px] text-red-500">{errCount}E</span>}
                    {warnCount > 0 && <span className="text-[10px] text-amber-500">{warnCount}W</span>}
                    {proj.fixedCount > 0 && <span className="text-[10px] text-green-500">✓{proj.fixedCount}</span>}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {!activeProject ? (
          <div className="flex-1 flex items-center justify-center p-8"
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}>
            <div className={cn(
              'w-full max-w-2xl rounded-3xl border-2 border-dashed p-12 text-center transition-all',
              dragOver ? 'border-xel-500 bg-xel-500/5 scale-[1.02]' : darkMode ? 'border-dark-600' : 'border-dark-200'
            )}>
              <div className={cn('w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6',
                dragOver ? 'bg-xel-500/10' : darkMode ? 'bg-dark-800' : 'bg-dark-50')}>
                {dragOver ? <Rocket size={36} className="text-xel-500 animate-bounce" /> : <Upload size={36} className="text-dark-300" />}
              </div>
              <h2 className={cn('text-xl font-bold mb-2', darkMode ? 'text-white' : 'text-dark-900')}>
                {dragOver ? 'Jetzt loslassen!' : 'Projekt hochladen'}
              </h2>
              <p className="text-sm text-dark-400 mb-6">
                Ziehe einen Ordner hierher oder klicke auf "Ordner hochladen"
              </p>
              
              <div className="flex items-center justify-center gap-6 text-dark-400">
                {[
                  { icon: <Code size={14} />, text: 'Echte Code-Analyse' },
                  { icon: <Wand2 size={14} />, text: 'Echte KI-Fixes' },
                  { icon: <Download size={14} />, text: 'ZIP Download' },
                  { icon: <Eye size={14} />, text: 'Live Preview' },
                ].map(f => (
                  <div key={f.text} className="flex items-center gap-1.5 text-xs">
                    {f.icon} {f.text}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className={cn('px-6 py-4 border-b shrink-0 flex items-center justify-between',
              darkMode ? 'border-dark-700' : 'border-dark-100')}>
              <div className="flex items-center gap-3">
                <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center',
                  darkMode ? 'bg-dark-800' : 'bg-dark-50')}>
                  <FileCode size={20} className="text-xel-500" />
                </div>
                <div>
                  <h2 className={cn('font-bold', darkMode ? 'text-white' : 'text-dark-900')}>{activeProject.name}</h2>
                  <div className="flex items-center gap-2 text-xs text-dark-400">
                    <span>{activeProject.files.length} Dateien</span>
                    {activeProject.framework && <span className="text-xel-500">{activeProject.framework}</span>}
                    <span className={cn('flex items-center gap-1', statusConfig[activeProject.status].color)}>
                      {statusConfig[activeProject.status].icon} {statusConfig[activeProject.status].label}
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                {activeProject.errors.filter(e => e.fixable && !e.fixed).length > 0 && (
                  <button onClick={handleFixAll} disabled={fixingAll}
                    className={cn('flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium transition-all',
                      fixingAll ? 'bg-purple-500/20 text-purple-400' : 'bg-gradient-to-r from-purple-500 to-purple-700 text-white hover:shadow-lg')}>
                    {fixingAll ? <Loader2 size={14} className="animate-spin" /> : <Wand2 size={14} />}
                    {fixingAll ? 'Fixing...' : `KI-Fix (${activeProject.errors.filter(e => e.fixable && !e.fixed).length})`}
                  </button>
                )}
                
                <button onClick={handlePreview}
                  className={cn('flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium',
                    darkMode ? 'bg-dark-700 text-dark-300 hover:bg-dark-600' : 'bg-dark-100 text-dark-600 hover:bg-dark-200')}>
                  <Play size={14} /> Preview
                </button>
                
                <button onClick={handleDownload}
                  className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-accent-500 to-accent-600 text-white rounded-xl text-xs font-medium hover:shadow-lg transition-all">
                  <Download size={14} /> ZIP Download
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className={cn('px-6 border-b flex gap-0 shrink-0', darkMode ? 'border-dark-700' : 'border-dark-100')}>
              {([
                { key: 'files', label: 'Dateien', icon: <FolderOpen size={13} /> },
                { key: 'errors', label: 'Probleme', icon: <AlertTriangle size={13} />, count: activeProject.errors.filter(e => !e.fixed).length },
                { key: 'logs', label: 'Logs', icon: <Terminal size={13} /> },
                { key: 'preview', label: 'Preview', icon: <Eye size={13} /> },
              ] as const).map(t => (
                <button key={t.key} onClick={() => setTab(t.key)}
                  className={cn('flex items-center gap-1.5 px-4 py-3 text-xs font-medium border-b-2 -mb-px transition-colors',
                    tab === t.key ? 'border-xel-500 text-xel-500' : 'border-transparent text-dark-400 hover:text-dark-600')}>
                  {t.icon} {t.label}
                  {'count' in t && t.count !== undefined && t.count > 0 && (
                    <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full',
                      t.key === 'errors' ? 'bg-red-500/10 text-red-500' : 'bg-dark-100 text-dark-500')}>
                      {t.count}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto">
              {/* FILES */}
              {tab === 'files' && (
                <div className="flex h-full">
                  <div className={cn('w-72 border-r overflow-y-auto p-3', darkMode ? 'border-dark-700' : 'border-dark-100')}>
                    {Object.entries(buildFileTree(activeProject.files)).sort(([a], [b]) => a.localeCompare(b)).map(([folder, files]) => (
                      <div key={folder} className="mb-1">
                        <button onClick={() => toggleFolder(folder)}
                          className={cn('flex items-center gap-1.5 w-full text-left px-2 py-1.5 rounded-lg text-xs font-medium',
                            darkMode ? 'text-dark-300 hover:bg-dark-800' : 'text-dark-600 hover:bg-dark-50')}>
                          {expandedFolders.has(folder) ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                          <FolderOpen size={12} className="text-xel-500" />
                          <span className="truncate">{folder === '.' ? 'root' : folder}</span>
                        </button>
                        {expandedFolders.has(folder) && (
                          <div className="ml-4 space-y-0.5">
                            {files.map(f => (
                              <button key={f.path} onClick={() => setViewFile(f)}
                                className={cn('flex items-center gap-1.5 w-full text-left px-2 py-1.5 rounded-lg text-xs',
                                  viewFile?.path === f.path
                                    ? darkMode ? 'bg-xel-600/20 text-xel-400' : 'bg-xel-50 text-xel-700'
                                    : darkMode ? 'text-dark-300 hover:bg-dark-800' : 'text-dark-600 hover:bg-dark-50')}>
                                <File size={11} className={f.hasError && !f.fixed ? 'text-red-500' : f.fixed ? 'text-green-500' : 'text-dark-400'} />
                                <span className="truncate">{f.name}</span>
                                {f.fixed && <CheckCircle2 size={10} className="text-green-500 ml-auto" />}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="flex-1 overflow-auto">
                    {viewFile ? (
                      <div className="p-4">
                        <div className="flex items-center justify-between mb-3">
                          <div>
                            <h3 className={cn('text-sm font-semibold flex items-center gap-2', darkMode ? 'text-white' : 'text-dark-900')}>
                              {viewFile.name}
                              {viewFile.fixed && <span className="text-[10px] bg-green-500/10 text-green-500 px-2 py-0.5 rounded-full">GEFIXT</span>}
                            </h3>
                            <p className="text-[10px] text-dark-400">{viewFile.path}</p>
                          </div>
                          <button onClick={() => setViewFile(null)} className="text-dark-400 hover:text-dark-600"><X size={16} /></button>
                        </div>
                        <pre className={cn('text-[11px] leading-5 p-4 rounded-xl overflow-auto font-mono whitespace-pre',
                          darkMode ? 'bg-dark-900 text-dark-200' : 'bg-dark-50 text-dark-700')}>
                          {viewFile.content.split('\n').map((line, i) => (
                            <div key={i} className="flex">
                              <span className="w-8 text-right pr-3 select-none text-dark-400">{i + 1}</span>
                              <span>{line}</span>
                            </div>
                          ))}
                        </pre>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center h-full text-dark-400 text-sm">
                        <FileCode size={32} className="opacity-50 mr-2" /> Datei auswählen
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ERRORS */}
              {tab === 'errors' && (
                <div className="p-6 space-y-4">
                  <div className="grid grid-cols-4 gap-3">
                    {[
                      { label: 'Fehler', count: activeProject.errors.filter(e => e.severity === 'error' && !e.fixed).length, color: 'text-red-500', bg: 'bg-red-500/10' },
                      { label: 'Warnungen', count: activeProject.errors.filter(e => e.severity === 'warning' && !e.fixed).length, color: 'text-amber-500', bg: 'bg-amber-500/10' },
                      { label: 'Fixbar', count: activeProject.errors.filter(e => e.fixable && !e.fixed).length, color: 'text-purple-500', bg: 'bg-purple-500/10' },
                      { label: 'Gefixt ✓', count: activeProject.errors.filter(e => e.fixed).length, color: 'text-green-500', bg: 'bg-green-500/10' },
                    ].map(s => (
                      <div key={s.label} className={cn('rounded-xl p-3 text-center', s.bg)}>
                        <p className={cn('text-xl font-bold', s.color)}>{s.count}</p>
                        <p className="text-[10px] text-dark-400 font-medium">{s.label}</p>
                      </div>
                    ))}
                  </div>

                  {activeProject.errors.length === 0 ? (
                    <div className="text-center py-12">
                      <CheckCircle2 size={40} className="text-green-500 mx-auto mb-3" />
                      <p className={cn('font-semibold', darkMode ? 'text-white' : 'text-dark-900')}>Perfekt!</p>
                      <p className="text-xs text-dark-400">Keine Probleme gefunden</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {activeProject.errors.map(err => (
                        <div key={err.id} className={cn(
                          'flex items-start gap-3 p-3 rounded-xl transition-all',
                          err.fixed ? 'opacity-50' : '',
                          darkMode ? 'bg-dark-800' : 'bg-white border border-dark-100'
                        )}>
                          <span className={cn('mt-0.5 shrink-0', err.fixed ? 'text-green-500' : severityConfig[err.severity].color)}>
                            {err.fixed ? <CheckCircle2 size={16} /> : severityConfig[err.severity].icon}
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={cn('text-xs font-semibold', err.fixed ? 'text-green-500 line-through' : severityConfig[err.severity].color)}>
                                {err.severity.toUpperCase()}
                              </span>
                              <span className="text-xs text-dark-400">{err.file}:{err.line}</span>
                              {err.fixed && <span className="text-[10px] text-green-500 font-bold">✓ GEFIXT</span>}
                            </div>
                            <p className={cn('text-sm mt-0.5', err.fixed ? 'line-through text-dark-400' : darkMode ? 'text-dark-100' : 'text-dark-800')}>
                              {err.message}
                            </p>
                            {err.fixSuggestion && !err.fixed && (
                              <p className="text-xs text-dark-400 mt-1">💡 {err.fixSuggestion}</p>
                            )}
                          </div>
                          {err.fixable && !err.fixed && (
                            <button onClick={() => {
                              // Single fix
                              const file = activeProject.files.find(f => f.path === err.file);
                              if (file) {
                                const fixed = fixCode(file.content, [err]);
                                const updatedFiles = activeProject.files.map(f => 
                                  f.path === err.file ? { ...f, content: fixed, fixed: true } : f
                                );
                                updateDeployProject(activeProject.id, {
                                  files: updatedFiles,
                                  errors: activeProject.errors.map(e => e.id === err.id ? { ...e, fixed: true } : e),
                                  fixedCount: activeProject.fixedCount + 1,
                                });
                                addDeployLog(activeProject.id, `✅ Gefixt: ${err.message}`, 'success');
                              }
                            }}
                              className="shrink-0 flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-purple-500 to-purple-700 text-white rounded-lg text-[10px] font-bold">
                              <Wand2 size={11} /> Fix
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* LOGS */}
              {tab === 'logs' && (
                <div className={cn('p-4 font-mono text-xs space-y-1', darkMode ? 'bg-dark-950' : 'bg-dark-900')}>
                  {activeProject.logs.map(log => (
                    <div key={log.id} className="flex items-start gap-2 py-1">
                      <span className="text-dark-500 shrink-0 w-16 text-right">
                        {new Date(log.timestamp).toLocaleTimeString('de', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                      <span className={cn(
                        log.type === 'success' ? 'text-green-400' :
                        log.type === 'error' ? 'text-red-400' :
                        log.type === 'warning' ? 'text-amber-400' :
                        log.type === 'ai' ? 'text-purple-400' : 'text-dark-300'
                      )}>{log.message}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* PREVIEW */}
              {tab === 'preview' && (
                <div className="h-full flex flex-col">
                  {previewHtml ? (
                    <>
                      <div className={cn('px-4 py-2 border-b flex items-center justify-between',
                        darkMode ? 'border-dark-700 bg-dark-800' : 'border-dark-100 bg-dark-50')}>
                        <span className="text-xs text-dark-400 flex items-center gap-2">
                          <Globe size={12} /> Live Preview
                        </span>
                        <button onClick={() => setPreviewHtml(null)} className="text-xs text-dark-400 hover:text-dark-600">
                          Schließen
                        </button>
                      </div>
                      <iframe
                        ref={iframeRef}
                        srcDoc={previewHtml}
                        className="flex-1 w-full bg-white"
                        sandbox="allow-scripts"
                        title="Preview"
                      />
                    </>
                  ) : (
                    <div className="flex-1 flex items-center justify-center">
                      <div className="text-center">
                        <Eye size={40} className="text-dark-300 mx-auto mb-3" />
                        <p className={cn('font-medium', darkMode ? 'text-dark-300' : 'text-dark-500')}>Keine Preview</p>
                        <p className="text-xs text-dark-400 mt-1">Klicke auf "Preview" um die Seite zu laden</p>
                        <button onClick={handlePreview}
                          className="mt-4 flex items-center gap-1.5 px-4 py-2 bg-xel-500 text-white rounded-xl text-xs font-medium mx-auto">
                          <Play size={14} /> Preview starten
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
