import React, { useMemo, useState } from 'react';
import { PromptVersion } from '../types/prompt';
import { Save, History, Braces } from 'lucide-react';

interface PromptEditorProps {
  version: PromptVersion;
  onUpdateDraft: (updates: Partial<PromptVersion>) => void;
  onCommit: (bumpType: 'major' | 'minor' | 'patch', message: string) => void;
  versionsCount: number;
}

export function PromptEditor({ version, onUpdateDraft, onCommit, versionsCount }: PromptEditorProps) {
  const [commitMessage, setCommitMessage] = useState('');
  const [bumpType, setBumpType] = useState<'major' | 'minor' | 'patch'>('minor');

  const extractVariables = (text: string) => {
    const regex = /\{\{([^}]+)\}\}/g;
    const matches = new Set<string>();
    let match;
    while ((match = regex.exec(text)) !== null) {
      matches.add(match[1].trim());
    }
    return Array.from(matches);
  };

  const templateVariables = useMemo(() => extractVariables(version.template), [version.template]);
  const systemVariables = useMemo(() => extractVariables(version.systemInstructions), [version.systemInstructions]);

  const allVariables = Array.from(new Set([...templateVariables, ...systemVariables]));

  return (
    <div className="flex h-full bg-white dark:bg-gray-800 transition-colors">
      {/* Editor Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0 border-r border-gray-200 dark:border-gray-700 transition-colors">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center bg-gray-50/50 dark:bg-gray-800/50 transition-colors">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Editor Workspace</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">Drafting based on v{version.version}</p>
          </div>
          <div className="flex items-center gap-2 text-sm text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-900/50 px-3 py-1.5 rounded-full font-medium transition-colors">
            <Braces className="w-4 h-4" />
            {allVariables.length} variable{allVariables.length !== 1 ? 's' : ''} extracted
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-gray-800 dark:text-gray-200">System Instructions (Optional)</label>
            <textarea
              value={version.systemInstructions}
              onChange={(e) => onUpdateDraft({ systemInstructions: e.target.value })}
              placeholder="e.g., You are a helpful assistant..."
              className="w-full h-24 p-4 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 font-mono text-sm resize-y transition-colors"
            />
          </div>

          <div className="space-y-2 flex-1 flex flex-col">
            <label className="block text-sm font-semibold text-gray-800 dark:text-gray-200">Prompt Template</label>
            <textarea
              value={version.template}
              onChange={(e) => onUpdateDraft({ template: e.target.value })}
              placeholder="e.g., Summarize this code: {{code}} with a tone of {{tone}}"
              className="w-full h-64 p-4 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 font-mono text-sm resize-y leading-relaxed transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Version Control Panel */}
      <div className="w-80 flex flex-col bg-gray-50 dark:bg-gray-900 border-l border-gray-200 dark:border-gray-700 transition-colors">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-sm font-bold text-gray-800 dark:text-gray-200 uppercase tracking-wider flex items-center gap-2">
            <History className="w-4 h-4" />
            Version Control
          </h3>
        </div>

        <div className="p-4 space-y-5">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Commit Message</label>
            <input
              type="text"
              value={commitMessage}
              onChange={(e) => setCommitMessage(e.target.value)}
              placeholder="Added specific tone variable"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 transition-colors"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Version Bump</label>
            <div className="flex bg-gray-200/50 dark:bg-gray-700/50 p-1 rounded-lg">
              {(['major', 'minor', 'patch'] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setBumpType(type)}
                  className={`flex-1 text-xs font-medium py-1.5 px-2 rounded-md capitalize transition-colors ${
                    bumpType === type
                      ? 'bg-white dark:bg-gray-600 shadow-sm text-indigo-700 dark:text-indigo-300 ring-1 ring-black/5 dark:ring-white/10'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => {
              if (!commitMessage) {
                alert('Please enter a commit message');
                return;
              }
              onCommit(bumpType, commitMessage);
              setCommitMessage('');
              setBumpType('minor');
            }}
            className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1 dark:focus:ring-offset-gray-900"
          >
            <Save className="w-4 h-4" />
            Commit v{version.version} → New
          </button>
          
          <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
            <div className="flex justify-between items-center mb-3">
               <h4 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Detected Variables</h4>
            </div>
            {allVariables.length === 0 ? (
              <p className="text-sm text-gray-400 dark:text-gray-500 italic">No variables detected. Use {`{{var}}`} syntax.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {allVariables.map(v => (
                  <span key={v} className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 shadow-sm transition-colors">
                    {`{{${v}}}`}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
