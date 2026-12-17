import React, { useState, useEffect, lazy, Suspense } from 'react';
import { Navbar } from './components/Navbar';
import { Sidebar, ScreenId } from './components/Sidebar';
import { ActionApprovalModal } from './components/ActionApprovalModal';
import { ToastContainer } from './components/ToastContainer';
import { DemoTour } from './components/DemoTour';
import { KeyboardShortcutsModal } from './components/KeyboardShortcutsModal';
import { CommandPalette } from './components/CommandPalette';
import { Skeleton } from './components/ui';
import { bridge } from './bridge/bridgeClient';
import { sound } from './utils/sound';

// Screens are code-split: only the active screen's chunk is fetched.
const LandingPage = lazy(() => import('./screens/LandingPage').then(m => ({ default: m.LandingPage })));
const CommandCenter = lazy(() => import('./screens/CommandCenter').then(m => ({ default: m.CommandCenter })));
const RiskExplorer = lazy(() => import('./screens/RiskExplorer').then(m => ({ default: m.RiskExplorer })));
const DependencyMap = lazy(() => import('./screens/DependencyMap').then(m => ({ default: m.DependencyMap })));
const AIInvestigator = lazy(() => import('./screens/AIInvestigator').then(m => ({ default: m.AIInvestigator })));
const ReleaseGuardian = lazy(() => import('./screens/ReleaseGuardian').then(m => ({ default: m.ReleaseGuardian })));
const DecisionIntel = lazy(() => import('./screens/DecisionIntel').then(m => ({ default: m.DecisionIntel })));
const ActionCenter = lazy(() => import('./screens/ActionCenter').then(m => ({ default: m.ActionCenter })));
const SettingsScreen = lazy(() => import('./screens/SettingsScreen').then(m => ({ default: m.SettingsScreen })));
import {
  RiskItem,
  DependencyGraphData,
  ReleaseReport,
  ArchitectureDecision,
  RecommendedAction,
  IntegrationHealth,
  ToastNotification
} from './types';

// Chunk-load placeholder matching the design kit's skeleton language
const ScreenFallback: React.FC = () => (
  <div className="space-y-6 animate-fade-in">
    <Skeleton className="h-24 w-full" />
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
      <Skeleton className="h-28 w-full lg:col-span-2" />
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-28 w-full" />
    </div>
    <Skeleton className="h-64 w-full" />
  </div>
);

