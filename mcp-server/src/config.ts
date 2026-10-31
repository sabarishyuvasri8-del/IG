import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

// Attempt to load .env from current directory or parent directory
const cwdEnv = path.resolve(process.cwd(), '.env');
const parentEnv = path.resolve(process.cwd(), '../.env');

if (fs.existsSync(cwdEnv)) {
  dotenv.config({ path: cwdEnv });
} else if (fs.existsSync(parentEnv)) {
  dotenv.config({ path: parentEnv });
} else {
  dotenv.config();
}

export type AuthMode = 'BASIC' | 'BEARER' | 'SANDBOX_BENCHMARK';
export type TransportMode = 'stdio' | 'sse';

export interface AtlassianConfig {
  siteUrl: string;
  email: string;
  apiToken: string;
  bearerToken: string;
  authMode: AuthMode;
  defaultProjectKey: string;
  defaultReleaseName: string;
  isLiveConfigured: boolean;
  transport: TransportMode;
  port: number;
}

export function loadAtlassianConfig(): AtlassianConfig {
  const args = process.argv.slice(2);

  // CLI argument parsing overrides
  const getArg = (flag: string): string | null => {
    const idx = args.indexOf(flag);
    if (idx !== -1 && idx + 1 < args.length) {
      return args[idx + 1];
    }
    return null;
  };

  const siteUrl = (
    getArg('--url') ||
    process.env.ATLASSIAN_SITE_URL ||
    process.env.JIRA_URL ||
    process.env.ATLASSIAN_HOST ||
    process.env.ATLASSIAN_INSTANCE_URL ||
    ''
  ).replace(/\/+$/, '');

  const email = (
    getArg('--email') ||
    process.env.ATLASSIAN_EMAIL ||
    process.env.JIRA_EMAIL ||
    process.env.ATLASSIAN_USERNAME ||
    ''
  ).trim();

  const apiToken = (
    getArg('--token') ||
    process.env.ATLASSIAN_API_TOKEN ||
    process.env.JIRA_API_TOKEN ||
    process.env.ATLASSIAN_TOKEN ||
    ''
  ).trim();

  const bearerToken = (
    getArg('--bearer') ||
    process.env.ATLASSIAN_BEARER_TOKEN ||
    process.env.ATLASSIAN_PAT ||
    process.env.ATLASSIAN_OAUTH_TOKEN ||
    ''
  ).trim();

  const defaultProjectKey = (
    getArg('--project') ||
    process.env.ATLASSIAN_PROJECT_KEY ||
    process.env.JIRA_PROJECT ||
    'ATLAS'
  ).trim();

  const defaultReleaseName = (
    getArg('--release') ||
    process.env.ATLASSIAN_TARGET_RELEASE ||
    process.env.TARGET_RELEASE ||
    '2.8.0'
  ).trim();

  // Transport mode: stdio (default) or sse (HTTP Server-Sent Events)
  const transportArg = getArg('--transport');
  const transport: TransportMode = (
    transportArg === 'sse' || process.env.MCP_TRANSPORT === 'sse'
      ? 'sse'
      : 'stdio'
  );

  const port = parseInt(
    getArg('--port') || process.env.PORT || process.env.MCP_PORT || '3001',
    10
  );

  let authMode: AuthMode = 'SANDBOX_BENCHMARK';
  if (bearerToken && siteUrl) {
    authMode = 'BEARER';
  } else if (email && apiToken && siteUrl) {
    authMode = 'BASIC';
  }

  const isLiveConfigured = authMode !== 'SANDBOX_BENCHMARK';

  return {
    siteUrl,
    email,
    apiToken,
    bearerToken,
    authMode,
    defaultProjectKey,
    defaultReleaseName,
    isLiveConfigured,
    transport,
    port
  };
}

export const atlassianConfig = loadAtlassianConfig();
