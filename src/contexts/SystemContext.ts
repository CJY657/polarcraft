import { createContext, useContext } from 'react';

export type HealthStatus = 'healthy' | 'unhealthy' | 'checking' | 'offline';

export interface SystemHealthData {
  status: HealthStatus;
  timestamp: string | null;
  uptime: number | null;
  checks: {
    database: { status: 'up' | 'down'; latency?: number };
    server: { status: 'up' };
    uploads?: {
      status: 'up' | 'down';
      writable: boolean;
      path: string;
      error?: string;
    };
  } | null;
  lastChecked: Date | null;
  error: string | null;
}

export interface SystemContextType {
  // Health status
  isSystemHealthy: boolean;
  healthStatus: HealthStatus;
  healthData: SystemHealthData;

  // Loading states
  isChecking: boolean;

  // Actions
  checkHealth: () => Promise<void>;
  startPeriodicCheck: (intervalMs?: number) => void;
  stopPeriodicCheck: () => void;
}

// =====================================================
// Context Definition / 上下文定义
// =====================================================

export const SystemContext = createContext<SystemContextType | undefined>(undefined);

// =====================================================
// Hook / 钩子
// =====================================================

/**
 * Hook to use the system context
 * 使用系统上下文的钩子
 */
export function useSystem() {
  const context = useContext(SystemContext);
  if (context === undefined) {
    throw new Error('useSystem must be used within a SystemProvider');
  }
  return context;
}
