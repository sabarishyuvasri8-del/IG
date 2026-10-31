import dotenv from 'dotenv';
dotenv.config();

export interface AtlassianConfig {
  siteUrl: string;
  email: string;
  apiToken: string;
  defaultProjectKey: string;
  defaultReleaseName: string;
  isLiveConfigured: boolean;
}

export function loadAtlassianConfig(): AtlassianConfig {
  const siteUrl = (
    process.env.ATLASSIAN_SITE_URL ||
    process.env.JIRA_URL ||
    process.env.ATLASSIAN_HOST ||
    process.env.ATLASSIAN_INSTANCE_URL ||
    ''
  ).replace(/\/+$/, '');

  const email = (
    process.env.ATLASSIAN_EMAIL ||
    process.env.JIRA_EMAIL ||
    process.env.ATLASSIAN_USERNAME ||
    ''
  ).trim();

  const apiToken = (
    process.env.ATLASSIAN_API_TOKEN ||
    process.env.JIRA_API_TOKEN ||
    process.env.ATLASSIAN_TOKEN ||
    ''
  ).trim();

  const defaultProjectKey = (
    process.env.ATLASSIAN_PROJECT_KEY ||
    process.env.JIRA_PROJECT ||
    'ATLAS'
  ).trim();

  const defaultReleaseName = (
    process.env.ATLASSIAN_TARGET_RELEASE ||
    process.env.TARGET_RELEASE ||
    '2.8.0'
  ).trim();

  const isLiveConfigured = Boolean(siteUrl && email && apiToken);

  return {
    siteUrl,
    email,
    apiToken,
    defaultProjectKey,
    defaultReleaseName,
    isLiveConfigured
  };
}

export const atlassianConfig = loadAtlassianConfig();
