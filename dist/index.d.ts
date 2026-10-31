export declare const handler: (payload: {
    call: {
        functionKey: string;
        payload?: unknown;
        jobId?: string;
    };
    context: import("@forge/resolver/shared").Context;
}, backendRuntimePayload?: Record<string, any>) => Promise<unknown>;
