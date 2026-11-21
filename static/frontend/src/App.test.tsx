import { describe, it, expect } from 'vitest';

describe('SENTINEL Frontend Sanity Suite', () => {
  it('should initialize bridge client and local fallback mode', async () => {
    const { bridge } = await import('./bridge/bridgeClient');
    expect(bridge).toBeDefined();
    expect(typeof bridge.callBackend).toBe('function');
  });

  it('should retrieve mock command center telemetry in local dev mode', async () => {
    const { bridge } = await import('./bridge/bridgeClient');
    bridge.setLocalMode(true);
    const res = await bridge.callBackend<any>('getCommandCenterData');
    expect(res.success).toBe(true);
    expect(res.data.readinessScore).toBe(42);
    expect(res.data.activeRisksCount).toBeGreaterThan(0);
  });

  it('should retrieve release readiness report with deductive breakdown', async () => {
    const { bridge } = await import('./bridge/bridgeClient');
    bridge.setLocalMode(true);
    const res = await bridge.callBackend<any>('getReleaseReadiness', { releaseName: '2.8.0' });
    expect(res.success).toBe(true);
    expect(res.data.verdict).toBe('NOT_READY');
    expect(res.data.scoreBreakdown.deductions.length).toBeGreaterThan(0);
  });

  it('should contain complete 8-step guided demo tour specification', async () => {
    const { DEMO_STEPS } = await import('./components/DemoTour');
    expect(DEMO_STEPS).toBeDefined();
    expect(DEMO_STEPS.length).toBe(8);
    expect(DEMO_STEPS[0].screen).toBe('command-center');
    expect(DEMO_STEPS[5].screen).toBe('release-guardian');
    expect(DEMO_STEPS[7].screen).toBe('settings');
  });

  it('should initialize synthesized web audio sound effects safely', async () => {
    const { sound } = await import('./utils/sound');
    expect(sound).toBeDefined();
    expect(typeof sound.isEnabled).toBe('function');
    expect(typeof sound.toggle).toBe('function');
    expect(typeof sound.play).toBe('function');
    // Sound play in non-browser/test env should not throw
    expect(() => sound.play('click')).not.toThrow();
  });

  it('should render App component without crashing', async () => {
    const React = await import('react');
    const { renderToString } = await import('react-dom/server');
    const { App } = await import('./App');
    expect(() => renderToString(React.createElement(App))).not.toThrow();
  });
});
