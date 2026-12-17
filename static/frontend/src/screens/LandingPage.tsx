import React, { useRef, useState } from 'react';
import {
  motion,
  MotionConfig,
  useScroll,
  useTransform,
} from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronRight,
  Cpu,
  GitBranch,
  Layers,
  Lock,
  Network,
  Rocket,
  ShieldCheck,
  Sparkles,
  Split,
  Terminal,
  Zap,
} from 'lucide-react';
import { Badge, Button, cn } from '../components/ui';
import { ReadinessGauge } from '../components/ReadinessGauge';
import { sound } from '../utils/sound';

interface LandingPageProps {
  onLaunchCockpit: (initialScreen?: 'command-center' | 'release-guardian' | 'dependency-map' | 'risk-explorer') => void;
}

const APPLE_EASE: [number, number, number, number] = [0.32, 0.72, 0, 1];

const BENTO_FEATURES = [
  {
    icon: Network,
    color: 'bg-[#007aff] text-white',
    title: 'Interactive Topology Map',
    description: 'Visualize cross-project Jira blockers, circular dependencies, and blast-radius cascades on an interactive pan-and-zoom canvas.',
    metric: '11 nodes · 13 edges',
    screen: 'dependency-map' as const,
  },
  {
    icon: Rocket,
    color: 'bg-[#ff3b30] text-white',
    title: 'What-If Release Guardian',
    description: 'Simulate hypothetical mitigations in real time and generate SOX/ISO CAB Compliance Attestation packs before you ship.',
    metric: 'Deductive 0–100 Gate',
    screen: 'release-guardian' as const,
  },
  {
    icon: Split,
    color: 'bg-[#ff9500] text-white',
    title: 'ADR Governance Diffs',
    description: 'Catch architecture drift automatically by comparing Confluence ADR mandates side-by-side against in-flight pull requests.',
    metric: 'Live Policy Check',
    screen: 'command-center' as const,
  },
  {
    icon: Sparkles,
    color: 'bg-[#af52de] text-white',
    title: 'AI Investigator',
    description: 'Ask release questions and inspect a 4-step transparent reasoning trace separating verified facts from open assumptions.',
    metric: '4-Step Trace · 842ms',
    screen: 'command-center' as const,
  },
  {
    icon: Lock,
    color: 'bg-[#34c759] text-white',
    title: 'Human-in-the-Loop Actions',
    description: 'Inspect exact Atlassian REST v3 JSON payloads and cURL commands before authorizing any write action.',
    metric: 'OpenAPI Validated',
    screen: 'command-center' as const,
  },
  {
    icon: Terminal,
    color: 'bg-[#5856d6] text-white',
    title: '16-Tool MCP Server',
    description: 'Connect Claude Desktop, Cursor, or Antigravity directly to your release posture over stdio or SSE transport.',
    metric: 'Forge & MCP Native',
    screen: 'command-center' as const,
  },
];

