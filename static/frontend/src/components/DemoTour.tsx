import React, { useState, useEffect } from 'react';
import {
  Compass,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  X,
  Sparkles,
  CheckCircle2,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';
import { DemoStep } from '../types';
import { ScreenId } from './Sidebar';

interface DemoTourProps {
  currentScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  onClose: () => void;
}

export const DEMO_STEPS: DemoStep[] = [
  {
    id: 1,
    title: 'Command Center',
    screen: 'command-center',
    subtitle: 'Step 1: Elevated Release Risk Detection',
    narrative: 'SENTINEL aggregates Jira, Confluence, and Git activity to identify an elevated risk gate for Release 2.8.0. Notice the 42/100 Readiness Score and 4 confirmed blockers.',
    actionHint: 'Click into Release Guardian or Risk Explorer to investigate why deployment is gated.'
  },
  {
    id: 2,
    title: 'Risk Explorer',
    screen: 'risk-explorer',
    subtitle: 'Step 2: Multi-Factor Risk Investigation',
    narrative: 'Inspect critical blocker AUTH-104 which blocks payment processing in PAY-209. Filter by severity, explore the 2D Risk Matrix, and review direct Jira provenance.',
    actionHint: 'Select the AUTH-104 risk card to inspect linked Jira issues and blast radius.'
  },
  {
    id: 3,
    title: 'Dependency Map',
    screen: 'dependency-map',
    subtitle: 'Step 3: Graph Visualization & Cycle Detection',
    narrative: 'Explore the live SVG dependency topology. SENTINEL maps relationships between releases, Jira issues, unowned components, and ADRs with automated cycle detection.',
    actionHint: 'Drag nodes on the canvas, toggle "Highlight Blocker Chain", or switch layout modes.'
  },
  {
    id: 4,
    title: 'Decision Intelligence',
    screen: 'decision-intel',
    subtitle: 'Step 4: ADR Policy Violation Detection',
    narrative: 'SENTINEL indexes Confluence architecture decisions and flags when code drifts from architecture. ADR-014 requires InfoSec dual-review for OAuth tokens, violated by PR #42.',
    actionHint: 'Review the ADR-014 card and see the side-by-side rule vs violating PR drift.'
  },
  {
    id: 5,
    title: 'AI Investigator',
    screen: 'ai-investigator',
    subtitle: 'Step 5: Grounded Rovo AI Reasoning',
    narrative: 'Ask engineering questions with 4-tier structured reasoning: Facts, Conclusions, Assumptions, and Actionable Recommendations with active prompt-injection defense.',
    actionHint: 'Click any suggested query like "Can we safely release version 2.8.0 right now?".'
  },
  {
    id: 6,
    title: 'Release Guardian',
    screen: 'release-guardian',
    subtitle: 'Step 6: "What Happens If We Deploy Now?" Simulator',
    narrative: 'The hackathon signature feature. Run release readiness simulations and toggle the interactive "What-If Risk Sandbox" to see the score jump from 42 to 94 in real time!',
    actionHint: 'Check the mitigation boxes in the What-If Sandbox to resolve AUTH-104 and ADR-014.'
  },
  {
    id: 7,
    title: 'Action Center',
    screen: 'action-center',
    subtitle: 'Step 7: Human-in-the-Loop Governance',
    narrative: 'Zero autonomous writes. AI suggestions are staged for human authorization. Managers review scope, reason, and evidence before executing approved Jira tickets.',
    actionHint: 'Click "Authorize & Execute" on a staged mitigation to test write execution.'
  },
  {
    id: 8,
    title: 'Audit & Integration Diagnostics',
    screen: 'settings',
    subtitle: 'Step 8: Verifiable Audit Trail & Health Self-Test',
    narrative: 'Every executed action is recorded in immutable Forge key-value storage. View real-time connection telemetry across Jira, Confluence, Teamwork Graph, and Rovo.',
    actionHint: 'Click "Run Diagnostic Self-Test" to test live ping latency against all 5 services.'
  }
];

export const DemoTour: React.FC<DemoTourProps> = ({
  currentScreen,
  onNavigate,
  onClose
}) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);

  const step = DEMO_STEPS[currentStepIndex];

  // Auto-play effect
  useEffect(() => {
    let timer: any;
    if (isAutoPlaying) {
      timer = setInterval(() => {
        setCurrentStepIndex(prev => {
          const next = (prev + 1) % DEMO_STEPS.length;
          onNavigate(DEMO_STEPS[next].screen);
          return next;
        });
      }, 7000);
    }
    return () => clearInterval(timer);
  }, [isAutoPlaying, onNavigate]);

  const goToStep = (index: number) => {
    setCurrentStepIndex(index);
    onNavigate(DEMO_STEPS[index].screen);
  };

  const handleNext = () => {
    if (currentStepIndex < DEMO_STEPS.length - 1) {
      goToStep(currentStepIndex + 1);
    } else {
      goToStep(0);
    }
  };

  const handlePrev = () => {
    if (currentStepIndex > 0) {
      goToStep(currentStepIndex - 1);
    }
  };

  return (
    <div className="bg-gradient-to-r from-slate-950 via-sentinel-900 to-cyan-950/70 border-b border-cyan-500/30 px-6 py-3 shadow-2xl relative z-40 transition-all duration-300">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Left: Step Info & Narrative */}
        <div className="flex items-center gap-3.5 flex-1 min-w-[320px]">
          <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center shrink-0">
            <Compass className="w-5 h-5 text-cyan-400 animate-spin-slow" />
          </div>
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400 bg-cyan-950/80 px-2 py-0.5 rounded border border-cyan-500/30">
                Step {step.id} of {DEMO_STEPS.length}
              </span>
              <span className="text-xs font-bold text-slate-100 truncate">
                {step.subtitle}
              </span>
            </div>
            <p className="text-[11px] text-slate-300 line-clamp-1 max-w-3xl">
              {step.narrative}
            </p>
          </div>
        </div>

        {/* Center: Step Pills */}
        <div className="hidden xl:flex items-center gap-1.5">
          {DEMO_STEPS.map((s, idx) => (
            <button
              key={s.id}
              onClick={() => goToStep(idx)}
              className={`h-1.5 rounded-full transition-all ${
                idx === currentStepIndex
                  ? 'w-7 bg-cyan-400 shadow-sm shadow-cyan-400/50'
                  : 'w-2 bg-slate-700 hover:bg-slate-500'
              }`}
              title={`Step ${s.id}: ${s.title}`}
            />
          ))}
        </div>

        {/* Right: Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setIsAutoPlaying(!isAutoPlaying)}
            className={`h-8 flex items-center gap-1.5 px-2.5 rounded-lg text-[11px] font-mono font-semibold border transition-colors ${
              isAutoPlaying
                ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300'
                : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
            }`}
            title={isAutoPlaying ? 'Pause Auto-Play' : 'Auto-Play Storyline'}
          >
            {isAutoPlaying ? <Pause className="w-3 h-3 text-cyan-400" /> : <Play className="w-3 h-3" />}
            {isAutoPlaying ? 'Playing' : 'Auto-Tour'}
          </button>

          <button
            onClick={handlePrev}
            disabled={currentStepIndex === 0}
            className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-slate-300 border border-slate-700 transition-colors"
            title="Previous Step"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            onClick={handleNext}
            className="h-8 flex items-center gap-1 px-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-md shadow-cyan-500/20 transition-all"
            title="Next Step"
          >
            Next
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          <div className="h-4 w-px bg-slate-800 mx-0.5" />

          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800/80 transition-colors"
            title="Exit Demo Tour"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

