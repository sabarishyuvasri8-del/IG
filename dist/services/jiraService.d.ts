export interface JiraProject {
    id: string;
    key: string;
    name: string;
    lead?: {
        accountId: string;
        displayName: string;
    };
}
export interface JiraIssue {
    id: string;
    key: string;
    summary: string;
    status: {
        name: string;
        statusCategory?: {
            key: string;
        };
    };
    priority: {
        name: string;
        id: string;
    };
    issuetype: {
        name: string;
    };
    components: {
        name: string;
        id?: string;
    }[];
    fixVersions: {
        name: string;
        id?: string;
    }[];
    assignee?: {
        accountId: string;
        displayName: string;
    } | null;
    reporter?: {
        accountId: string;
        displayName: string;
    } | null;
    issuelinks?: Array<{
        type: {
            name: string;
            inward: string;
            outward: string;
        };
        inwardIssue?: {
            key: string;
            summary?: string;
        };
        outwardIssue?: {
            key: string;
            summary?: string;
        };
    }>;
    created?: string;
    updated?: string;
    duedate?: string | null;
}
export declare class JiraService {
    private isLiveEnvironment;
    /**
     * Fetches issues for a project or release version.
     */
    getIssuesByRelease(projectKey: string, versionName?: string): Promise<JiraIssue[]>;
    /**
     * Fetches components for a given project.
     */
    getProjectComponents(projectKey: string): Promise<any[]>;
    /**
     * Fetches project versions (releases).
     */
    getProjectVersions(projectKey: string): Promise<any[]>;
    /**
     * Human-in-the-Loop approved write action: Create Jira Issue
     */
    createIssue(payload: {
        projectKey: string;
        summary: string;
        description: string;
        issueType: string;
        priority?: string;
    }): Promise<{
        success: boolean;
        issueKey?: string;
        error?: string;
    }>;
    /**
     * Human-in-the-Loop approved write action: Add Comment to Jira Issue
     */
    addComment(issueKey: string, commentText: string): Promise<{
        success: boolean;
        error?: string;
    }>;
}
export declare const jiraService: JiraService;
