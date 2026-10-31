"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.confluenceService = exports.ConfluenceService = void 0;
const api_1 = __importStar(require("@forge/api"));
const atlassianData_js_1 = require("../mock/atlassianData.js");
class ConfluenceService {
    isLiveEnvironment() {
        return process.env.NODE_ENV !== 'test' && typeof api_1.default?.asUser === 'function';
    }
    /**
     * Discovers and parses Confluence pages representing Architecture Decision Records (ADRs)
     */
    async getArchitectureDecisions(spaceKey) {
        if (!this.isLiveEnvironment()) {
            return atlassianData_js_1.MOCK_ADRS;
        }
        try {
            // Query Confluence for pages labeled 'adr', 'architecture', or 'decision'
            const cql = spaceKey
                ? `space = "${spaceKey}" AND (label in ("adr", "architecture", "decision", "rfc") OR title ~ "ADR*")`
                : `label in ("adr", "architecture", "decision", "rfc") OR title ~ "ADR*"`;
            const response = await api_1.default.asUser().requestConfluence((0, api_1.route) `/wiki/rest/api/content/search?cql=${encodeURIComponent(cql)}&expand=body.storage,version,metadata.labels&limit=25`);
            if (!response.ok) {
                console.warn(`Confluence search returned HTTP ${response.status}. Using fallback ADR records.`);
                return atlassianData_js_1.MOCK_ADRS;
            }
            const data = await response.json();
            if (!data.results || data.results.length === 0) {
                return atlassianData_js_1.MOCK_ADRS;
            }
            return data.results.map((page, idx) => {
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
        }
        catch (err) {
            console.error('Error fetching Confluence ADRs:', err);
            return atlassianData_js_1.MOCK_ADRS;
        }
    }
    extractGovernedComponents(text) {
        const components = ['auth-service', 'payment-gateway', 'notification-worker', 'core-database'];
        const matched = [];
        const lower = text.toLowerCase();
        for (const comp of components) {
            if (lower.includes(comp) || lower.includes(comp.replace('-', ' '))) {
                matched.push(comp);
            }
        }
        return matched.length > 0 ? matched : ['auth-service'];
    }
    extractRequirements(content) {
        // Basic extraction from list elements or bullet patterns
        const matches = content.match(/<li>(.*?)<\/li>/gi);
        if (matches && matches.length > 0) {
            return matches.slice(0, 3).map(m => m.replace(/<\/?[^>]+(>|$)/g, '').trim());
        }
        return ['Formal architectural signoff required prior to production release.'];
    }
}
exports.ConfluenceService = ConfluenceService;
exports.confluenceService = new ConfluenceService();
