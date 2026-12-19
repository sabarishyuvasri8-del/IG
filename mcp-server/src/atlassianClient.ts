import { atlassianConfig } from './config.js';
import {
  MOCK_ISSUES,
  MOCK_COMPONENTS,
  MOCK_ADRS,
  MOCK_GRAPH_NODES,
  MOCK_GRAPH_EDGES,
  MOCK_RISKS,
  MOCK_RELEASE_REPORT_280
} from '../../dist/mock/atlassianData.js';

export interface AtlassianUser {
  displayName: string;
  emailAddress: string;
  accountId: string;
  active: boolean;
  timeZone?: string;
}

export interface ConnectionStatus {
  mode: 'LIVE_ATLASSIAN_CLOUD' | 'SANDBOX_DEMO_BENCHMARK';
  authType: 'BASIC_AUTH' | 'BEARER_TOKEN' | 'SANDBOX_BENCHMARK';
  connected: boolean;
  siteUrl: string;
  user?: AtlassianUser;
  accessibleProjects?: { key: string; name: string }[];
  latencyMs: number;
  message: string;
}

function escapeJqlValue(value: string): string {
  return value.replace(/[\x00-\x1f\x7f]/g, '').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function assertValidProjectKey(key: string): string {
  const cleaned = key.trim().toUpperCase();
  if (!/^[A-Z][A-Z0-9_]{0,19}$/.test(cleaned)) {
    throw new Error('Invalid project key format.');
  }
  return cleaned;
}

function assertValidIssueKey(key: string): string {
  const cleaned = key.trim().toUpperCase();
  if (!/^[A-Z][A-Z0-9_]{0,19}-\d{1,10}$/.test(cleaned)) {
    throw new Error('Invalid issue key format.');
  }
  return cleaned;
}

export class AtlassianClient {
  private getAuthHeader(): string {
    if (atlassianConfig.authMode === 'BEARER' && atlassianConfig.bearerToken) {
      return `Bearer ${atlassianConfig.bearerToken}`;
    }
    if (atlassianConfig.email && atlassianConfig.apiToken) {
      const token = Buffer.from(`${atlassianConfig.email}:${atlassianConfig.apiToken}`).toString('base64');
      return `Basic ${token}`;
    }
    return '';
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${atlassianConfig.siteUrl}${endpoint}`;
    const authHeader = this.getAuthHeader();

    const headers: Record<string, string> = {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> || {})
    };

    if (authHeader) {
      headers['Authorization'] = authHeader;
    }

    const response = await fetch(url, {
      ...options,
      headers,
      signal: options.signal ?? AbortSignal.timeout(15_000)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Atlassian API Error (${response.status} ${response.statusText}):`, errorText.slice(0, 500));
      throw new Error(`Atlassian API request failed (${response.status}).`);
    }

    if (response.status === 204) {
      return undefined as T;
    }
    const text = await response.text();
    if (!text.trim()) {
      return undefined as T;
    }
    try {
      return JSON.parse(text) as T;
    } catch {
      throw new Error(`Atlassian API returned invalid JSON (${response.status}).`);
    }
  }

  public async testConnection(): Promise<ConnectionStatus> {
    const startTime = Date.now();

    if (!atlassianConfig.isLiveConfigured) {
      return {
        mode: 'SANDBOX_DEMO_BENCHMARK',
        authType: 'SANDBOX_BENCHMARK',
        connected: true,
        siteUrl: 'https://atlas-platform.atlassian.net (Simulated Sandbox)',
        user: {
          displayName: 'Elena Rostova (Lead Architect)',
          emailAddress: 'elena.rostova@atlas-platform.internal',
          accountId: 'usr-dev-a',
          active: true,
          timeZone: 'UTC'
        },
        accessibleProjects: [
          { key: 'ATLAS', name: 'Atlas Platform Core' },
          { key: 'AUTH', name: 'Identity & Authentication Gateway' },
          { key: 'PAY', name: 'Global Payment Services' }
        ],
        latencyMs: 14,
        message: 'Running in simulated benchmark mode. To connect your live Atlassian Cloud account, set ATLASSIAN_SITE_URL, ATLASSIAN_EMAIL, and ATLASSIAN_API_TOKEN.'
      };
    }

    try {
      const user = await this.request<AtlassianUser>('/rest/api/3/myself');
      let projects: { key: string; name: string }[] = [];

      try {
        const rawProjects = await this.request<any[]>('/rest/api/3/project');
        if (Array.isArray(rawProjects)) {
          projects = rawProjects.filter(Boolean).map(p => ({ key: String(p.key || ''), name: String(p.name || '') }));
        }
      } catch {
        // Non-fatal if project list fails
      }

      const latencyMs = Date.now() - startTime;

      return {
        mode: 'LIVE_ATLASSIAN_CLOUD',
        authType: atlassianConfig.authMode === 'BEARER' ? 'BEARER_TOKEN' : 'BASIC_AUTH',
        connected: true,
        siteUrl: atlassianConfig.siteUrl,
        user,
        accessibleProjects: projects,
        latencyMs,
        message: `Successfully authenticated as ${user.displayName} (${user.emailAddress}) against ${atlassianConfig.siteUrl}.`
      };
    } catch (err: any) {
      console.error(`Authentication failed against ${atlassianConfig.siteUrl}:`, err?.message || err);
      return {
        mode: 'LIVE_ATLASSIAN_CLOUD',
        authType: atlassianConfig.authMode === 'BEARER' ? 'BEARER_TOKEN' : 'BASIC_AUTH',
        connected: false,
        siteUrl: atlassianConfig.siteUrl,
        latencyMs: Date.now() - startTime,
        message: 'Authentication failed against configured Atlassian Cloud site. Check credentials and server logs.'
      };
    }
  }

  public async getIssuesForRelease(projectKey: string, releaseName: string): Promise<any[]> {
    if (!atlassianConfig.isLiveConfigured) {
      return MOCK_ISSUES;
    }

    const mapIssue = (iss: any) => {
      const fields = iss?.fields ?? {};
      const rawLinks = Array.isArray(fields.issuelinks) ? fields.issuelinks.filter(Boolean) : [];
      return {
        key: String(iss?.key || ''),
        summary: String(fields.summary || ''),
        status: fields.status?.name || 'Open',
        priority: fields.priority?.name || 'Medium',
        issueType: fields.issuetype?.name || 'Task',
        components: Array.isArray(fields.components)
          ? fields.components.filter((c: any) => c?.name).map((c: any) => c.name)
          : [],
        assignee: fields.assignee
          ? {
              displayName: fields.assignee.displayName,
              accountId: fields.assignee.accountId
            }
          : undefined,
        issuelinks: rawLinks,
        issueLinks: rawLinks.map((link: any) => ({
          type: link?.type?.name || 'Relates',
          inwardIssueKey: link?.inwardIssue?.key,
          outwardIssueKey: link?.outwardIssue?.key
        }))
      };
    };

    const safeProject = assertValidProjectKey(projectKey);
    const safeRelease = escapeJqlValue(releaseName.trim());
    const jql = `project = "${safeProject}" AND fixVersion = "${safeRelease}"`;
    const res = await this.request<any>(
      `/rest/api/3/search/jql?jql=${encodeURIComponent(jql)}&maxResults=50&fields=summary,status,priority,issuetype,issuelinks,components,assignee,fixVersions`
    );
    if (!res || typeof res !== 'object') {
      throw new Error('Invalid Jira search response.');
    }
    if (Array.isArray(res.issues) && res.issues.length > 0) {
      return res.issues.filter(Boolean).map(mapIssue);
    }

    // If no release-tagged issues, query latest open issues
    const fallbackJql = `project = "${safeProject}" ORDER BY updated DESC`;
    const fallbackRes = await this.request<any>(
      `/rest/api/3/search/jql?jql=${encodeURIComponent(fallbackJql)}&maxResults=20&fields=summary,status,priority,issuetype,issuelinks,components,assignee,fixVersions`
    );
    if (!fallbackRes || typeof fallbackRes !== 'object') {
      throw new Error('Invalid Jira fallback search response.');
    }
    return Array.isArray(fallbackRes.issues) ? fallbackRes.issues.filter(Boolean).map(mapIssue) : [];
  }

  public async searchIssuesJQL(jql: string, maxResults = 25): Promise<any[]> {
    const safeMax = Math.max(1, Math.min(100, Math.floor(maxResults || 25)));
    if (!atlassianConfig.isLiveConfigured) {
      // In sandbox mode, filter MOCK_ISSUES based on basic keywords in JQL, falling back to full mock set
      const q = jql.toLowerCase();
      const filtered = MOCK_ISSUES.filter(iss =>
        q.includes(iss.key.toLowerCase()) ||
        q.includes(iss.summary.toLowerCase()) ||
        (iss.components && iss.components.some((c: any) => {
          const compName = typeof c === 'string' ? c : c?.name || '';
          return q.includes(compName.toLowerCase());
        }))
      );
      return (filtered.length > 0 ? filtered : MOCK_ISSUES).slice(0, safeMax);
    }

    try {
      const res = await this.request<any>(
        `/rest/api/3/search/jql?jql=${encodeURIComponent(jql)}&maxResults=${safeMax}&fields=summary,status,priority,issuetype,issuelinks,components,assignee,fixVersions,created,updated`
      );

      return (res.issues || []).map((iss: any) => ({
        key: iss.key,
        summary: iss.fields.summary,
        status: iss.fields.status?.name || 'Open',
        priority: iss.fields.priority?.name || 'Medium',
        issueType: iss.fields.issuetype?.name || 'Task',
        components: (iss.fields.components || []).map((c: any) => c.name),
        assignee: iss.fields.assignee?.displayName || 'Unassigned',
        created: iss.fields.created,
        updated: iss.fields.updated,
        issueLinksCount: (iss.fields.issuelinks || []).length,
        url: `${atlassianConfig.siteUrl}/browse/${iss.key}`
      }));
    } catch (err: any) {
      throw new Error(`JQL Search Error: ${err.message}`, { cause: err });
    }
  }

  public async getIssue(issueKey: string): Promise<any> {
    if (!atlassianConfig.isLiveConfigured) {
      const found = MOCK_ISSUES.find(i => i.key === issueKey);
      if (found) return found;
      return {
        key: issueKey,
        summary: `Simulated issue: ${issueKey}`,
        status: 'In Progress',
        priority: 'High',
        issueType: 'Bug',
        components: ['auth-service'],
        assignee: { displayName: 'Elena Rostova' },
        issueLinks: []
      };
    }

    try {
      const safeKey = assertValidIssueKey(issueKey);
      const iss = await this.request<any>(`/rest/api/3/issue/${encodeURIComponent(safeKey)}?expand=changelog,renderedFields`);
      return {
        key: iss.key,
        summary: iss.fields.summary,
        description: iss.fields.description?.content?.[0]?.content?.[0]?.text || '',
        status: iss.fields.status.name,
        priority: iss.fields.priority?.name || 'Medium',
        issueType: iss.fields.issuetype.name,
        components: (iss.fields.components || []).map((c: any) => c.name),
        assignee: iss.fields.assignee ? {
          displayName: iss.fields.assignee.displayName,
          accountId: iss.fields.assignee.accountId
        } : undefined,
        issueLinks: (iss.fields.issuelinks || []).map((link: any) => ({
          type: link.type.name,
          inwardIssueKey: link.inwardIssue?.key,
          outwardIssueKey: link.outwardIssue?.key
        })),
        url: `${atlassianConfig.siteUrl}/browse/${iss.key}`
      };
    } catch (err: any) {
      throw new Error(`Failed to fetch Jira issue ${issueKey}: ${err.message}`, { cause: err });
    }
  }

  public async getComponents(projectKey: string): Promise<any[]> {
    if (!atlassianConfig.isLiveConfigured) {
      return MOCK_COMPONENTS;
    }

    const safeProject = assertValidProjectKey(projectKey);
    const components = await this.request<any[]>(`/rest/api/3/project/${encodeURIComponent(safeProject)}/components`);
    if (!Array.isArray(components)) return [];
    return components.filter(Boolean).map(c => ({
      id: c.id,
      name: c.name,
      description: c.description,
      lead: c.lead ? {
        displayName: c.lead.displayName,
        accountId: c.lead.accountId
      } : undefined,
      project: safeProject
    }));
  }

  public async getArchitectureDecisions(): Promise<any[]> {
    if (!atlassianConfig.isLiveConfigured) {
      return MOCK_ADRS;
    }

    const cql = 'label in ("adr", "architecture", "rfc")';
    const res = await this.request<any>(`/wiki/rest/api/content/search?cql=${encodeURIComponent(cql)}&limit=15`);
    if (!res || !Array.isArray(res.results)) {
      return [];
    }
    return res.results.filter(Boolean).map((page: any, idx: number) => ({
      id: page.id,
      key: `ADR-${String(idx + 1).padStart(3, '0')}`,
      title: String(page.title || 'Architecture Decision'),
      status: 'ACCEPTED',
      url: page?._links?.webui ? `${atlassianConfig.siteUrl}/wiki${page._links.webui}` : atlassianConfig.siteUrl,
      source: 'CONFLUENCE_REST',
      governedComponents: ['auth-service', 'payment-gateway'],
      summary: `Confluence Architecture Decision: ${String(page.title || '')}`,
      requirements: ['Compliant with active RFC standards and security review policies.'],
      lastUpdated: page.version?.when || new Date().toISOString()
    }));
  }

  public async createJiraIssue(params: {
    projectKey: string;
    summary: string;
    description: string;
    issueType?: string;
    priority?: string;
  }): Promise<{ success: boolean; issueKey: string; issueUrl?: string }> {
    if (!atlassianConfig.isLiveConfigured) {
      const mockKey = `${params.projectKey}-${Math.floor(1000 + Math.random() * 9000)}`;
      return {
        success: true,
        issueKey: mockKey,
        issueUrl: `https://atlas-platform.atlassian.net/browse/${mockKey}`
      };
    }

    const safeProject = assertValidProjectKey(params.projectKey);
    const payload = {
      fields: {
        project: { key: safeProject },
        summary: params.summary,
        description: {
          type: 'doc',
          version: 1,
          content: [
            {
              type: 'paragraph',
              content: [{ type: 'text', text: params.description }]
            }
          ]
        },
        issuetype: { name: params.issueType || 'Task' }
      }
    };

    const res = await this.request<any>('/rest/api/3/issue', {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    return {
      success: true,
      issueKey: res.key,
      issueUrl: `${atlassianConfig.siteUrl}/browse/${res.key}`
    };
  }

  public async addComment(issueKey: string, commentText: string): Promise<{ success: boolean }> {
    if (!atlassianConfig.isLiveConfigured) {
      return { success: true };
    }

    const payload = {
      body: {
        type: 'doc',
        version: 1,
        content: [
          {
            type: 'paragraph',
            content: [{ type: 'text', text: commentText }]
          }
        ]
      }
    };

    const safeKey = assertValidIssueKey(issueKey);
    await this.request(`/rest/api/3/issue/${encodeURIComponent(safeKey)}/comment`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    return { success: true };
  }

  public async linkIssues(inwardKey: string, outwardKey: string, linkType = 'Blocks'): Promise<{ success: boolean }> {
    if (!atlassianConfig.isLiveConfigured) {
      return { success: true };
    }

    const safeInward = assertValidIssueKey(inwardKey);
    const safeOutward = assertValidIssueKey(outwardKey);
    const payload = {
      type: { name: linkType },
      inwardIssue: { key: safeInward },
      outwardIssue: { key: safeOutward }
    };

    await this.request('/rest/api/3/issueLink', {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    return { success: true };
  }
}

export const atlassianClient = new AtlassianClient();
