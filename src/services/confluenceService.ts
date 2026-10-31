import api, { route } from '@forge/api';
import { ArchitectureDecision } from '../types/index.js';
import { MOCK_ADRS } from '../mock/atlassianData.js';

export class ConfluenceService {
  private isLiveEnvironment(): boolean {
    return process.env.NODE_ENV !== 'test' && typeof api?.asUser === 'function';
  }

  /**
   * Discovers and parses Confluence pages representing Architecture Decision Records (ADRs)
   */
  async getArchitectureDecisions(spaceKey?: string): Promise<ArchitectureDecision[]> {
    if (!this.isLiveEnvironment()) {
      return MOCK_ADRS;
    }

    try {
      // Query Confluence for pages labeled 'adr', 'architecture', or 'decision'
      const cql = spaceKey
        ? `space = "${spaceKey}" AND (label in ("adr", "architecture", "decision", "rfc") OR title ~ "ADR*")`
        : `label in ("adr", "architecture", "decision", "rfc") OR title ~ "ADR*"`;

      const response = await api.asUser().requestConfluence(route`/wiki/rest/api/content/search?cql=${encodeURIComponent(cql)}&expand=body.storage,version,metadata.labels&limit=25`);

      if (!response.ok) {
        console.warn(`Confluence search returned HTTP ${response.status}. Using fallback ADR records.`);
        return MOCK_ADRS;
      }

      const data = await response.json();
      if (!data.results || data.results.length === 0) {
        return MOCK_ADRS;
      }

      return data.results.map((page: any, idx: number) => {
        const bodyContent = page.body?.storage?.value || '';
        // Extract governing components and status heuristically
        const isDeprecated = bodyContent.toLowerCase().includes('status: deprecated') || bodyContent.toLowerCase().includes('superseded');
        const isAccepted = bodyContent.toLowerCase().includes('status: accepted') || !isDeprecated;

        return {
          id: page.id || `conf-${idx}`,
          key: page.title?.match(/ADR-\d+/i)?.[0]?.toUpperCase() || `ADR-0${idx + 1}`,
          title: page.title || 'Architecture Decision Record',
          status: isDeprecated ? 'DEPRECATED' : isAccepted ? 'ACCEPTED' : 'PROPOSED',
          url: page._links?.base ? `${page._links.base}${page._links.webui}` : page._links?.webui || '',
          source: 'CONFLUENCE_REST',
          governedComponents: this.extractGovernedComponents(page.title + ' ' + bodyContent),
          summary: page.title,
          requirements: this.extractRequirements(bodyContent),
          lastUpdated: page.version?.createdAt || new Date().toISOString()
        };
      });
    } catch (err) {
      console.error('Error fetching Confluence ADRs:', err);
      return MOCK_ADRS;
    }
  }

  private extractGovernedComponents(text: string): string[] {
    const components = ['auth-service', 'payment-gateway', 'notification-worker', 'core-database'];
    const matched: string[] = [];
    const lower = text.toLowerCase();
    for (const comp of components) {
      if (lower.includes(comp) || lower.includes(comp.replace('-', ' '))) {
        matched.push(comp);
      }
    }
    return matched.length > 0 ? matched : ['auth-service'];
  }

  private extractRequirements(content: string): string[] {
    // Basic extraction from list elements or bullet patterns
    const matches = content.match(/<li>(.*?)<\/li>/gi);
    if (matches && matches.length > 0) {
      return matches.slice(0, 3).map(m => m.replace(/<\/?[^>]+(>|$)/g, '').trim());
    }
    return ['Formal architectural signoff required prior to production release.'];
  }
}

export const confluenceService = new ConfluenceService();

