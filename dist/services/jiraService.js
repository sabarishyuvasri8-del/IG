"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.jiraService = exports.JiraService = void 0;
const api_1 = __importStar(require("@forge/api"));
const atlassianData_js_1 = require("../mock/atlassianData.js");
class JiraService {
    isLiveEnvironment() {
        return process.env.NODE_ENV !== 'test' && typeof api_1.default?.asUser === 'function';
    }
    /**
     * Fetches issues for a project or release version.
     */
    async getIssuesByRelease(projectKey, versionName) {
        if (!this.isLiveEnvironment()) {
            return atlassianData_js_1.MOCK_ISSUES;
        }
        try {
            const jql = versionName
                ? `project = "${projectKey}" AND fixVersion = "${versionName}" ORDER BY priority DESC`
                : `project = "${projectKey}" ORDER BY updated DESC`;
            const response = await api_1.default.asUser().requestJira((0, api_1.route) `/rest/api/3/search?jql=${jql}&maxResults=50&fields=summary,status,priority,issuetype,components,fixVersions,assignee,reporter,issuelinks,created,updated,duedate`);
            if (!response.ok) {
                console.warn(`Jira search returned HTTP ${response.status}. Using fallback data.`);
                return atlassianData_js_1.MOCK_ISSUES;
            }
            const data = await response.json();
            return (data.issues || []).map((issue) => ({
                id: issue.id,
                key: issue.key,
                summary: issue.fields.summary,
                status: issue.fields.status,
                priority: issue.fields.priority || { name: 'Medium', id: '3' },
                issuetype: issue.fields.issuetype || { name: 'Task' },
                components: (issue.fields.components || []).map((c) => ({ name: c.name, id: c.id })),
                fixVersions: (issue.fields.fixVersions || []).map((v) => ({ name: v.name, id: v.id })),
                assignee: issue.fields.assignee ? { accountId: issue.fields.assignee.accountId, displayName: issue.fields.assignee.displayName } : null,
                reporter: issue.fields.reporter ? { accountId: issue.fields.reporter.accountId, displayName: issue.fields.reporter.displayName } : null,
                issuelinks: issue.fields.issuelinks || [],
                created: issue.fields.created,
                updated: issue.fields.updated,
                duedate: issue.fields.duedate
            }));
        }
        catch (err) {
            console.error('Error fetching Jira issues:', err);
            return atlassianData_js_1.MOCK_ISSUES;
        }
    }
    /**
     * Fetches components for a given project.
     */
    async getProjectComponents(projectKey) {
        if (!this.isLiveEnvironment()) {
            return atlassianData_js_1.MOCK_COMPONENTS;
        }
        try {
            const response = await api_1.default.asUser().requestJira((0, api_1.route) `/rest/api/3/project/${projectKey}/components`);
            if (!response.ok) {
                return atlassianData_js_1.MOCK_COMPONENTS;
            }
            return await response.json();
        }
        catch (err) {
            console.error('Error fetching Jira components:', err);
            return atlassianData_js_1.MOCK_COMPONENTS;
        }
    }
    /**
     * Fetches project versions (releases).
     */
    async getProjectVersions(projectKey) {
        if (!this.isLiveEnvironment()) {
            return [atlassianData_js_1.MOCK_RELEASE_280];
        }
        try {
            const response = await api_1.default.asUser().requestJira((0, api_1.route) `/rest/api/3/project/${projectKey}/versions`);
            if (!response.ok) {
                return [atlassianData_js_1.MOCK_RELEASE_280];
            }
            return await response.json();
        }
        catch (err) {
            console.error('Error fetching project versions:', err);
            return [atlassianData_js_1.MOCK_RELEASE_280];
        }
    }
    /**
     * Human-in-the-Loop approved write action: Create Jira Issue
     */
    async createIssue(payload) {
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
            const response = await api_1.default.asUser().requestJira((0, api_1.route) `/rest/api/3/issue`, {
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
        }
        catch (err) {
            return { success: false, error: err.message || 'Network exception creating Jira issue' };
        }
    }
    /**
     * Human-in-the-Loop approved write action: Add Comment to Jira Issue
     */
    async addComment(issueKey, commentText) {
        if (!this.isLiveEnvironment()) {
            return { success: true };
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
            const response = await api_1.default.asUser().requestJira((0, api_1.route) `/rest/api/3/issue/${issueKey}/comment`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            if (!response.ok) {
                const err = await response.text();
                return { success: false, error: err };
            }
            return { success: true };
        }
        catch (err) {
            return { success: false, error: err.message };
        }
    }
}
exports.JiraService = JiraService;
exports.jiraService = new JiraService();
