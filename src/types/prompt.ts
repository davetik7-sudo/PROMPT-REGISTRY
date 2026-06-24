export interface AppConfig {
  geminiApiKey: string;
}

export interface PromptVersion {
  id: string;
  version: string; // e.g., "1.0.0"
  commitMessage: string;
  template: string;
  systemInstructions: string;
  createdAt: number;
}

export interface TestCase {
  id: string;
  name: string;
  variables: Record<string, string>;
  lastRun?: {
    response: string;
    latencyMs: number;
    tokens?: number;
    approved?: boolean;
    timestamp: number;
  };
}

export interface Prompt {
  id: string;
  name: string;
  tags: string[];
  versions: PromptVersion[];
  testCases: TestCase[];
  activeVersionId: string | null;
  updatedAt: number;
}
