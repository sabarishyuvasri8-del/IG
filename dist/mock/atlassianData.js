"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MOCK_INTEGRATION_HEALTH = exports.MOCK_RELEASE_REPORT_280 = exports.MOCK_RISKS = exports.MOCK_GRAPH_EDGES = exports.MOCK_GRAPH_NODES = exports.MOCK_ADRS = exports.MOCK_ISSUES = exports.MOCK_COMPONENTS = exports.MOCK_RELEASE_280 = exports.MOCK_PROJECT = void 0;
exports.MOCK_PROJECT = {
    id: '10001',
    key: 'ATLAS',
    name: 'Atlas Platform Core',
    lead: {
        accountId: 'usr-dev-a',
        displayName: 'Elena Rostova',
        emailAddress: 'elena@example.com'
    }
};
exports.MOCK_RELEASE_280 = {
    id: 'rel-280',
    name: '2.8.0',
    projectName: 'Atlas Platform Core',
    releaseDate: '2026-11-05',
    released: false,
    archived: false,
    overdue: true
};
exports.MOCK_COMPONENTS = [
    {
        id: 'comp-auth',
        name: 'auth-service',
        description: 'Authentication and identity token provider',
        lead: { accountId: 'usr-dev-a', displayName: 'Elena Rostova' }
    },
    {
        id: 'comp-pay',
        name: 'payment-gateway',
        description: 'Stripe and PayPal multi-tenant payment processor',
        lead: null // UNOWNED COMPONENT - Trigger Ownership Risk
    },
    {
        id: 'comp-notif',
        name: 'notification-worker',
        description: 'Event dispatcher for email/SMS webhook notifications',
        lead: { accountId: 'usr-dev-b', displayName: 'Marcus Vance' }
    }
];
exports.MOCK_ISSUES = [
    {
        id: '10104',
        key: 'AUTH-104',
        summary: 'Auth token race condition causing intermittent 401s under high concurrency',
        status: { name: 'In Progress', statusCategory: { key: 'indeterminate' } },
        priority: { name: 'Blocker', id: '1' },
        issuetype: { name: 'Bug' },
        components: [{ name: 'auth-service' }],
        fixVersions: [{ name: '2.8.0', id: 'rel-280' }],
        assignee: { accountId: 'usr-dev-a', displayName: 'Elena Rostova' },
        issuelinks: [
            {
                type: { name: 'Blocks', inward: 'is blocked by', outward: 'blocks' },
                outwardIssue: { key: 'PAY-209', summary: 'Payment Integration v2.8 migration' }
            }
        ],
        updated: '2026-10-31T09:15:00.000Z'
    },
    {
        id: '10209',
        key: 'PAY-209',
        summary: 'Payment Integration v2.8 migration and multi-currency settlement',
        status: { name: 'In Review', statusCategory: { key: 'indeterminate' } },
        priority: { name: 'Critical', id: '2' },
        issuetype: { name: 'Story' },
        components: [{ name: 'payment-gateway' }],
        fixVersions: [{ name: '2.8.0', id: 'rel-280' }],
        assignee: { accountId: 'usr-dev-c', displayName: 'Liam Chen' },
        issuelinks: [
            {
                type: { name: 'Blocks', inward: 'is blocked by', outward: 'blocks' },
                inwardIssue: { key: 'AUTH-104' }
            },
            {
                type: { name: 'Blocks', inward: 'is blocked by', outward: 'blocks' },
                outwardIssue: { key: 'CORE-312', summary: 'Shared tenant database migration' }
            }
        ],
        updated: '2026-10-30T17:40:00.000Z'
    },
    {
        id: '10088',
        key: 'QA-88',
        summary: 'End-to-End Regression Test Suite for Release 2.8.0',
        status: { name: 'In Progress', statusCategory: { key: 'indeterminate' } },
        priority: { name: 'High', id: '3' },
        issuetype: { name: 'Task' },
        components: [{ name: 'auth-service' }, { name: 'payment-gateway' }],
        fixVersions: [{ name: '2.8.0', id: 'rel-280' }],
        assignee: { accountId: 'usr-qa-1', displayName: 'Priya Sharma' },
        issuelinks: [],
        updated: '2026-10-31T11:00:00.000Z'
    },
    {
        id: '10312',
        key: 'CORE-312',
        summary: 'Shared tenant database migration connection pool tuning',
        status: { name: 'Open', statusCategory: { key: 'new' } },
        priority: { name: 'High', id: '3' },
        issuetype: { name: 'Technical Debt' },
        components: [{ name: 'core-database' }],
        fixVersions: [{ name: '2.8.0', id: 'rel-280' }],
        assignee: null,
        issuelinks: [
            {
                type: { name: 'Blocks', inward: 'is blocked by', outward: 'blocks' },
                inwardIssue: { key: 'PAY-209' }
            }
        ],
        updated: '2026-10-29T14:20:00.000Z'
    }
];
exports.MOCK_ADRS = [
    {
        id: 'adr-014',
        key: 'ADR-014',
        title: 'Dual-Approval Policy for Core Authentication Mutations',
        status: 'ACCEPTED',
        url: 'https://sentinel-dev.atlassian.net/wiki/spaces/ARCH/pages/10014/ADR-014',
        source: 'CONFLUENCE_REST',
        governedComponents: ['auth-service'],
        summary: 'All modifications to token signing, expiration, or auth middleware require formal sign-off from InfoSec before production deployment.',
        requirements: [
            'Dual peer review on cryptography PRs',
            'Mandatory InfoSec security lead signoff',
            'Stress testing under >5,000 req/sec'
        ],
        lastUpdated: '2026-08-14T10:00:00.000Z',
        violatingIssues: ['AUTH-104']
    },
    {
        id: 'adr-019',
        key: 'ADR-019',
        title: 'Payment Idempotency Key Retention Standard',
        status: 'ACCEPTED',
        url: 'https://sentinel-dev.atlassian.net/wiki/spaces/ARCH/pages/10019/ADR-019',
        source: 'CONFLUENCE_REST',
        governedComponents: ['payment-gateway'],
        summary: 'All payment initiation endpoints must enforce a minimum 24-hour Redis idempotency window with atomic SETNX locking.',
        requirements: [
            'Redis distributed lock with TTL',
            'Idempotency key header validation',
            'Automated reconciliation cron'
        ],
        lastUpdated: '2026-09-02T15:30:00.000Z'
    }
];
exports.MOCK_GRAPH_NODES = [
    {
        id: 'rel-280',
        label: 'Release 2.8.0',
        type: 'RELEASE',
        status: 'SCHEDULED',
        severity: 'CRITICAL',
        source: 'JIRA_REST',
        url: 'https://sentinel-dev.atlassian.net/projects/ATLAS/versions/rel-280'
    },
    {
        id: 'AUTH-104',
        label: 'AUTH-104: Auth Race Condition',
        type: 'ISSUE',
        status: 'In Progress',
        severity: 'CRITICAL',
        source: 'JIRA_REST',
        url: 'https://sentinel-dev.atlassian.net/browse/AUTH-104'
    },
    {
        id: 'PAY-209',
        label: 'PAY-209: Payment Migration',
        type: 'ISSUE',
        status: 'In Review',
        severity: 'HIGH',
        source: 'JIRA_REST',
        url: 'https://sentinel-dev.atlassian.net/browse/PAY-209'
    },
    {
        id: 'CORE-312',
        label: 'CORE-312: DB Connection Tuning',
        type: 'ISSUE',
        status: 'Open',
        severity: 'HIGH',
        source: 'JIRA_REST',
        url: 'https://sentinel-dev.atlassian.net/browse/CORE-312'
    },
    {
        id: 'QA-88',
        label: 'QA-88: Regression Test Suite',
        type: 'ISSUE',
        status: 'In Progress',
        severity: 'MEDIUM',
        source: 'JIRA_REST',
        url: 'https://sentinel-dev.atlassian.net/browse/QA-88'
    },
    {
        id: 'comp-auth',
        label: 'auth-service',
        type: 'COMPONENT',
        source: 'JIRA_REST'
    },
    {
        id: 'comp-pay',
        label: 'payment-gateway',
        type: 'COMPONENT',
        source: 'JIRA_REST',
        severity: 'HIGH',
        metadata: { unowned: true }
    },
    {
        id: 'usr-dev-a',
        label: 'Elena Rostova (Dev)',
        type: 'USER',
        source: 'JIRA_REST'
    },
    {
        id: 'usr-dev-c',
        label: 'Liam Chen (Dev)',
        type: 'USER',
        source: 'JIRA_REST'
    },
    {
        id: 'ADR-014',
        label: 'ADR-014: Dual-Auth Policy',
        type: 'DECISION',
        source: 'CONFLUENCE_REST',
        url: 'https://sentinel-dev.atlassian.net/wiki/spaces/ARCH/pages/10014/ADR-014'
    },
    {
        id: 'PR-42',
        label: 'PR #42: JWT Validation Logic',
        type: 'PULL_REQUEST',
        status: 'AWAITING_REVIEW',
        severity: 'HIGH',
        source: 'BITBUCKET_REST'
    }
];
exports.MOCK_GRAPH_EDGES = [
    {
        id: 'e1',
        source: 'AUTH-104',
        target: 'PAY-209',
        type: 'BLOCKS',
        label: 'blocks',
        isCritical: true,
        sourceType: 'JIRA_REST'
    },
    {
        id: 'e2',
        source: 'PAY-209',
        target: 'CORE-312',
        type: 'BLOCKS',
        label: 'blocks',
        isCritical: true,
        sourceType: 'JIRA_REST'
    },
    {
        id: 'e3',
        source: 'AUTH-104',
        target: 'comp-auth',
        type: 'DEPENDS_ON',
        label: 'touches',
        sourceType: 'JIRA_REST'
    },
    {
        id: 'e4',
        source: 'PAY-209',
        target: 'comp-pay',
        type: 'DEPENDS_ON',
        label: 'touches',
        sourceType: 'JIRA_REST'
    },
    {
        id: 'e5',
        source: 'usr-dev-a',
        target: 'AUTH-104',
        type: 'WORKS_ON',
        label: 'assignee',
        sourceType: 'JIRA_REST'
    },
    {
        id: 'e6',
        source: 'usr-dev-c',
        target: 'PAY-209',
        type: 'WORKS_ON',
        label: 'assignee',
        sourceType: 'JIRA_REST'
    },
    {
        id: 'e7',
        source: 'ADR-014',
        target: 'comp-auth',
        type: 'GOVERNS',
        label: 'governs',
        isCritical: true,
        sourceType: 'CONFLUENCE_REST'
    },
    {
        id: 'e8',
        source: 'PR-42',
        target: 'AUTH-104',
        type: 'IMPLEMENTS',
        label: 'implements',
        sourceType: 'BITBUCKET_REST'
    },
    {
        id: 'e9',
        source: 'AUTH-104',
        target: 'rel-280',
        type: 'TARGETS_RELEASE',
        label: 'fixVersion',
        isCritical: true,
        sourceType: 'JIRA_REST'
    },
    {
        id: 'e10',
        source: 'PAY-209',
        target: 'rel-280',
        type: 'TARGETS_RELEASE',
        label: 'fixVersion',
        sourceType: 'JIRA_REST'
    },
    {
        id: 'e11',
        source: 'QA-88',
        target: 'rel-280',
        type: 'TARGETS_RELEASE',
        label: 'fixVersion',
        sourceType: 'JIRA_REST'
    }
];
exports.MOCK_RISKS = [
    {
        id: 'risk-auth-blocker',
        title: 'Unresolved Critical Blocker: Auth Token Race Condition',
        category: 'RELEASE',
        severity: 'CRITICAL',
        classification: 'CONFIRMED_BLOCKER',
        description: 'AUTH-104 is marked as Blocker and targeted for Release 2.8.0. It directly blocks payment integration issue PAY-209.',
        evidence: [
            {
                id: 'ev-1',
                source: 'JIRA_REST',
                title: 'Jira Issue AUTH-104',
                url: 'https://sentinel-dev.atlassian.net/browse/AUTH-104',
                entityKey: 'AUTH-104',
                snippet: 'Priority: Blocker, Status: In Progress, FixVersion: 2.8.0. Issue links show it blocks PAY-209.',
                timestamp: '2026-10-31T09:15:00.000Z',
                verified: true
            }
        ],
        relatedIssueKeys: ['AUTH-104', 'PAY-209'],
        relatedDocumentUrls: [],
        affectedComponents: ['auth-service', 'payment-gateway'],
        responsibleParties: ['Elena Rostova'],
        recommendedMitigation: 'Prioritize resolution and dual-peer code review of AUTH-104 before packaging release artifacts.',
        confidence: 1.0,
        lastUpdated: '2026-10-31T09:15:00.000Z'
    },
    {
        id: 'risk-adr-violation',
        title: 'Architecture Decision Conflict: ADR-014 Dual-Auth Sign-off Required',
        category: 'ARCHITECTURE',
        severity: 'CRITICAL',
        classification: 'CONFIRMED_BLOCKER',
        description: 'Modifications in AUTH-104 and PR #42 touch auth-service without mandatory InfoSec dual signoff mandated by ADR-014.',
        evidence: [
            {
                id: 'ev-2',
                source: 'CONFLUENCE_REST',
                title: 'Confluence ADR-014',
                url: 'https://sentinel-dev.atlassian.net/wiki/spaces/ARCH/pages/10014/ADR-014',
                snippet: 'ADR-014 explicitly mandates InfoSec security signoff before deploying authentication changes.',
                timestamp: '2026-08-14T10:00:00.000Z',
                verified: true
            },
            {
                id: 'ev-3',
                source: 'BITBUCKET_REST',
                title: 'Bitbucket PR #42',
                snippet: 'PR #42 (JWT Validation Logic) currently has 0 security team approvals.',
                timestamp: '2026-10-31T08:30:00.000Z',
                verified: true
            }
        ],
        relatedIssueKeys: ['AUTH-104'],
        relatedDocumentUrls: ['https://sentinel-dev.atlassian.net/wiki/spaces/ARCH/pages/10014/ADR-014'],
        affectedComponents: ['auth-service'],
        responsibleParties: ['Security Team Lead', 'Elena Rostova'],
        recommendedMitigation: 'Schedule emergency InfoSec architecture verification for PR #42 prior to merge.',
        confidence: 0.95,
        lastUpdated: '2026-10-31T08:30:00.000Z'
    },
    {
        id: 'risk-unowned-component',
        title: 'Missing Component Ownership: payment-gateway has no assigned Lead',
        category: 'OWNERSHIP',
        severity: 'HIGH',
        classification: 'CONFIRMED_BLOCKER',
        description: 'The payment-gateway component touched by Release 2.8.0 does not have a designated Component Lead in Jira.',
        evidence: [
            {
                id: 'ev-4',
                source: 'JIRA_REST',
                title: 'Jira Component payment-gateway',
                snippet: 'Component metadata: leadAccountId is null.',
                timestamp: '2026-10-30T10:00:00.000Z',
                verified: true
            }
        ],
        relatedIssueKeys: ['PAY-209'],
        relatedDocumentUrls: [],
        affectedComponents: ['payment-gateway'],
        responsibleParties: ['Engineering Manager'],
        recommendedMitigation: 'Formally assign component ownership to Liam Chen or the Billing Squad lead.',
        confidence: 1.0,
        lastUpdated: '2026-10-30T10:00:00.000Z'
    },
    {
        id: 'risk-qa-incomplete',
        title: 'Testing Coverage Incomplete: QA-88 End-to-End Suite In Progress',
        category: 'TESTING',
        severity: 'MEDIUM',
        classification: 'POTENTIAL_RISK',
        description: 'Release 2.8.0 regression test execution is currently 45% complete. High-volume stress testing pending.',
        evidence: [
            {
                id: 'ev-5',
                source: 'JIRA_REST',
                title: 'Jira Task QA-88',
                url: 'https://sentinel-dev.atlassian.net/browse/QA-88',
                snippet: 'Status: In Progress, Assignee: Priya Sharma. Concurrency test run not yet initiated.',
                timestamp: '2026-10-31T11:00:00.000Z',
                verified: true
            }
        ],
        relatedIssueKeys: ['QA-88'],
        relatedDocumentUrls: [],
        affectedComponents: ['auth-service', 'payment-gateway'],
        responsibleParties: ['Priya Sharma'],
        recommendedMitigation: 'Hold deployment until regression pass completes and signs off in QA-88.',
        confidence: 0.9,
        lastUpdated: '2026-10-31T11:00:00.000Z'
    },
    {
        id: 'risk-cross-project',
        title: 'Cross-Project Dependency: PAY-209 blocked by CORE-312',
        category: 'DEPENDENCY',
        severity: 'HIGH',
        classification: 'CONFIRMED_BLOCKER',
        description: 'PAY-209 depends on Core DB pool tuning in CORE-312, which is still in Open status without an assignee.',
        evidence: [
            {
                id: 'ev-6',
                source: 'JIRA_REST',
                title: 'Jira Issue CORE-312',
                url: 'https://sentinel-dev.atlassian.net/browse/CORE-312',
                snippet: 'Issue status: Open, Assignee: Unassigned, Project: CORE.',
                timestamp: '2026-10-29T14:20:00.000Z',
                verified: true
            }
        ],
        relatedIssueKeys: ['PAY-209', 'CORE-312'],
        relatedDocumentUrls: [],
        affectedComponents: ['payment-gateway'],
        responsibleParties: ['Platform Core Squad'],
        recommendedMitigation: 'Escalate CORE-312 with Platform Core team or decouple v2.8 multi-currency migration from connection pooling.',
        confidence: 1.0,
        lastUpdated: '2026-10-29T14:20:00.000Z'
    }
];
exports.MOCK_RELEASE_REPORT_280 = {
    releaseId: 'rel-280',
    releaseName: '2.8.0',
    projectName: 'Atlas Platform Core',
    targetDate: '2026-11-05',
    verdict: 'NOT_READY',
    readinessScore: 42,
    scoreBreakdown: {
        baseScore: 100,
        deductions: [
            {
                category: 'Confirmed Blockers',
                reason: 'AUTH-104 (Critical Blocker) is in In Progress',
                points: -25,
                evidenceKeys: ['AUTH-104']
            },
            {
                category: 'Architecture Violation',
                reason: 'ADR-014 Dual-Auth Signoff missing for PR #42',
                points: -15,
                evidenceKeys: ['ADR-014', 'AUTH-104']
            },
            {
                category: 'Unowned Component',
                reason: 'payment-gateway has no designated component lead',
                points: -10,
                evidenceKeys: ['comp-pay']
            },
            {
                category: 'Cross-Project Blocker',
                reason: 'CORE-312 is Open and unassigned',
                points: -8,
                evidenceKeys: ['CORE-312']
            }
        ],
        finalScore: 42
    },
    summary: 'Release 2.8.0 is evaluated as NOT READY with an elevated risk profile (Readiness: 42/100). Deploying now introduces high probability of intermittent authentication failures cascading to payment checkout outages.',
    confirmedBlockers: [exports.MOCK_RISKS[0], exports.MOCK_RISKS[1], exports.MOCK_RISKS[2], exports.MOCK_RISKS[4]],
    potentialRisks: [exports.MOCK_RISKS[3]],
    criticalDependencies: [
        exports.MOCK_GRAPH_EDGES[0],
        exports.MOCK_GRAPH_EDGES[1]
    ],
    relevantDecisions: [exports.MOCK_ADRS[0], exports.MOCK_ADRS[1]],
    suggestedActions: [
        {
            id: 'act-1',
            title: 'Schedule InfoSec Sign-Off for PR #42',
            actionType: 'REQUEST_REVIEW',
            targetEntityKey: 'AUTH-104',
            targetEntityType: 'ISSUE',
            description: 'Request formal security review on PR #42 to satisfy Confluence ADR-014.',
            reason: 'Mandatory policy compliance for authentication mutations.',
            supportingEvidence: 'Confluence ADR-014: Dual-Approval Policy.',
            payload: {
                issueKey: 'AUTH-104',
                reviewerRole: 'InfoSec Lead',
                message: 'Security sign-off required per ADR-014 prior to merging.'
            },
            status: 'PROPOSED'
        },
        {
            id: 'act-2',
            title: 'Assign Component Lead to payment-gateway',
            actionType: 'ASSIGN_ISSUE',
            targetEntityKey: 'comp-pay',
            targetEntityType: 'COMPONENT',
            description: 'Assign Liam Chen as responsible component lead for payment-gateway.',
            reason: 'Resolves unowned component risk flagged in Release 2.8.0 audit.',
            supportingEvidence: 'payment-gateway lead is currently null in Jira.',
            payload: {
                componentId: 'comp-pay',
                leadAccountId: 'usr-dev-c'
            },
            status: 'PROPOSED'
        },
        {
            id: 'act-3',
            title: 'Create Follow-Up Mitigation Task for CORE-312',
            actionType: 'CREATE_JIRA_ISSUE',
            targetEntityKey: 'CORE-312',
            targetEntityType: 'ISSUE',
            description: 'Create high-priority mitigation ticket in ATLAS project to track unblocking CORE-312.',
            reason: 'Upstream platform dependency is holding up multi-currency settlement in PAY-209.',
            supportingEvidence: 'Issue link: PAY-209 is blocked by CORE-312.',
            payload: {
                projectKey: 'ATLAS',
                issueType: 'Task',
                summary: 'Mitigate upstream dependency CORE-312 for Release 2.8.0',
                priority: 'High',
                description: 'Automated mitigation task created by SENTINEL Risk Intelligence.'
            },
            status: 'PROPOSED'
        }
    ],
    limitations: [
        'Bitbucket workspace telemetry is currently operating in Development Information fallback mode.',
        'Teamwork Graph GraphQL API is in preview mode; topology is synthesized with verified Jira links.'
    ],
    generatedAt: '2026-10-31T11:45:00.000Z',
    timeline: [
        {
            timestamp: '2026-10-31T11:44:50.000Z',
            stage: 'Jira Ingestion',
            finding: 'Ingested 4 linked issues, 2 fixVersions, 3 components.',
            status: 'PASS'
        },
        {
            timestamp: '2026-10-31T11:44:52.000Z',
            stage: 'Dependency Traversal',
            finding: 'Identified critical blocking chain: AUTH-104 -> PAY-209 -> CORE-312.',
            status: 'FAIL'
        },
        {
            timestamp: '2026-10-31T11:44:55.000Z',
            stage: 'Confluence Architecture Match',
            finding: 'Detected policy conflict with ADR-014 (InfoSec dual-signoff missing on auth changes).',
            status: 'FAIL'
        },
        {
            timestamp: '2026-10-31T11:44:58.000Z',
            stage: 'Ownership Verification',
            finding: 'Component payment-gateway has no assigned lead.',
            status: 'WARN'
        },
        {
            timestamp: '2026-10-31T11:45:00.000Z',
            stage: 'Readiness Scoring',
            finding: 'Computed composite score 42/100 -> NOT READY FOR DEPLOYMENT.',
            status: 'FAIL'
        }
    ]
};
exports.MOCK_INTEGRATION_HEALTH = {
    jira: {
        connected: true,
        siteUrl: 'https://sentinel-dev.atlassian.net',
        status: 'OPERATIONAL',
        scopesGranted: [
            'read:jira-work',
            'read:jira-user',
            'read:project:jira',
            'read:issue-details:jira',
            'write:jira-work'
        ]
    },
    confluence: {
        connected: true,
        status: 'OPERATIONAL',
        spacesCount: 4
    },
    bitbucket: {
        connected: true,
        status: 'OPERATIONAL',
        mode: 'DIRECT'
    },
    teamworkGraph: {
        available: true,
        status: 'OPERATIONAL_SYNTHESIZED_FALLBACK',
        mode: 'SYNTHESIZED_FALLBACK'
    },
    rovoAgent: {
        registered: true,
        agentKey: 'sentinel-risk-agent',
        actionsCount: 3
    },
    aiProvider: {
        providerName: 'Atlassian Rovo + Deterministic Reasoning Engine',
        mode: 'ROVO_NATIVE',
        status: 'ACTIVE'
    },
    environment: 'LOCAL_SANDBOX'
};
