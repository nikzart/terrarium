import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export interface AzureOpenAIConfig {
  endpoint: string;
  deployment: string;
  api_version: string;
  subscription_key: string;
}

export interface Config {
  azure_openai: AzureOpenAIConfig;
}

let cachedConfig: Config | null = null;

export function loadConfig(): Config {
  if (cachedConfig) {
    return cachedConfig;
  }

  try {
    const configPath = join(__dirname, '../../../config.json');
    const configFile = readFileSync(configPath, 'utf-8');
    cachedConfig = JSON.parse(configFile);

    if (!cachedConfig?.azure_openai) {
      throw new Error('Invalid config: missing azure_openai section');
    }

    return cachedConfig;
  } catch (error) {
    throw new Error(`Failed to load config: ${error}`);
  }
}

export function getAzureConfig(): AzureOpenAIConfig {
  return loadConfig().azure_openai;
}
