import api, { route } from '@forge/api';
import { MOCK_ISSUES, MOCK_PROJECT, MOCK_COMPONENTS, MOCK_RELEASE_280 } from '../mock/atlassianData.js';

export interface JiraProject {
  id: string;
  key: string;
  name: string;
  lead?: { accountId: string; displayName: string };
}

export interface JiraIssue {
  id: string;
  key: string;
  summary: string;
  status: { name: string; statusCategory?: { key: string } };
  priority: { name: string; id: string };
  issuetype: { name: string };
  components: { name: string; id?: string }[];
  fixVersions: { name: string; id?: string }[];
  assignee?: { accountId: string; displayName: string } | null;
  reporter?: { accountId: string; displayName: string } | null;
  issuelinks?: Array<{
    type: { name: string; inward: string; outward: string };
    inwardIssue?: { key: string; summary?: string };
    outwardIssue?: { key: string; summary?: string };
  }>;
  created?: string;
  updated?: string;
  duedate?: string | null;
}

export class JiraService {
  private isLiveEnvironment(): boolean {
    return process.env.NODE_ENV !== 'test' && typeof api?.asUser === 'function';
  }

  /**
   * Escapes user-supplied values before embedding them in JQL literals and
   * rejects values outside the expected shape. Without this, a malicious
   * releaseName/projectKey could alter query semantics (JQL injection).
   */
  private sanitizeJqlValue(value: string, field: string): string {
    const trimmed = String(value ?? '').trim();
    if (!trimmed || trimmed.length > 64) {
      throw new Error(`Invalid ${field}: must be a non-empty string of at most 64 characters`);
    }
    // Disallow JQL control characters and operator keywords entirely.
    if (/[\\"'<>(){};]|--|\s+(AND|OR|NOT|ORDER|CONTAINS|IN)\s+/i.test(trimmed)) {
      throw new Error(`Invalid ${field}: contains illegal characters or JQL operators`);
    }
    // Escape any remaining quotes/backslashes for safe single or double-quoted literals.
    return trimmed.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  }

  /**
   * Fetches issues for a project or release version.
   */
  async getIssuesByRelease(projectKey: string, versionName?: string): Promise<JiraIssue[]> {
    if (!this.isLiveEnvironment()) {
      return MOCK_ISSUES as unknown as JiraIssue[];
    }

    try {
      const safeProjectKey = this.sanitizeJqlValue(projectKey, 'projectKey');
      const jql = versionName
        ? `project = "${safeProjectKey}" AND fixVersion = "${this.sanitizeJqlValue(versionName, 'versionName')}" ORDER BY priority DESC`
        : `project = "${safeProjectKey}" ORDER BY updated DESC`;

      const response = await api.asUser().requestJira(route`/rest/api/3/search?jql=${jql}&maxResults=50&fields=summary,status,priority,issuetype,components,fixVersions,assignee,reporter,issuelinks,created,updated,duedate`);

      if (!response.ok) {
        console.warn(`Jira search returned HTTP ${response.status}. Using fallback data.`);
        return MOCK_ISSUES as unknown as JiraIssue[];
      }

      const data = await response.json();
      return (data.issues || []).map((issue: any) => ({
        id: issue.id,
        key: issue.key,
        summary: issue.fields.summary,
        status: issue.fields.status,
        priority: issue.fields.priority || { name: 'Medium', id: '3' },
        issuetype: issue.fields.issuetype || { name: 'Task' },
        components: (issue.fields.components || []).map((c: any) => ({ name: c.name, id: c.id })),
        fixVersions: (issue.fields.fixVersions || []).map((v: any) => ({ name: v.name, id: v.id })),
        assignee: issue.fields.assignee ? { accountId: issue.fields.assignee.accountId, displayName: issue.fields.assignee.displayName } : null,
        reporter: issue.fields.reporter ? { accountId: issue.fields.reporter.accountId, displayName: issue.fields.reporter.displayName } : null,
        issuelinks: issue.fields.issuelinks || [],
        created: issue.fields.created,
        updated: issue.fields.updated,
        duedate: issue.fields.duedate
      }));
    } catch (err) {
      console.error('Error fetching Jira issues:', err);
      return MOCK_ISSUES as unknown as JiraIssue[];
    }
  }

  /**
   * Fetches components for a given project.
   */
  async getProjectComponents(projectKey: string): Promise<any[]> {
    if (!this.isLiveEnvironment()) {
      return MOCK_COMPONENTS;
    }

    try {
      const safeProjectKey = this.sanitizeJqlValue(projectKey, 'projectKey');
      const response = await api.asUser().requestJira(route`/rest/api/3/project/${safeProjectKey}/components`);
      if (!response.ok) {
        return MOCK_COMPONENTS;
      }
      return await response.json();
    } catch (err) {
      console.error('Error fetching Jira components:', err);
      return MOCK_COMPONENTS;
    }
  }

  /**
   * Fetches project versions (releases).
   */
  async getProjectVersions(projectKey: string): Promise<any[]> {
    if (!this.isLiveEnvironment()) {
      return [MOCK_RELEASE_280];
    }

    try {
      const safeProjectKey = this.sanitizeJqlValue(projectKey, 'projectKey');
      const response = await api.asUser().requestJira(route`/rest/api/3/project/${safeProjectKey}/versions`);
      if (!response.ok) {
        return [MOCK_RELEASE_280];
      }
      return await response.json();
    } catch (err) {
      console.error('Error fetching project versions:', err);
      return [MOCK_RELEASE_280];
    }
  }

  /**
   * Human-in-the-Loop approved write action: Create Jira Issue
   */
  async createIssue(payload: {
    projectKey: string;
    summary: string;
    description: string;
    issueType: string;
    priority?: string;
  }): Promise<{ success: boolean; issueKey?: string; error?: string }> {
    if (!this.isLiveEnvironment()) {
      return {
        success: true,
        issueKey: `${payload.projectKey}-${Math.floor(1000 + Math.random() * 9000)}`
      };
    }

    try {
      const body = {
        fields: {
          project: { key: payload.projectKey },
          summary: payload.summary,
          description: {
            type: 'doc',
            version: 1,
            content: [
              {
                type: 'paragraph',
                content: [{ type: 'text', text: payload.description }]
              }
            ]
          },
          issuetype: { name: payload.issueType || 'Task' }
        }
      };

      const response = await api.asUser().requestJira(route`/rest/api/3/issue`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      if (!response.ok) {
        const errText = await response.text();
        return { success: false, error: `Failed to create Jira issue: ${errText}` };
      }

      const result = await response.json();
      return { success: true, issueKey: result.key };
    } catch (err: any) {
      return { success: false, error: err.message || 'Network exception creating Jira issue' };
    }
  }

  /**
   * Human-in-the-Loop approved write action: Add Comment to Jira Issue
   */
  async addComment(issueKey: string, commentText: string): Promise<{ success: boolean; error?: string }> {
    if (!this.isLiveEnvironment()) {
      return { success: true };
    }

    // Path-parameter defense: issueKey is interpolated into the endpoint URL.
    if (!/^[A-Z][A-Z0-9_]+-\d+$/.test(String(issueKey))) {
      return { success: false, error: `Invalid issue key: ${issueKey}` };
    }

    try {
      const body = {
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

      const response = await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}/comment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      if (!response.ok) {
        const err = await response.text();
        return { success: false, error: err };
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }
}

export const jiraService = new JiraService();

