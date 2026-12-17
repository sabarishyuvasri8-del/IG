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
    narrative: 'Inspect critical blocker AUTH-104 which blocks payment processing in PAY-209. Filter by severity and classification, and review direct Jira provenance for every fact.',
    actionHint: 'Select a risk card to inspect its evidence chain, then stage a mitigation action.'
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
    narrative: 'The signature feature. Run a gate analysis on any release to get an explainable 0-100 readiness score with a full deduction ledger.',
    actionHint: 'Run the gate analysis, then stage a mitigation for a confirmed blocker.'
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
    narrative: 'Every executed action is recorded in the audit trail. View connection status across Jira, Confluence, Bitbucket, Teamwork Graph, and the Rovo agent.',
    actionHint: 'Run full diagnostics, then toggle Sandbox mode to compare live vs simulated data.'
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
    <div className="apple-glass-bar border-b border-apple-separator px-4 sm:px-6 py-3 relative z-20">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 flex-1 min-w-[280px]">
          <div className="w-9 h-9 rounded-[10px] bg-[#007aff]/12 flex items-center justify-center shrink-0">
            <Compass className="w-5 h-5 text-apple-accentText" />
          </div>
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-apple-accentText bg-[#007aff]/12 px-2 py-0.5 rounded-full">
                Step {step.id} of {DEMO_STEPS.length}
              </span>
              <span className="text-[13px] font-semibold text-apple-label truncate">
                {step.subtitle}
              </span>
            </div>
            <p className="text-[12px] text-apple-label2 line-clamp-1 max-w-3xl">
              {step.narrative}
            </p>
          </div>
        </div>

        <div className="hidden xl:flex items-center gap-1.5">
          {DEMO_STEPS.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => goToStep(idx)}
              className={`h-1.5 rounded-full transition-all ${
                idx === currentStepIndex
                  ? 'w-7 bg-apple-accentFill'
                  : 'w-2 bg-apple-fill hover:bg-apple-label3'
              }`}
              title={`Step ${s.id}: ${s.title}`}
              aria-label={`Step ${s.id}: ${s.title}`}
            />
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsAutoPlaying(!isAutoPlaying)}
            className={`h-8 flex items-center gap-1.5 px-3 rounded-full text-[12px] font-semibold transition-colors ${
              isAutoPlaying
                ? 'bg-apple-accentFill text-white'
                : 'bg-apple-fill2 text-apple-label2 hover:text-apple-label'
            }`}
            title={isAutoPlaying ? 'Pause Auto-Play' : 'Auto-Play Storyline'}
          >
            {isAutoPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            {isAutoPlaying ? 'Playing' : 'Auto-Tour'}
          </button>

          <button
            type="button"
            onClick={handlePrev}
            disabled={currentStepIndex === 0}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-apple-fill2 hover:bg-apple-fill disabled:opacity-40 disabled:cursor-not-allowed text-apple-label transition-colors"
            title="Previous Step"
            aria-label="Previous Step"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="h-8 flex items-center gap-1 px-3.5 rounded-full bg-apple-accentFill hover:opacity-95 text-white font-semibold text-[12.5px] transition-all"
            title="Next Step"
          >
            Next
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full text-apple-label2 hover:text-apple-label hover:bg-apple-fill2 transition-colors"
            title="Exit Demo Tour"
            aria-label="Exit Demo Tour"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

