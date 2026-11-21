import {
  MOCK_RELEASE_REPORT_280,
  MOCK_RISKS,
  MOCK_GRAPH_NODES,
  MOCK_GRAPH_EDGES,
  MOCK_ADRS,
  MOCK_INTEGRATION_HEALTH,
  MOCK_RISK_HISTORY
} from '../../../../src/mock/atlassianData.js';
import { graphEngine } from '../../../../src/engine/graphEngine.js';
import { aiInvestigator } from '../../../../src/engine/aiInvestigator.js';

class BridgeClient {
  private forcedLocalMode = false;
  private bridgeInvoke: ((key: string, payload?: any) => Promise<any>) | null = null;

  setLocalMode(enabled: boolean) {
    this.forcedLocalMode = enabled;
  }

  isLocalMode(): boolean {
    if (this.forcedLocalMode) return true;
    if (typeof window === 'undefined') return true;
    try {
      const forgeBridge = (window as any).__bridge;
      return !forgeBridge || typeof forgeBridge.callBridge !== 'function';
    } catch {
      return true;
    }
  }

  async callBackend<T>(functionKey: string, payload?: any): Promise<T> {
    // If not in Forge iframe or local mode forced, use simulated engine
    if (this.isLocalMode()) {
      return this.simulateBackend(functionKey, payload);
    }

    try {
      if (!this.bridgeInvoke && typeof window !== 'undefined') {
        const { invoke } = await import('@forge/bridge');
        this.bridgeInvoke = invoke;
      }
      if (this.bridgeInvoke) {
        const response = await this.bridgeInvoke(functionKey, payload);
        return response as T;
      }
      return this.simulateBackend(functionKey, payload);
    } catch (err) {
      console.warn(`Forge bridge invoke failed for ${functionKey}, using local simulation fallback:`, err);
      return this.simulateBackend(functionKey, payload);
    }
  }

  private async simulateBackend(functionKey: string, payload?: any): Promise<any> {
    // Simulate slight enterprise network latency
    await new Promise(r => setTimeout(r, 120));

    switch (functionKey) {
      case 'getCommandCenterData': {
        const processed = graphEngine.processGraph(MOCK_GRAPH_NODES, MOCK_GRAPH_EDGES, 'rel-280');
        return {
          success: true,
          data: {
            projectName: 'Atlas Platform Core',
            activeRisksCount: MOCK_RISKS.length,
            criticalBlockersCount: MOCK_RISKS.filter(r => r.classification === 'CONFIRMED_BLOCKER').length,
            readinessScore: MOCK_RELEASE_REPORT_280.readinessScore,
            verdict: MOCK_RELEASE_REPORT_280.verdict,
            unresolvedDependenciesCount: processed.summary.blockersCount,
            topRisks: MOCK_RISKS.slice(0, 5),
            graphSummary: processed.summary,
            riskHistory: MOCK_RISK_HISTORY,
            recentActivity: [
              { type: 'RISK_DETECTED', text: 'Critical blocker identified: AUTH-104 blocks PAY-209', time: '10m ago' },
              { type: 'POLICY_VIOLATION', text: 'ADR-014 Dual-Auth Review missing for PR #42', time: '25m ago' },
              { type: 'GOVERNANCE', text: 'Unowned component payment-gateway touched in Release 2.8.0', time: '1h ago' }
            ]
          }
        };
      }

      case 'getRisks':
        return { success: true, data: MOCK_RISKS };

      case 'getDependencyGraph': {
        const processed = graphEngine.processGraph(MOCK_GRAPH_NODES, MOCK_GRAPH_EDGES, 'rel-280');
        return {
          success: true,
          data: {
            ...processed,
            provenance: 'SYNTHESIZED_LOCAL_RELATIONSHIP',
            status: 'OPERATIONAL_SYNTHESIZED_FALLBACK'
          }
        };
      }

      case 'getReleaseReadiness':
        return { success: true, data: MOCK_RELEASE_REPORT_280 };

      case 'askAIAgent': {
        const res = await aiInvestigator.investigate(payload?.query || 'Release status', payload?.context || '2.8.0');
        return { success: true, data: res };
      }

      case 'getArchitectureDecisions':
        return { success: true, data: MOCK_ADRS };

      case 'executeAction':
        return {
          success: true,
          issueKey: `ATLAS-${Math.floor(1000 + Math.random() * 9000)}`
        };

      case 'getAuditLogs':
        return {
          success: true,
          data: [
            {
              id: 'audit-001',
              actionId: 'act-1',
              actionType: 'REQUEST_REVIEW',
              targetKey: 'AUTH-104',
              executedBy: 'Elena Rostova',
              executedAt: '2026-10-31T11:50:00.000Z',
              status: 'SUCCESS',
              details: 'Scheduled InfoSec review for PR #42 per ADR-014.'
            }
          ]
        };

      case 'getIntegrationHealth':
        return { success: true, data: MOCK_INTEGRATION_HEALTH };

      default:
        return { success: true, data: null };
    }
  }
}

export const bridge = new BridgeClient();
