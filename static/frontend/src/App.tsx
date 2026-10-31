import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Sidebar, ScreenId } from './components/Sidebar';
import { ActionApprovalModal } from './components/ActionApprovalModal';
import { CommandCenter } from './screens/CommandCenter';
import { RiskExplorer } from './screens/RiskExplorer';
import { DependencyMap } from './screens/DependencyMap';
import { AIInvestigator } from './screens/AIInvestigator';
import { ReleaseGuardian } from './screens/ReleaseGuardian';
import { DecisionIntel } from './screens/DecisionIntel';
import { ActionCenter } from './screens/ActionCenter';
import { SettingsScreen } from './screens/SettingsScreen';
import { bridge } from './bridge/bridgeClient';
import {
  RiskItem,
  DependencyGraphData,
  ReleaseReport,
  ArchitectureDecision,
  RecommendedAction,
  IntegrationHealth
} from './types';

export const App: React.FC = () => {
  const [currentScreen, setCurrentScreen] = useState<ScreenId>('command-center');
  const [isLoading, setIsLoading] = useState(false);
  const [isSandboxMode, setIsSandboxMode] = useState(bridge.isLocalMode());

  // Data states
  const [commandData, setCommandData] = useState<any>(null);
  const [risks, setRisks] = useState<RiskItem[]>([]);
  const [selectedRisk, setSelectedRisk] = useState<RiskItem | null>(null);
  const [graphData, setGraphData] = useState<DependencyGraphData | null>(null);
  const [releaseReport, setReleaseReport] = useState<ReleaseReport | null>(null);
  const [decisions, setDecisions] = useState<ArchitectureDecision[]>([]);
  const [stagedActions, setStagedActions] = useState<RecommendedAction[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [health, setHealth] = useState<IntegrationHealth | null>(null);

  // Approval Modal State
  const [pendingApprovalAction, setPendingApprovalAction] = useState<RecommendedAction | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  const loadAllData = async () => {
    try {
      setIsLoading(true);
      const [
        cmdRes,
        risksRes,
        graphRes,
        reportRes,
        decisionsRes,
        auditRes,
        healthRes
      ] = await Promise.all([
        bridge.callBackend<any>('getCommandCenterData'),
        bridge.callBackend<any>('getRisks'),
        bridge.callBackend<any>('getDependencyGraph'),
        bridge.callBackend<any>('getReleaseReadiness', { releaseName: '2.8.0' }),
        bridge.callBackend<any>('getArchitectureDecisions'),
        bridge.callBackend<any>('getAuditLogs'),
        bridge.callBackend<any>('getIntegrationHealth')
      ]);

      if (cmdRes?.success) setCommandData(cmdRes.data);
      if (risksRes?.success) {
        setRisks(risksRes.data);
        if (risksRes.data.length > 0 && !selectedRisk) {
          setSelectedRisk(risksRes.data[0]);
        }
      }
      if (graphRes?.success) setGraphData(graphRes.data);
      if (reportRes?.success) {
        setReleaseReport(reportRes.data);
        if (reportRes.data.suggestedActions) {
          setStagedActions(reportRes.data.suggestedActions);
        }
      }
      if (decisionsRes?.success) setDecisions(decisionsRes.data);
      if (auditRes?.success) setAuditLogs(auditRes.data);
      if (healthRes?.success) setHealth(healthRes.data);

      setIsLoading(false);
    } catch (err) {
      console.error('Error loading Sentinel data:', err);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, [isSandboxMode]);

  const handleToggleSandbox = (enabled: boolean) => {
    bridge.setLocalMode(enabled);
    setIsSandboxMode(enabled);
  };

  const handleSimulateDeployment = async (releaseName: string) => {
    try {
      setIsSimulating(true);
      const res = await bridge.callBackend<any>('getReleaseReadiness', { releaseName });
      if (res?.success) {
        setReleaseReport(res.data);
      }
      setIsSimulating(false);
    } catch (err) {
      setIsSimulating(false);
    }
  };

  const handleExecuteAction = async (action: RecommendedAction) => {
    const res = await bridge.callBackend<any>('executeAction', {
      action,
      executedBy: 'Elena Rostova (Lead)'
    });

    if (res?.success) {
      // Mark action as EXECUTED in staged list
      setStagedActions(prev =>
        prev.map(a => (a.id === action.id ? { ...a, status: 'EXECUTED', resultRef: res.issueKey } : a))
      );
      // Refresh audit logs
      const auditRes = await bridge.callBackend<any>('getAuditLogs');
      if (auditRes?.success) setAuditLogs(auditRes.data);
    } else {
      throw new Error(res?.error || 'Action execution failed');
    }
  };

  const handleAskAI = async (query: string) => {
    const res = await bridge.callBackend<any>('askAIAgent', { query, context: '2.8.0' });
    if (res?.success) {
      return res.data;
    }
    throw new Error(res?.error || 'Failed to query AI Investigator');
  };

  const getScreenTitle = () => {
    switch (currentScreen) {
      case 'command-center': return 'Executive Command Center';
      case 'risk-explorer': return 'Risk Intelligence Explorer';
      case 'dependency-map': return 'Interactive Dependency Map';
      case 'ai-investigator': return 'SENTINEL AI Investigator';
      case 'release-guardian': return 'Release Guardian: What Happens If We Deploy Now?';
      case 'decision-intel': return 'Decision Intelligence & ADR Knowledge Base';
      case 'action-center': return 'Action Center & Governance Workflows';
      case 'settings': return 'Integration Architecture & Settings';
      default: return 'SENTINEL Risk Intelligence';
    }
  };

  return (
    <div className="flex h-screen bg-sentinel-950 text-slate-100 overflow-hidden font-sans">
      {/* Sidebar */}
      <Sidebar
        activeScreen={currentScreen}
        onSelectScreen={setCurrentScreen}
        activeRiskCount={risks.length}
        blockerCount={risks.filter(r => r.classification === 'CONFIRMED_BLOCKER').length}
      />

      {/* Main Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Navbar
          currentScreenTitle={getScreenTitle()}
          isSandboxMode={isSandboxMode}
          onRefresh={loadAllData}
          isLoading={isLoading}
          onQuickSimulate={() => setCurrentScreen('release-guardian')}
        />

        <main className="flex-1 overflow-y-auto p-6">
          {currentScreen === 'command-center' && (
            <CommandCenter
              data={commandData}
              onNavigate={setCurrentScreen}
              onSelectRisk={risk => setSelectedRisk(risk)}
            />
          )}

          {currentScreen === 'risk-explorer' && (
            <RiskExplorer
              risks={risks}
              selectedRisk={selectedRisk}
              onSelectRisk={setSelectedRisk}
              onMitigate={risk => {
                const newAction: RecommendedAction = {
                  id: `act-${Date.now()}`,
                  title: `Mitigate: ${risk.title}`,
                  actionType: risk.category === 'OWNERSHIP' ? 'ASSIGN_ISSUE' : 'CREATE_JIRA_ISSUE',
                  targetEntityKey: risk.relatedIssueKeys[0] || 'ATLAS',
                  targetEntityType: 'ISSUE',
                  description: risk.recommendedMitigation,
                  reason: risk.description,
                  supportingEvidence: risk.evidence[0]?.snippet || 'Flagged during automated risk scan.',
                  payload: {
                    projectKey: 'ATLAS',
                    issueKey: risk.relatedIssueKeys[0],
                    summary: `Mitigation: ${risk.title}`,
                    priority: 'High'
                  },
                  status: 'PROPOSED'
                };
                setStagedActions(prev => [newAction, ...prev]);
                setCurrentScreen('action-center');
              }}
            />
          )}

          {currentScreen === 'dependency-map' && (
            <DependencyMap graphData={graphData} />
          )}

          {currentScreen === 'ai-investigator' && (
            <AIInvestigator
              onAskAI={handleAskAI}
              onExecuteAction={act => {
                setStagedActions(prev => [act, ...prev]);
                setPendingApprovalAction(act);
              }}
            />
          )}

          {currentScreen === 'release-guardian' && (
            <ReleaseGuardian
              report={releaseReport}
              onSimulateDeployment={handleSimulateDeployment}
              onStageAction={act => {
                setStagedActions(prev => [act, ...prev]);
                setCurrentScreen('action-center');
              }}
              isSimulating={isSimulating}
            />
          )}

          {currentScreen === 'decision-intel' && (
            <DecisionIntel decisions={decisions} />
          )}

          {currentScreen === 'action-center' && (
            <ActionCenter
              actions={stagedActions}
              auditLogs={auditLogs}
              onOpenApproval={action => setPendingApprovalAction(action)}
            />
          )}

          {currentScreen === 'settings' && (
            <SettingsScreen
              health={health}
              isSandboxMode={isSandboxMode}
              onToggleSandbox={handleToggleSandbox}
            />
          )}
        </main>
      </div>

      {/* Human-in-the-Loop Write Approval Modal */}
      <ActionApprovalModal
        action={pendingApprovalAction}
        onClose={() => setPendingApprovalAction(null)}
        onConfirm={handleExecuteAction}
      />
    </div>
  );
};
export default App;
