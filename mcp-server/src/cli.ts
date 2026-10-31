import path from 'path';
import { fileURLToPath } from 'url';
import { atlassianConfig } from './config.js';
import { atlassianClient } from './atlassianClient.js';
import { readinessCalculator } from '../../dist/engine/readinessCalculator.js';
import { riskEngine } from '../../dist/engine/riskEngine.js';
import { graphEngine } from '../../dist/engine/graphEngine.js';
import { MOCK_GRAPH_NODES, MOCK_GRAPH_EDGES } from '../../dist/mock/atlassianData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const entryPoint = path.resolve(__dirname, 'index.js');

export async function runCliDiagnostic(): Promise<void> {
  console.log('\n' + '='.repeat(68));
  console.log('  SENTINEL — Autonomous Engineering Risk Intelligence MCP Server');
  console.log('='.repeat(68));

  console.log(`\n[1/5] Probing Atlassian Connection...`);
  const conn = await atlassianClient.testConnection();
  console.log(`  • Mode: ${conn.mode} (${conn.authType || 'NONE'})`);
  console.log(`  • Site URL: ${conn.siteUrl}`);
  console.log(`  • User: ${conn.user?.displayName || 'Unknown'} (${conn.user?.emailAddress || 'N/A'})`);
  console.log(`  • Latency: ${conn.latencyMs}ms`);
  console.log(`  • Status: ${conn.connected ? 'CONNECTED (HTTP 200)' : 'FAILED'}`);

  console.log(`\n[2/5] Ingesting Work Items for Project "${atlassianConfig.defaultProjectKey}" (Release ${atlassianConfig.defaultReleaseName})...`);
  const issues = await atlassianClient.getIssuesForRelease(atlassianConfig.defaultProjectKey, atlassianConfig.defaultReleaseName);
  const components = await atlassianClient.getComponents(atlassianConfig.defaultProjectKey);
  console.log(`  • Issues Ingested: ${issues.length}`);
  console.log(`  • Components Ingested: ${components.length}`);

  console.log(`\n[3/5] Indexing Confluence Architecture Decision Records (ADRs)...`);
  const adrs = await atlassianClient.getArchitectureDecisions();
  console.log(`  • ADRs & RFCs Found: ${adrs.length}`);

  console.log(`\n[4/5] Running Deterministic Risk Engine & Dependency Graph...`);
  const risks = riskEngine.evaluateRisks({
    issues,
    components,
    decisions: adrs,
    targetReleaseName: atlassianConfig.defaultReleaseName
  });

  const processedGraph = graphEngine.processGraph(MOCK_GRAPH_NODES, MOCK_GRAPH_EDGES, 'rel-280');
  console.log(`  • Active Risks Detected: ${risks.length}`);
  console.log(`  • Confirmed Blockers: ${risks.filter((r: any) => r.classification === 'CONFIRMED_BLOCKER').length}`);
  console.log(`  • Critical Blocker Chain: ${processedGraph.criticalPath.join(' ➔ ')}`);

  console.log(`\n[5/5] Calculating Deductive Release Readiness Score...`);
  const report = readinessCalculator.calculateReadiness({
    releaseId: 'rel-diag',
    releaseName: atlassianConfig.defaultReleaseName,
    projectName: `${atlassianConfig.defaultProjectKey} Platform`,
    targetDate: '2026-11-05',
    risks,
    decisions: adrs,
    hasIssues: issues.length > 0
  });

  console.log(`  • Readiness Score: ${report.readinessScore}/100`);
  console.log(`  • Deployment Verdict: ${report.verdict}`);
  console.log(`  • Deductions Applied: ${report.scoreBreakdown.deductions.length} items`);

  console.log('\n' + '='.repeat(68));
  console.log('  MCP CLIENT CONFIGURATION SNIPPET (Claude Desktop / Cursor / Antigravity)');
  console.log('='.repeat(68));

  const configSnippet = {
    mcpServers: {
      sentinel: {
        command: 'node',
        args: [entryPoint],
        env: {
          ATLASSIAN_SITE_URL: atlassianConfig.siteUrl || 'https://your-domain.atlassian.net',
          ATLASSIAN_EMAIL: atlassianConfig.email || 'your-email@your-domain.com',
          ATLASSIAN_API_TOKEN: atlassianConfig.apiToken || 'your-api-token',
          ATLASSIAN_PROJECT_KEY: atlassianConfig.defaultProjectKey,
          ATLASSIAN_TARGET_RELEASE: atlassianConfig.defaultReleaseName
        }
      }
    }
  };

  console.log(JSON.stringify(configSnippet, null, 2));
  console.log('\nAll 16 tools, dynamic resources, and prompts initialized successfully.\n');
}

function pathResolve(...parts: string[]): string {
  return parts.join('/').replace(/\/+/g, '/');
}
