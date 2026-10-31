"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.storageService = exports.StorageService = void 0;
const api_1 = require("@forge/api");
class StorageService {
    isLiveEnvironment() {
        return process.env.NODE_ENV !== 'test' && typeof api_1.storage?.get === 'function';
    }
    memoryAuditLogs = [
        {
            id: 'audit-1',
            actionId: 'init-001',
            actionType: 'SYSTEM_INITIALIZATION',
            targetKey: 'SENTINEL_CORE',
            executedBy: 'System',
            executedAt: new Date(Date.now() - 3600000).toISOString(),
            status: 'SUCCESS',
            details: 'SENTINEL Risk Intelligence platform initialized.'
        }
    ];
    async recordActionAudit(entry) {
        if (!this.isLiveEnvironment()) {
            this.memoryAuditLogs.unshift(entry);
            return;
        }
        try {
            const logs = (await api_1.storage.get('sentinel_audit_logs')) || [];
            logs.unshift(entry);
            // Keep most recent 100 entries to observe Forge storage bounds
            await api_1.storage.set('sentinel_audit_logs', logs.slice(0, 100));
        }
        catch (err) {
            console.error('Error writing audit log to Forge storage:', err);
            this.memoryAuditLogs.unshift(entry);
        }
    }
    async getAuditLogs() {
        if (!this.isLiveEnvironment()) {
            return this.memoryAuditLogs;
        }
        try {
            const logs = await api_1.storage.get('sentinel_audit_logs');
            return logs || this.memoryAuditLogs;
        }
        catch (err) {
            console.error('Error reading audit logs from Forge storage:', err);
            return this.memoryAuditLogs;
        }
    }
}
exports.StorageService = StorageService;
exports.storageService = new StorageService();
