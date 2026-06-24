import React, { useState, useEffect } from 'react';
import { Prompt, PromptVersion, AppConfig, TestCase } from './types/prompt';
import { loadConfig, saveConfig, loadPrompts, savePrompts } from './lib/storage';
import { SettingsModal } from './components/SettingsModal';
import { PromptEditor } from './components/PromptEditor';
import { TestMatrix } from './components/TestMatrix';
import { ExportSnippet } from './components/ExportSnippet';
import { Settings, Plus, FileText, Beaker, Code, Database, ChevronRight, Hash, Tag, Moon, Sun } from 'lucide-react';

export default function App() {
  const [config, setConfig] = useState<AppConfig>(loadConfig());
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [activePromptId, setActivePromptId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'editor' | 'test' | 'export'>('editor');
  const [isSettingsOpen, setIsSettingsOpen] = useState(!loadConfig().geminiApiKey);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') === 'dark' || 
        (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return false;
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  // Initialize drafts
  const [draftVersion, setDraftVersion] = useState<Partial<PromptVersion>>({});

  useEffect(() => {
    setPrompts(loadPrompts());
  }, []);

  const handleSaveConfig = (newConfig: AppConfig) => {
    setConfig(newConfig);
    saveConfig(newConfig);
  };

  const handleCreatePrompt = () => {
    const newPrompt: Prompt = {
      id: crypto.randomUUID(),
      name: `Untitled Prompt ${prompts.length + 1}`,
      tags: [],
      versions: [
        {
          id: crypto.randomUUID(),
          version: '1.0.0',
          commitMessage: 'Initial Commit',
          template: 'Summarize this text:\n\n{{text}}',
          systemInstructions: 'You are a helpful assistant.',
          createdAt: Date.now()
        }
      ],
      testCases: [],
      activeVersionId: null, // will use latest if null
      updatedAt: Date.now()
    };
    newPrompt.activeVersionId = newPrompt.versions[0].id;
    const updated = [...prompts, newPrompt];
    setPrompts(updated);
    savePrompts(updated);
    setActivePromptId(newPrompt.id);
    setActiveTab('editor');
  };

  const activePrompt = prompts.find(p => p.id === activePromptId);
  const activeVersion = activePrompt?.versions.find(v => v.id === activePrompt?.activeVersionId) || activePrompt?.versions[0];
  
  // Update draft when active version changes
  useEffect(() => {
    if (activeVersion) {
      setDraftVersion({
        template: activeVersion.template,
        systemInstructions: activeVersion.systemInstructions
      });
    }
  }, [activeVersion?.id]);

  const handleUpdatePrompt = (updates: Partial<Prompt>) => {
    if (!activePromptId) return;
    const updated = prompts.map(p => p.id === activePromptId ? { ...p, ...updates, updatedAt: Date.now() } : p);
    setPrompts(updated);
    savePrompts(updated);
  };

  const handleCommit = (bumpType: 'major' | 'minor' | 'patch', message: string) => {
    if (!activePrompt || !activeVersion) return;
    
    const parts = activeVersion.version.split('.').map(Number);
    if (bumpType === 'major') {
      parts[0] += 1;
      parts[1] = 0;
      parts[2] = 0;
    } else if (bumpType === 'minor') {
      parts[1] += 1;
      parts[2] = 0;
    } else {
      parts[2] += 1;
    }
    
    const newVersionStr = parts.join('.');
    const newVersion: PromptVersion = {
      id: crypto.randomUUID(),
      version: newVersionStr,
      commitMessage: message,
      template: draftVersion.template || '',
      systemInstructions: draftVersion.systemInstructions || '',
      createdAt: Date.now()
    };
    
    const updatedVersions = [...activePrompt.versions, newVersion];
    handleUpdatePrompt({
      versions: updatedVersions,
      activeVersionId: newVersion.id
    });
  };

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900 font-sans text-gray-900 dark:text-gray-100 overflow-hidden transition-colors">
      {/* Sidebar */}
      <div className="w-72 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col shrink-0 transition-colors">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between bg-indigo-600 dark:bg-indigo-700 transition-colors">
          <div className="flex items-center gap-2 text-white">
            <Database className="w-5 h-5" />
            <h1 className="font-bold text-sm tracking-wide">PROMPT REGISTRY</h1>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="p-1.5 text-indigo-200 hover:text-white hover:bg-indigo-500 dark:hover:bg-indigo-600 rounded-md transition-colors"
            >
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button 
              onClick={() => setIsSettingsOpen(true)}
              className="p-1.5 text-indigo-200 hover:text-white hover:bg-indigo-500 dark:hover:bg-indigo-600 rounded-md transition-colors"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 flex-1 overflow-y-auto">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Saved Prompts</h2>
            <button 
              onClick={handleCreatePrompt}
              className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-gray-600 dark:text-gray-300 transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2">
            {prompts.map(prompt => {
              const latestV = prompt.versions[prompt.versions.length - 1];
              const isActive = prompt.id === activePromptId;
              return (
                <button
                  key={prompt.id}
                  onClick={() => setActivePromptId(prompt.id)}
                  className={`w-full text-left p-3 rounded-lg border transition-all ${
                    isActive 
                      ? 'bg-indigo-50 border-indigo-200 dark:bg-indigo-900/40 dark:border-indigo-500/30 shadow-sm' 
                      : 'bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-500/50 hover:shadow-sm'
                  }`}
                >
                  <div className="font-medium text-sm text-gray-900 dark:text-gray-100 truncate">{prompt.name}</div>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300">
                      v{latestV.version}
                    </span>
                    <span className="text-[10px] text-gray-500 dark:text-gray-400 truncate">
                      {new Date(prompt.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                </button>
              );
            })}
            {prompts.length === 0 && (
              <div className="text-center py-8 text-sm text-gray-500 dark:text-gray-400 italic border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-lg">
                No prompts created yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0 bg-gray-50 dark:bg-gray-900 transition-colors">
        {activePrompt && activeVersion ? (
          <>
            {/* Header */}
            <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors">
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  value={activePrompt.name}
                  onChange={(e) => handleUpdatePrompt({ name: e.target.value })}
                  className="text-xl font-bold text-gray-900 dark:text-gray-100 bg-transparent border-none focus:ring-0 p-0 hover:bg-gray-50 dark:hover:bg-gray-700 rounded px-1 -ml-1 transition-colors w-64"
                />
                <select
                  value={activeVersion.id}
                  onChange={(e) => handleUpdatePrompt({ activeVersionId: e.target.value })}
                  className="text-sm bg-gray-100 dark:bg-gray-700 border-none rounded-md py-1 pl-2 pr-8 text-gray-700 dark:text-gray-200 font-medium focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                >
                  {activePrompt.versions.map(v => (
                    <option key={v.id} value={v.id}>v{v.version}</option>
                  ))}
                </select>
              </div>

              {/* Navigation Tabs */}
              <div className="flex bg-gray-100 dark:bg-gray-700/50 p-1 rounded-lg shrink-0">
                <button
                  onClick={() => setActiveTab('editor')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
                    activeTab === 'editor' ? 'bg-white dark:bg-gray-600 shadow-sm text-indigo-600 dark:text-indigo-300' : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  Editor
                </button>
                <button
                  onClick={() => setActiveTab('test')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
                    activeTab === 'test' ? 'bg-white dark:bg-gray-600 shadow-sm text-indigo-600 dark:text-indigo-300' : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
                >
                  <Beaker className="w-4 h-4" />
                  Test Matrix
                </button>
                <button
                  onClick={() => setActiveTab('export')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
                    activeTab === 'export' ? 'bg-white dark:bg-gray-600 shadow-sm text-indigo-600 dark:text-indigo-300' : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
                >
                  <Code className="w-4 h-4" />
                  Export Snippet
                </button>
              </div>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 overflow-hidden relative m-4 border border-gray-200 dark:border-gray-700 rounded-xl shadow-sm bg-white dark:bg-gray-800 transition-colors">
              {activeTab === 'editor' && (
                <PromptEditor 
                  version={{...activeVersion, ...draftVersion}} 
                  onUpdateDraft={(updates) => setDraftVersion(prev => ({...prev, ...updates}))}
                  onCommit={handleCommit}
                  versionsCount={activePrompt.versions.length}
                />
              )}
              {activeTab === 'test' && (
                <TestMatrix 
                  version={activeVersion}
                  config={config}
                  testCases={activePrompt.testCases}
                  onUpdateTestCases={(tc) => handleUpdatePrompt({ testCases: tc })}
                />
              )}
              {activeTab === 'export' && (
                <ExportSnippet version={activeVersion} />
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-500 dark:text-gray-400">
            <Database className="w-16 h-16 text-gray-300 dark:text-gray-600 mb-4" />
            <h2 className="text-xl font-medium text-gray-900 dark:text-gray-100 mb-2">Prompt Registry</h2>
            <p className="max-w-md text-center text-sm mb-6">
              Create a new prompt to start drafting templates, versioning changes, and testing them against the Gemini API.
            </p>
            <button
              onClick={handleCreatePrompt}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-lg font-medium transition-colors"
            >
              <Plus className="w-5 h-5" />
              Create First Prompt
            </button>
          </div>
        )}
      </div>

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        config={config}
        onSave={handleSaveConfig}
      />
    </div>
  );
}

