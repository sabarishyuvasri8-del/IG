export interface AuditLogEntry {
    id: string;
    actionId: string;
    actionType: string;
    targetKey: string;
    executedBy: string;
    executedAt: string;
    status: 'SUCCESS' | 'FAILED';
    details?: string;
}
export declare class StorageService {
    private isLiveEnvironment;
    private memoryAuditLogs;
    recordActionAudit(entry: AuditLogEntry): Promise<void>;
    getAuditLogs(): Promise<AuditLogEntry[]>;
}
export declare const storageService: StorageService;