const PIPELINE_STEPS = [
  { label: 'Context', detail: 'Jira, Confluence & Bitbucket' },
  { label: 'Intelligence', detail: 'Deterministic & AI Risk Engine' },
  { label: 'Evidence', detail: 'Direct REST & Graph Provenance' },
  { label: 'Decision', detail: 'Deductive Release Readiness Gate' },
  { label: 'Action', detail: 'Human-Approved Mitigations' },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onLaunchCockpit }) => {
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const previewY = useTransform(scrollYProgress, [0, 1], [0, 48]);
  const previewScale = useTransform(scrollYProgress, [0, 1], [1, 0.97]);

  const [simAuth, setSimAuth] = useState(false);
  const [simPay, setSimPay] = useState(false);
  const [simOwner, setSimOwner] = useState(false);

  const liveScore = 42 + (simAuth ? 23 : 0) + (simPay ? 20 : 0) + (simOwner ? 15 : 0);
  const liveVerdict =
    liveScore >= 85 ? 'READY_FOR_REVIEW' : liveScore >= 65 ? 'READY_WITH_IDENTIFIED_RISKS' : 'NOT_READY';

  const handleToggleSim = (which: 'auth' | 'pay' | 'owner') => {
    sound.play('toggle');
    const nextAuth = which === 'auth' ? !simAuth : simAuth;
    const nextPay = which === 'pay' ? !simPay : simPay;
    const nextOwner = which === 'owner' ? !simOwner : simOwner;
    if (which === 'auth') setSimAuth(nextAuth);
    if (which === 'pay') setSimPay(nextPay);
    if (which === 'owner') setSimOwner(nextOwner);

    const nextScore = 42 + (nextAuth ? 23 : 0) + (nextPay ? 20 : 0) + (nextOwner ? 15 : 0);
    if (nextScore >= 85 && liveScore < 85) {
      sound.play('success');
      try {
        confetti({
          particleCount: 55,
          spread: 65,
          origin: { y: 0.6 },
          disableForReducedMotion: true,
        });
      } catch {
        // Ignore in headless/non-canvas environments
      }
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-apple-grouped text-apple-label selection:bg-[#007aff]/20">
        {/* Floating Liquid Glass Top Navigation */}
        <header className="apple-glass-bar sticky top-0 z-40 border-b border-apple-separator">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-apple-accentFill text-white shadow-sm">
                <ShieldCheck className="h-4.5 w-4.5" strokeWidth={2} />
              </div>
              <span className="text-[15px] font-bold tracking-[-0.015em] text-apple-label">
                SENTINEL
              </span>
            </div>

            <nav aria-label="Landing sections" className="hidden md:flex items-center gap-6 text-[13.5px] font-medium text-apple-label2">
              <a href="#simulator" className="hover:text-apple-label transition-colors">Simulator</a>
              <a href="#capabilities" className="hover:text-apple-label transition-colors">Capabilities</a>
              <a href="#architecture" className="hover:text-apple-label transition-colors">Architecture</a>
            </nav>

            <div className="flex items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  sound.play('dispatch');
                  onLaunchCockpit('command-center');
                }}
              >
                Open Cockpit
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <section ref={heroRef} className="mx-auto max-w-6xl px-4 pt-14 pb-16 sm:px-6 sm:pt-20 sm:pb-24">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: APPLE_EASE }}
            className="mx-auto max-w-3xl text-center"
          >
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-apple-cell px-3.5 py-1.5 text-[12.5px] font-semibold text-apple-accentText shadow-apple-card border border-apple-separator">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Autonomous Engineering Risk Intelligence</span>
            </div>

            <h1 className="text-[40px] sm:text-[56px] font-bold leading-[1.06] tracking-[-0.03em] text-apple-label">
              Ship with certainty.
              <br />
              <span className="text-apple-label2">Know every risk before deploy.</span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-[17px] sm:text-[19px] leading-relaxed text-apple-label2">
              SENTINEL correlates Jira blockers, Confluence ADRs, Bitbucket pull requests, and the Teamwork Graph into a single deductive release gate.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button
                variant="primary"
                onClick={() => {
                  sound.play('dispatch');
                  onLaunchCockpit('command-center');
                }}
                className="min-h-[46px] px-6 text-[15px] rounded-full"
              >
                Launch SENTINEL Cockpit
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  sound.play('click');
                  document.getElementById('simulator')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="min-h-[46px] px-6 text-[15px] rounded-full"
              >
                Try Live Gate Simulator
              </Button>
            </div>
          </motion.div>

          {/* Interactive Live Release Gate Preview Card */}
          <motion.div
            id="simulator"
            style={{ y: previewY, scale: previewScale }}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.12, ease: APPLE_EASE }}
            className="mx-auto mt-14 max-w-4xl"
          >
            <div className="apple-card overflow-hidden p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-apple-separator pb-5">
                <div>
                  <p className="text-[12px] font-semibold uppercase tracking-[0.04em] text-apple-accentText">
                    Interactive Preview · Release 2.8.0
                  </p>
                  <h2 className="mt-1 text-[22px] font-bold tracking-[-0.02em] text-apple-label">
                    What Happens If We Deploy Now?
                  </h2>
                </div>
                <Badge tone={liveScore >= 85 ? 'emerald' : liveScore >= 65 ? 'amber' : 'rose'}>
                  {liveVerdict.replace(/_/g, ' ')}
                </Badge>
              </div>

              <div className="mt-6 grid items-center gap-8 md:grid-cols-[auto,1fr]">
                <div className="flex flex-col items-center justify-center rounded-[18px] bg-apple-bg2 px-8 py-6">
                  <ReadinessGauge score={liveScore} verdict={liveVerdict} size={170} />
                  <p className="mt-3 text-[12px] font-medium text-apple-label2">
                    Target: 85+ for Clean Release
                  </p>
                </div>

                <div className="space-y-3">
                  <p className="text-[13.5px] font-medium text-apple-label2">
                    Toggle mitigations below to watch the deductive gate recalculate live:
                  </p>

                  {[
                    {
                      key: 'auth' as const,
                      checked: simAuth,
                      code: 'AUTH-104',
                      title: 'Resolve OAuth session fixation race condition',
                      pts: '+23 pts',
                    },
                    {
                      key: 'pay' as const,
                      checked: simPay,
                      code: 'PAY-209',
                      title: 'Patch Stripe v3 webhook deadlock & ADR-014 PKCE drift',
                      pts: '+20 pts',
                    },
                    {
                      key: 'owner' as const,
                      checked: simOwner,
                      code: 'GOV-001',
                      title: 'Assign primary lead to unowned payment-gateway',
                      pts: '+15 pts',
                    },
                  ].map(item => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => handleToggleSim(item.key)}
                      className={cn(
                        'flex w-full items-center justify-between gap-3 rounded-[14px] px-4 py-3 text-left transition-all duration-150 ease-apple active:scale-[0.99]',
                        item.checked
                          ? 'bg-[#34c759]/14 ring-1 ring-[#34c759]/35'
                          : 'bg-apple-bg2 hover:bg-apple-fill2'
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={cn(
                            'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors',
                            item.checked
                              ? 'border-apple-green bg-apple-green text-white'
                              : 'border-apple-label3 bg-apple-cell'
                          )}
                        >
                          {item.checked && <CheckCircle2 className="h-3.5 w-3.5" />}
                        </span>
                        <div className="min-w-0">
                          <span className="font-mono text-[11px] font-bold text-apple-accentText">
                            {item.code}
                          </span>
                          <p className="truncate text-[13.5px] font-semibold text-apple-label">
                            {item.title}
                          </p>
                        </div>
                      </div>
                      <span
                        className={cn(
                          'shrink-0 font-mono text-[12px] font-bold',
                          item.checked ? 'text-apple-greenText' : 'text-apple-label2'
                        )}
                      >
                        {item.pts}
                      </span>
                    </button>
                  ))}

                  <div className="pt-2 flex justify-end">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        sound.play('click');
                        onLaunchCockpit('release-guardian');
                      }}
                    >
                      Open Full Release Guardian
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        {/* Capabilities Bento Grid */}
        <section id="capabilities" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="mb-10 max-w-2xl">
            <p className="text-[12px] font-semibold uppercase tracking-[0.05em] text-apple-accentText">
              Capabilities
            </p>
            <h2 className="mt-1 text-[32px] font-bold tracking-[-0.025em] text-apple-label">
              Every engineering signal, unified.
            </h2>
            <p className="mt-2 text-[16px] text-apple-label2">
              Built with Apple Human Interface clarity so engineering leads can diagnose, simulate, and act in seconds.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {BENTO_FEATURES.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <motion.button
                  key={feat.title}
                  type="button"
                  onClick={() => {
                    sound.play('click');
                    onLaunchCockpit(feat.screen);
                  }}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ duration: 0.4, delay: idx * 0.05, ease: APPLE_EASE }}
                  className="apple-card group flex flex-col justify-between p-6 text-left transition-transform duration-200 ease-apple hover:-translate-y-0.5"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className={cn('flex h-10 w-10 items-center justify-center rounded-[12px] shadow-sm', feat.color)}>
                        <Icon className="h-5 w-5" strokeWidth={2} />
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-apple-label2">
                        {feat.metric}
                      </span>
                    </div>
                    <h3 className="mt-4 text-[17px] font-semibold tracking-[-0.01em] text-apple-label">
                      {feat.title}
                    </h3>
                    <p className="mt-1.5 text-[14px] leading-relaxed text-apple-label2">
                      {feat.description}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center gap-1 text-[13px] font-semibold text-apple-accentText">
                    <span>Explore</span>
                    <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* Architecture Paradigm Section */}
        <section id="architecture" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="apple-card p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.05em] text-apple-accentText">
                  Core Paradigm
                </p>
                <h2 className="mt-1 text-[24px] font-bold tracking-[-0.02em] text-apple-label">
                  From raw workspace telemetry to verified action.
                </h2>
              </div>
              <Badge tone="blue">Zero-Hallucination Provenance</Badge>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
              {PIPELINE_STEPS.map((step, i) => (
                <div
                  key={step.label}
                  className="relative flex flex-col justify-between rounded-[16px] bg-apple-bg2 p-4"
                >
                  <span className="font-mono text-[11px] font-bold text-apple-accentText">
                    0{i + 1}
                  </span>
                  <div className="mt-3">
                    <h3 className="text-[15px] font-semibold text-apple-label">{step.label}</h3>
                    <p className="mt-1 text-[12.5px] leading-snug text-apple-label2">{step.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6">
          <div className="apple-card px-6 py-12 sm:px-10">
            <h2 className="text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] text-apple-label">
              Ready to inspect Release 2.8.0?
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-[15px] text-apple-label2">
              Enter the live SENTINEL cockpit with pre-loaded benchmark telemetry or connect your Atlassian Forge tenant.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Button
                variant="primary"
                onClick={() => {
                  sound.play('dispatch');
                  onLaunchCockpit('command-center');
                }}
                className="min-h-[44px] px-6 text-[15px] rounded-full"
              >
                Open SENTINEL Cockpit
                <ArrowRight className="h-4 w-4" />
              </Button>
              <a
                href="https://github.com/sabarishyuvasri8-del/IG"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-apple-fill2 px-5 text-[14px] font-semibold text-apple-accentText transition-colors hover:bg-apple-fill"
              >
                <GitBranch className="h-4 w-4" />
                View on GitHub
              </a>
            </div>
          </div>
        </section>

        <footer className="border-t border-apple-separator py-8 text-center text-[12.5px] text-apple-label2">
          <div className="mx-auto max-w-6xl px-4 flex flex-wrap items-center justify-between gap-2">
            <span>SENTINEL — Autonomous Engineering Risk Intelligence</span>
            <span className="font-mono">Release 2.8.0 · Apple HIG &amp; Liquid Glass</span>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
};

export default LandingPage;
