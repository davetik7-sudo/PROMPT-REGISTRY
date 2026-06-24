import { Prompt, AppConfig } from '../types/prompt';

export const loadConfig = (): AppConfig => {
  try {
    const data = localStorage.getItem('prompt_registry_config');
    return data ? JSON.parse(data) : { geminiApiKey: '' };
  } catch (e) {
    return { geminiApiKey: '' };
  }
};

export const saveConfig = (config: AppConfig) => {
  localStorage.setItem('prompt_registry_config', JSON.stringify(config));
};

export const loadPrompts = (): Prompt[] => {
  try {
    const data = localStorage.getItem('prompt_registry_prompts');
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
};

export const savePrompts = (prompts: Prompt[]) => {
  localStorage.setItem('prompt_registry_prompts', JSON.stringify(prompts));
};
