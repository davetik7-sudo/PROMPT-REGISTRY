import React, { useState } from 'react';
import { PromptVersion, TestCase, AppConfig } from '../types/prompt';
import { Play, Clock, Coins, ThumbsUp, ThumbsDown, Plus, Trash2, AlertCircle } from 'lucide-react';
import { GoogleGenAI } from '@google/genai';

interface TestMatrixProps {
  version: PromptVersion;
  config: AppConfig;
  testCases: TestCase[];
  onUpdateTestCases: (testCases: TestCase[]) => void;
}

export function TestMatrix({ version, config, testCases, onUpdateTestCases }: TestMatrixProps) {
  const [isRunning, setIsRunning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const extractVariables = (text: string) => {
    const regex = /\{\{([^}]+)\}\}/g;
    const matches = new Set<string>();
    let match;
    while ((match = regex.exec(text)) !== null) {
      matches.add(match[1].trim());
    }
    return Array.from(matches);
  };

  const allVariables = Array.from(new Set([
    ...extractVariables(version.template),
    ...extractVariables(version.systemInstructions)
  ]));

  const handleAddTestCase = () => {
    const newCase: TestCase = {
      id: crypto.randomUUID(),
      name: `Test Case ${testCases.length + 1}`,
      variables: allVariables.reduce((acc, v) => ({ ...acc, [v]: '' }), {})
    };
    onUpdateTestCases([...testCases, newCase]);
  };

  const handleUpdateTestCase = (id: string, updates: Partial<TestCase>) => {
    onUpdateTestCases(testCases.map(tc => tc.id === id ? { ...tc, ...updates } : tc));
  };

  const handleDeleteTestCase = (id: string) => {
    onUpdateTestCases(testCases.filter(tc => tc.id !== id));
  };

  const runTest = async (testCase: TestCase) => {
    if (!config.geminiApiKey) {
      setError("Please configure your Gemini API Key in Global Settings first.");
      return;
    }
    
    setError(null);
    setIsRunning(testCase.id);
    
    try {
      const ai = new GoogleGenAI({ apiKey: config.geminiApiKey });
      
      let finalizedTemplate = version.template;
      let finalizedSystem = version.systemInstructions;
      
      for (const [key, value] of Object.entries(testCase.variables)) {
        const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
        finalizedTemplate = finalizedTemplate.replace(regex, value);
        finalizedSystem = finalizedSystem.replace(regex, value);
      }

      const startTime = performance.now();
      
      const response = await ai.models.generateContent({
        model: 'gemini-3.1-pro-preview',
        contents: finalizedTemplate,
        config: finalizedSystem ? {
          systemInstruction: finalizedSystem,
        } : undefined
      });

      const latencyMs = Math.round(performance.now() - startTime);
      const text = response.text || "No response generated.";
      const tokens = response.usageMetadata?.totalTokenCount || 0;
      
      handleUpdateTestCase(testCase.id, {
        lastRun: {
          response: text,
          latencyMs,
          tokens,
          timestamp: Date.now(),
          approved: undefined,
        }
      });
      
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to run test. Check your API key and console.");
    } finally {
      setIsRunning(null);
    }
  };

  const toggleApproval = (testCaseId: string, approved: boolean) => {
    const tc = testCases.find(t => t.id === testCaseId);
    if (tc?.lastRun) {
      handleUpdateTestCase(testCaseId, {
        lastRun: {
          ...tc.lastRun,
          approved: tc.lastRun.approved === approved ? undefined : approved
        }
      });
    }
  };

  const completedTests = testCases.filter(t => t.lastRun);
  const totalTestsRun = completedTests.length;
  const avgLatency = totalTestsRun > 0 
    ? Math.round(completedTests.reduce((acc, t) => acc + (t.lastRun?.latencyMs || 0), 0) / totalTestsRun)
    : 0;
  const totalTokens = completedTests.reduce((acc, t) => acc + (t.lastRun?.tokens || 0), 0);
  const ratedTests = completedTests.filter(t => t.lastRun?.approved !== undefined);
  const approvedTests = ratedTests.filter(t => t.lastRun?.approved === true).length;
  const approvalRate = ratedTests.length > 0 ? Math.round((approvedTests / ratedTests.length) * 100) : 0;

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-800 transition-colors">
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center bg-gray-50/50 dark:bg-gray-800/50 transition-colors">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Automated Matrix Testing Lab</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Evaluating v{version.version}</p>
        </div>
        <button
          onClick={handleAddTestCase}
          className="flex items-center gap-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-600 px-3 py-1.5 rounded-lg text-sm font-medium shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Test Case
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-4 p-4 border-b border-gray-100 dark:border-gray-700 bg-gray-50/30 dark:bg-gray-900/30 transition-colors">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col transition-colors">
          <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1 flex items-center gap-1"><Play className="w-3.5 h-3.5" /> Tests Run</span>
          <span className="text-2xl font-bold text-gray-900 dark:text-gray-100">{totalTestsRun} <span className="text-sm font-normal text-gray-500 dark:text-gray-400">/ {testCases.length}</span></span>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col transition-colors">
          <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1 flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> Avg Latency</span>
          <span className="text-2xl font-bold text-gray-900 dark:text-gray-100">{avgLatency} <span className="text-sm font-normal text-gray-500 dark:text-gray-400">ms</span></span>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col transition-colors">
          <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1 flex items-center gap-1"><Coins className="w-3.5 h-3.5" /> Total Tokens</span>
          <span className="text-2xl font-bold text-gray-900 dark:text-gray-100">{totalTokens.toLocaleString()}</span>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col transition-colors">
          <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1 flex items-center gap-1"><ThumbsUp className="w-3.5 h-3.5" /> Approval Rate</span>
          <span className="text-2xl font-bold text-gray-900 dark:text-gray-100">{ratedTests.length > 0 ? `${approvalRate}%` : '--'} <span className="text-sm font-normal text-gray-500 dark:text-gray-400">{ratedTests.length > 0 ? `(${approvedTests}/${ratedTests.length})` : 'Unrated'}</span></span>
        </div>
      </div>

      {error && (
        <div className="m-4 p-4 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800/50 rounded-lg flex items-start gap-3 transition-colors">
          <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
          <div className="text-sm text-red-800 dark:text-red-300">{error}</div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {testCases.length === 0 ? (
          <div className="text-center py-12 text-gray-500 dark:text-gray-400 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl transition-colors">
            <p className="mb-2">No test cases defined.</p>
            <p className="text-sm">Add a test case to provide variable inputs and evaluate the prompt.</p>
          </div>
        ) : (
          testCases.map((tc) => (
            <div key={tc.id} className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden shadow-sm transition-colors">
              <div className="bg-gray-50 dark:bg-gray-800/50 px-4 py-3 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center transition-colors">
                <input 
                  type="text" 
                  value={tc.name}
                  onChange={(e) => handleUpdateTestCase(tc.id, { name: e.target.value })}
                  className="font-medium text-gray-900 dark:text-gray-100 bg-transparent border-none focus:ring-0 p-0 text-sm w-64 hover:bg-white dark:hover:bg-gray-700 rounded px-1 -ml-1 transition-colors"
                />
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleDeleteTestCase(tc.id)}
                    className="p-1.5 text-gray-400 dark:text-gray-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded transition-colors"
                    title="Delete Test Case"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => runTest(tc)}
                    disabled={isRunning === tc.id}
                    className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition-colors disabled:opacity-50"
                  >
                    {isRunning === tc.id ? (
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    Run Test
                  </button>
                </div>
              </div>
              
              <div className="flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-gray-200 dark:divide-gray-700 transition-colors">
                {/* Inputs */}
                <div className="p-4 md:w-1/3 bg-white dark:bg-gray-800 space-y-3 transition-colors">
                  <h4 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Variables</h4>
                  {allVariables.length === 0 ? (
                     <p className="text-sm text-gray-400 dark:text-gray-500 italic">No variables in template.</p>
                  ) : (
                    allVariables.map(v => (
                      <div key={v}>
                        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1 font-mono">{v}</label>
                        <textarea
                          value={tc.variables[v] || ''}
                          onChange={(e) => handleUpdateTestCase(tc.id, { 
                            variables: { ...tc.variables, [v]: e.target.value } 
                          })}
                          placeholder={`Value for {{${v}}}`}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded text-sm focus:ring-1 focus:ring-indigo-500 focus:outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 min-h-[60px] resize-y transition-colors"
                        />
                      </div>
                    ))
                  )}
                </div>
                
                {/* Output */}
                <div className="p-4 md:w-2/3 bg-gray-50/50 dark:bg-gray-800/50 flex flex-col transition-colors">
                  <h4 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">AI Response</h4>
                  {tc.lastRun ? (
                    <div className="flex flex-col h-full">
                      <div className="flex-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap font-sans overflow-y-auto max-h-[300px] transition-colors">
                        {tc.lastRun.response}
                      </div>
                      
                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400 font-mono">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" /> {tc.lastRun.latencyMs}ms
                          </span>
                          {tc.lastRun.tokens !== undefined && (
                            <span className="flex items-center gap-1">
                              <Coins className="w-3.5 h-3.5" /> {tc.lastRun.tokens} tokens
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => toggleApproval(tc.id, true)}
                            className={`p-1.5 rounded-md transition-colors ${tc.lastRun.approved === true ? 'bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-400' : 'text-gray-400 dark:text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700'}`}
                            title="Approve"
                          >
                            <ThumbsUp className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => toggleApproval(tc.id, false)}
                            className={`p-1.5 rounded-md transition-colors ${tc.lastRun.approved === false ? 'bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-400' : 'text-gray-400 dark:text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700'}`}
                            title="Reject"
                          >
                            <ThumbsDown className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 flex items-center justify-center text-sm text-gray-400 dark:text-gray-500 italic bg-white dark:bg-gray-800 border border-dashed border-gray-200 dark:border-gray-700 rounded-lg p-6 text-center transition-colors">
                      Click "Run Test" to generate a response.
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
