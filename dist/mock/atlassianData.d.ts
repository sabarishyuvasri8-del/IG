import { RiskItem, GraphNode, GraphEdge, ArchitectureDecision, ReleaseReport, IntegrationHealth } from '../types/index.js';
export declare const MOCK_PROJECT: {
    id: string;
    key: string;
    name: string;
    lead: {
        accountId: string;
        displayName: string;
        emailAddress: string;
    };
};
export declare const MOCK_RELEASE_280: {
    id: string;
    name: string;
    projectName: string;
    releaseDate: string;
    released: boolean;
    archived: boolean;
    overdue: boolean;
};
export declare const MOCK_COMPONENTS: ({
    id: string;
    name: string;
    description: string;
    lead: {
        accountId: string;
        displayName: string;
    };
} | {
    id: string;
    name: string;
    description: string;
    lead: null;
})[];
export declare const MOCK_ISSUES: ({
    id: string;
    key: string;
    summary: string;
    status: {
        name: string;
        statusCategory: {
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
    }[];
    fixVersions: {
        name: string;
        id: string;
    }[];
    assignee: {
        accountId: string;
        displayName: string;
    };
    issuelinks: ({
        type: {
            name: string;
            inward: string;
            outward: string;
        };
        inwardIssue: {
            key: string;
        };
        outwardIssue?: undefined;
    } | {
        type: {
            name: string;
            inward: string;
            outward: string;
        };
        outwardIssue: {
            key: string;
            summary: string;
        };
        inwardIssue?: undefined;
    })[];
    updated: string;
} | {
    id: string;
    key: string;
    summary: string;
    status: {
        name: string;
        statusCategory: {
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
    }[];
    fixVersions: {
        name: string;
        id: string;
    }[];
    assignee: null;
    issuelinks: {
        type: {
            name: string;
            inward: string;
            outward: string;
        };
        inwardIssue: {
            key: string;
        };
    }[];
    updated: string;
})[];
export declare const MOCK_ADRS: ArchitectureDecision[];
export declare const MOCK_GRAPH_NODES: GraphNode[];
export declare const MOCK_GRAPH_EDGES: GraphEdge[];
export declare const MOCK_RISKS: RiskItem[];
export declare const MOCK_RELEASE_REPORT_280: ReleaseReport;
export declare const MOCK_INTEGRATION_HEALTH: IntegrationHealth;