export const App: React.FC = () => {
  const [showLanding, setShowLanding] = useState(true);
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

  // Approval Modal & Simulation States
  const [pendingApprovalAction, setPendingApprovalAction] = useState<RecommendedAction | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  // Toast Notification System
  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  // Demo Tour & Shortcuts Modal State
  const [isDemoTourActive, setIsDemoTourActive] = useState(false);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Unified data freshness + simulation history
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [simHistory, setSimHistory] = useState<
    { releaseName: string; readinessScore: number; verdict: string; generatedAt: number }[]
  >([]);

  const showToast = (
    title: string,
    message?: string,
    type: 'success' | 'info' | 'warn' | 'error' = 'info'
  ) => {
    sound.play(type === 'error' || type === 'warn' ? 'alert' : 'success');
    const id = `toast-${Date.now()}-${Math.random()}`;
    const newToast: ToastNotification = { id, title, message, type, timestamp: Date.now() };
    setToasts(prev => [newToast, ...prev].slice(0, 5));

    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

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

      // Surface degraded (fallback mock) responses instead of silently faking healthy data
      const degradedRes = [cmdRes, risksRes, reportRes, decisionsRes].find(r => r?.degraded);
      if (degradedRes) {
        showToast(
          'Degraded Integrations',
          degradedRes.error || 'Live Atlassian data unavailable — showing synthetic fallback data',
          'warn'
        );
      }

      setIsLoading(false);
      setLastSyncedAt(Date.now());
      // Seed/refresh the simulation history ledger with the current release
      if (reportRes?.success) {
        setSimHistory(prev => {
          const entry = {
            releaseName: reportRes.data.releaseName,
            readinessScore: reportRes.data.readinessScore,
            verdict: reportRes.data.verdict,
            generatedAt: Date.now()
          };
          return [entry, ...prev.filter(p => p.releaseName !== entry.releaseName)].slice(0, 10);
        });
      }
    } catch (err) {
      console.error('Error loading Sentinel data:', err);
      setIsLoading(false);
      showToast('Connection Error', 'Failed to synchronize with backend', 'error');
    }
  };

  useEffect(() => {
    loadAllData();
  }, [isSandboxMode]);

  // Global Keyboard Shortcuts Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input or textarea
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA' ||
        document.activeElement?.tagName === 'SELECT'
      ) {
        if (e.key === 'Escape') {
          (document.activeElement as HTMLElement).blur();
        }
        return;
      }

      // ⌘K / Ctrl+K — command palette (also while focused in inputs)
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setIsPaletteOpen(prev => !prev);
        return;
      }

      switch (e.key) {
        case 'p':
        case 'P':
          if (e.shiftKey) return;
          setIsPaletteOpen(prev => !prev);
          break;
        case '1':
          setCurrentScreen('command-center');
          break;
        case '2':
          setCurrentScreen('risk-explorer');
          break;
        case '3':
          setCurrentScreen('dependency-map');
          break;
        case '4':
          setCurrentScreen('ai-investigator');
          break;
        case '5':
          setCurrentScreen('release-guardian');
          break;
        case '6':
          setCurrentScreen('decision-intel');
          break;
        case '7':
          setCurrentScreen('action-center');
          break;
        case '8':
          setCurrentScreen('settings');
          break;
        case 't':
        case 'T':
          setIsDemoTourActive(prev => !prev);
          break;
        case '?':
          setShowShortcutsModal(prev => !prev);
          break;
        case '[':
          setIsSidebarCollapsed(prev => !prev);
          break;
        case 'Escape':
          setPendingApprovalAction(null);
          setShowShortcutsModal(false);
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleToggleSandbox = (enabled: boolean) => {
    bridge.setLocalMode(enabled);
    setIsSandboxMode(enabled);
    showToast(
      enabled ? 'Sandbox Mode Enabled' : 'Live Forge Tenant Enabled',
      enabled ? 'Running simulated benchmark tenant' : 'Connected to real Jira/Confluence tenant',
      'info'
    );
  };

  const handleSimulateDeployment = async (releaseName: string) => {
    try {
      setIsSimulating(true);
      const res = await bridge.callBackend<any>('getReleaseReadiness', { releaseName });
      if (res?.success) {
        setReleaseReport(res.data);
        setSimHistory(prev =>
          [
            {
              releaseName,
              readinessScore: res.data.readinessScore,
              verdict: res.data.verdict,
              generatedAt: Date.now()
            },
            ...prev
          ].slice(0, 10)
        );
        showToast(
          'Gate Evaluated',
          `Release ${releaseName} simulated: Score ${res.data.readinessScore}/100`,
          res.data.readinessScore >= 65 ? 'success' : 'warn'
        );
      }
      setIsSimulating(false);
    } catch (err) {
      setIsSimulating(false);
      showToast('Simulation Failed', 'Could not evaluate release gate', 'error');
    }
  };

  const handleExecuteAction = async (action: RecommendedAction) => {
    try {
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

        showToast(
          'Action Authorized & Dispatched',
          `Created Jira mitigation ticket ${res.issueKey || 'ATLAS-3021'}`,
          'success'
        );
      } else {
        throw new Error(res?.error || 'Action execution failed');
      }
    } catch (err: any) {
      showToast('Execution Error', err.message || 'Failed to dispatch workflow', 'error');
      throw err;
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
      case 'command-center': return 'Command Center';
      case 'risk-explorer': return 'Risk Explorer';
      case 'dependency-map': return 'Dependency Map';
      case 'ai-investigator': return 'AI Investigator';
      case 'release-guardian': return 'Release Guardian';
      case 'decision-intel': return 'Decision Intelligence';
      case 'action-center': return 'Action Center';
      case 'settings': return 'Settings';
      default: return 'Risk Intelligence';
    }
  };

  if (showLanding) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-apple-grouped p-8"><ScreenFallback /></div>}>
        <LandingPage
          onLaunchCockpit={screen => {
            if (screen) setCurrentScreen(screen);
            setShowLanding(false);
          }}
        />
      </Suspense>
    );
  }

  return (
    <div className="flex h-screen bg-apple-grouped text-apple-label overflow-hidden font-sans">
      {/* Toast Notification Container */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {/* Keyboard Shortcuts Modal */}
      <KeyboardShortcutsModal
        isOpen={showShortcutsModal}
        onClose={() => setShowShortcutsModal(false)}
      />

      {/* Sidebar & Mobile Tab Bar */}
      <Sidebar
        activeScreen={currentScreen}
        onSelectScreen={screen => {
          setCurrentScreen(screen);
          setIsMobileSidebarOpen(false);
        }}
        activeRiskCount={risks.length}
        blockerCount={risks.filter(r => r.classification === 'CONFIRMED_BLOCKER').length}
        isMobileOpen={isMobileSidebarOpen}
        onOpenMobile={() => setIsMobileSidebarOpen(true)}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(prev => !prev)}
        onOpenLanding={() => setShowLanding(true)}
      />

      {/* Main Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Navbar
          currentScreenTitle={getScreenTitle()}
          isSandboxMode={isSandboxMode}
          onRefresh={loadAllData}
          isLoading={isLoading}
          lastSyncedAt={lastSyncedAt}
          onOpenPalette={() => setIsPaletteOpen(true)}
          onQuickSimulate={() => setCurrentScreen('release-guardian')}
          onToggleDemoTour={() => setIsDemoTourActive(prev => !prev)}
          isDemoTourActive={isDemoTourActive}
          onOpenShortcuts={() => setShowShortcutsModal(true)}
          onToggleMobileMenu={() => setIsMobileSidebarOpen(prev => !prev)}
          isSidebarCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed(prev => !prev)}
        />

        {/* Guided Demo Walkthrough Bar */}
        {isDemoTourActive && (
          <DemoTour
            currentScreen={currentScreen}
            onNavigate={setCurrentScreen}
            onClose={() => setIsDemoTourActive(false)}
          />
        )}

        <main className="flex-1 overflow-y-auto px-4 pt-5 pb-[calc(env(safe-area-inset-bottom)+92px)] sm:px-6 lg:p-6 overscroll-contain">
          <div className="mx-auto w-full max-w-[1400px] space-y-5">
            <Suspense fallback={<ScreenFallback />}>
            {currentScreen === 'command-center' && (
              <CommandCenter
                data={commandData}
                onNavigate={setCurrentScreen}
                onSelectRisk={risk => setSelectedRisk(risk)}
                onShowToast={showToast}
              />
            )}

            {currentScreen === 'risk-explorer' && (
              <RiskExplorer
                risks={risks}
                selectedRisk={selectedRisk}
                onSelectRisk={setSelectedRisk}
                onShowToast={showToast}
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
                  showToast('Action Staged', `Staged mitigation for ${risk.title} in Action Center`, 'info');
                  setCurrentScreen('action-center');
                }}
              />
            )}

            {currentScreen === 'dependency-map' && (
              <DependencyMap
                graphData={graphData}
                onShowToast={showToast}
              />
            )}

            {currentScreen === 'ai-investigator' && (
              <AIInvestigator
                onAskAI={handleAskAI}
                onExecuteAction={act => {
                  setStagedActions(prev => [act, ...prev]);
                  setPendingApprovalAction(act);
                }}
                onShowToast={showToast}
              />
            )}

            {currentScreen === 'release-guardian' && (
              <ReleaseGuardian
                report={releaseReport}
                onSimulateDeployment={handleSimulateDeployment}
                onStageAction={act => {
                  setStagedActions(prev => [act, ...prev]);
                  showToast('Mitigation Staged', `Staged: ${act.title}`, 'info');
                  setCurrentScreen('action-center');
                }}
                isSimulating={isSimulating}
                onShowToast={showToast}
              />
            )}

            {currentScreen === 'decision-intel' && (
              <DecisionIntel
                decisions={decisions}
                onStageAction={act => {
                  setStagedActions(prev => [act, ...prev]);
                  showToast('Mitigation Staged', `Staged: ${act.title}`, 'info');
                  setCurrentScreen('action-center');
                }}
                onShowToast={showToast}
              />
            )}

            {currentScreen === 'action-center' && (
              <ActionCenter
                actions={stagedActions}
                auditLogs={auditLogs}
                onOpenApproval={action => setPendingApprovalAction(action)}
                onShowToast={showToast}
              />
            )}

            {currentScreen === 'settings' && (
              <SettingsScreen
                health={health}
                isSandboxMode={isSandboxMode}
                onToggleSandbox={handleToggleSandbox}
                onShowToast={showToast}
              />
            )}
            </Suspense>
          </div>
        </main>
      </div>

      {/* ⌘K Command Palette */}
      <CommandPalette
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        risks={risks}
        decisions={decisions}
        actions={stagedActions}
        onNavigate={setCurrentScreen}
        onSelectRisk={setSelectedRisk}
        onRefresh={loadAllData}
        onToggleDemoTour={() => setIsDemoTourActive(prev => !prev)}
        onOpenShortcuts={() => setShowShortcutsModal(true)}
      />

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
