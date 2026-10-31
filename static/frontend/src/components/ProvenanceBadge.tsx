import React from 'react';
import { DataSource } from '../types';

export const ProvenanceBadge: React.FC<{ source: DataSource }> = ({ source }) => {
  const getStyle = () => {
    switch (source) {
      case 'JIRA_REST':
        return 'text-blue-400 bg-blue-500/10 border-blue-500/20';
      case 'CONFLUENCE_REST':
        return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
      case 'BITBUCKET_REST':
        return 'text-purple-400 bg-purple-500/10 border-purple-500/20';
      case 'TEAMWORK_GRAPH_API':
        return 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30';
      case 'SYNTHESIZED_LOCAL_RELATIONSHIP':
        return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
      case 'LOCAL_SANDBOX_MOCK':
      default:
        return 'text-slate-400 bg-slate-500/10 border-slate-500/20';
    }
  };

  const getLabel = () => {
    switch (source) {
      case 'JIRA_REST':
        return 'Jira REST';
      case 'CONFLUENCE_REST':
        return 'Confluence';
      case 'BITBUCKET_REST':
        return 'Bitbucket';
      case 'TEAMWORK_GRAPH_API':
        return 'Teamwork Graph';
      case 'SYNTHESIZED_LOCAL_RELATIONSHIP':
        return 'Synthesized Link';
      case 'LOCAL_SANDBOX_MOCK':
        return 'Mock Sandbox';
      default:
        return source;
    }
  };

  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-mono border ${getStyle()}`}>
      {getLabel()}
    </span>
  );
};

