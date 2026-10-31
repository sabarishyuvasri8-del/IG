export type DataSource =
  | 'JIRA_REST'
  | 'CONFLUENCE_REST'
  | 'BITBUCKET_REST'
  | 'TEAMWORK_GRAPH_API'
  | 'SYNTHESIZED_LOCAL_RELATIONSHIP'
  | 'LOCAL_SANDBOX_MOCK';

export type RiskSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export type RiskCategory =
  | 'RELEASE'
  | 'DEPENDENCY'
  | 'ARCHITECTURE'
  | 'OWNERSHIP'
  | 'TESTING'
  | 'SECURITY_WORKFLOW'
  | 'OPERATIONAL';

export type RiskClassification =
  | 'CONFIRMED_BLOCKER'
  | 'POTENTIAL_RISK'
  | 'AI_HYPOTHESIS';

export type ReleaseVerdict =
  | 'READY_FOR_REVIEW'
  | 'READY_WITH_IDENTIFIED_RISKS'
  | 'NOT_READY'
  | 'INSUFFICIENT_INFORMATION';

export type NodeType =
  | 'PROJECT'
  | 'ISSUE'
  | 'USER'
  | 'TEAM'
  | 'COMPONENT'
  | 'REPOSITORY'
  | 'PULL_REQUEST'
  | 'DOCUMENT'
  | 'DECISION'
  | 'RELEASE';

export type EdgeType =
  | 'WORKS_ON'
  | 'BLOCKS'
  | 'IS_BLOCKED_BY'
  | 'IMPLEMENTS'
  | 'DESCRIBES'
  | 'GOVERNS'
  | 'DEPENDS_ON'
  | 'BELONGS_TO'
  | 'TARGETS_RELEASE';

export interface EvidenceItem {
  id: string;
  source: DataSource;
  title: string;
  url?: string;
  entityKey?: string;
  snippet: string;
  timestamp: string;
  verified: boolean;
}

export interface RiskItem {
  id: string;
  title: string;
  category: RiskCategory;
  severity: RiskSeverity;
  classification: RiskClassification;
  description: string;
  evidence: EvidenceItem[];
  relatedIssueKeys: string[];
  relatedDocumentUrls: string[];
  affectedComponents: string[];
  responsibleParties: string[];
  recommendedMitigation: string;
  confidence: number;
  lastUpdated: string;
}

export interface GraphNode {
  id: string;
  label: string;
  type: NodeType;
  status?: string;
  severity?: RiskSeverity;
  source: DataSource;
  url?: string;
  metadata?: Record<string, any>;
  x?: number;
  y?: number;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  type: EdgeType;
  label?: string;
  isCritical?: boolean;
  isCycle?: boolean;
  sourceType: DataSource;
}

export interface DependencyGraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
  detectedCycles: string[][];
  criticalPath: string[];
  provenance?: DataSource;
  status?: string;
  summary: {
    totalNodes: number;
    totalEdges: number;
    blockersCount: number;
    crossProjectCount: number;
    unownedComponentsCount: number;
  };
}

export interface ArchitectureDecision {
  id: string;
  key: string;
  title: string;
  status: 'ACCEPTED' | 'PROPOSED' | 'DEPRECATED' | 'SUPERSEDED';
  url: string;
  source: DataSource;
  governedComponents: string[];
  summary: string;
  requirements: string[];
  lastUpdated: string;
  violatingIssues?: string[];
}

export interface RecommendedAction {
  id: string;
  title: string;
  actionType: 'CREATE_JIRA_ISSUE' | 'ASSIGN_ISSUE' | 'ADD_COMMENT' | 'LINK_ISSUES' | 'REQUEST_REVIEW';
  targetEntityKey: string;
  targetEntityType: 'ISSUE' | 'COMPONENT' | 'RELEASE' | 'DECISION';
  description: string;
  reason: string;
  supportingEvidence: string;
  payload: Record<string, any>;
  status: 'PROPOSED' | 'APPROVED' | 'EXECUTED' | 'REJECTED';
  executedAt?: string;
  resultRef?: string;
}

export interface ReleaseReport {
  releaseId: string;
  releaseName: string;
  projectName: string;
  targetDate?: string;
  verdict: ReleaseVerdict;
  readinessScore: number;
  scoreBreakdown: {
    baseScore: number;
    deductions: {
      category: string;
      reason: string;
      points: number;
      evidenceKeys: string[];
    }[];
    finalScore: number;
  };
  summary: string;
  confirmedBlockers: RiskItem[];
  potentialRisks: RiskItem[];
  criticalDependencies: GraphEdge[];
  relevantDecisions: ArchitectureDecision[];
  suggestedActions: RecommendedAction[];
  limitations: string[];
  generatedAt: string;
  timeline: {
    timestamp: string;
    stage: string;
    finding: string;
    status: 'PASS' | 'WARN' | 'FAIL';
  }[];
}

export interface AIInvestigationResponse {
  query: string;
  retrievedFacts: {
    fact: string;
    source: DataSource;
    refUrl?: string;
    refKey?: string;
  }[];
  reasonedConclusions: string[];
  unverifiedAssumptions: string[];
  recommendedActions: RecommendedAction[];
  generatedAt: string;
}

export interface IntegrationHealth {
  jira: {
    connected: boolean;
    siteUrl?: string;
    status: string;
    scopesGranted: string[];
  };
  confluence: {
    connected: boolean;
    status: string;
    spacesCount?: number;
  };
  bitbucket: {
    connected: boolean;
    status: string;
    mode: 'DIRECT' | 'DEVELOPMENT_INFO_FALLBACK' | 'UNCONFIGURED';
  };
  teamworkGraph: {
    available: boolean;
    status: string;
    mode: 'EAP_GRAPHQL' | 'SYNTHESIZED_FALLBACK';
  };
  rovoAgent: {
    registered: boolean;
    agentKey: string;
    actionsCount: number;
  };
  aiProvider: {
    providerName: string;
    mode: 'ROVO_NATIVE' | 'BACKEND_EXTERNAL_LLM' | 'DETERMINISTIC_RULES';
    status: string;
  };
  environment: 'LIVE_ATLASSIAN_FORGE' | 'LOCAL_SANDBOX';
}

export interface ToastNotification {
  id: string;
  type: 'success' | 'info' | 'warn' | 'error';
  title: string;
  message?: string;
  timestamp: number;
}

export interface DemoStep {
  id: number;
  title: string;
  screen: 'command-center' | 'risk-explorer' | 'dependency-map' | 'ai-investigator' | 'release-guardian' | 'decision-intel' | 'action-center' | 'settings';
  subtitle: string;
  narrative: string;
  actionHint?: string;
}

export interface WhatIfScenarioOption {
  id: string;
  label: string;
  category: string;
  pointsReturned: number;
  impactDescription: string;
  resolvedIssueKey?: string;
  isActive: boolean;
}

export interface DiagnosticCheckItem {
  id: string;
  service: string;
  endpoint: string;
  latencyMs: number;
  status: 'HEALTHY' | 'DEGRADED' | 'OPERATIONAL_SYNTHESIZED';
  details: string;
  lastChecked: string;
}

