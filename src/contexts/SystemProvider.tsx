/**
 * System Context
 * 系统上下文
 *
 * Provides system health status throughout the app
 * 在整个应用中提供系统健康状态
 */

import { SystemContext, type SystemContextType, type SystemHealthData } from './SystemContext';
import { useRef, useState, useEffect, useCallback, ReactNode } from 'react';
import { resolveApiBaseUrl } from '@/lib/api-base';

// Default health data
const defaultHealthData: SystemHealthData = {
  status: 'checking',
  timestamp: null,
  uptime: null,
  checks: null,
  lastChecked: null,
  error: null,
};

// Health check interval (default: 5 minutes)
const DEFAULT_HEALTH_CHECK_INTERVAL = 5 * 60 * 1000;

// Match the main API client behavior:
// - local dev can point to an explicit VITE_API_URL
// - production single-service deployments should use same-origin /api
const API_BASE_URL = resolveApiBaseUrl(import.meta.env.VITE_API_URL);

async function fetchHealth(): Promise<SystemHealthData> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);
  try {
    // Use a simple fetch with timeout for health check
    // Using fetch directly to avoid auth token requirement
    const response = await fetch(`${API_BASE_URL}/api/health`, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Health check failed with status ${response.status}`);
    }

    const data = await response.json();

    if (data.success && data.data) {
      return {
        status: data.data.status,
        timestamp: data.data.timestamp,
        uptime: data.data.uptime,
        checks: data.data.checks,
        lastChecked: new Date(),
        error: null,
      };
    } else {
      throw new Error(data.error?.message || 'Health check returned unsuccessful');
    }
  } catch (error) {
    const isOffline =
      !navigator.onLine ||
      (error instanceof Error && (
        error.name === 'AbortError' ||
        error.message.includes('Failed to fetch') ||
        error.message.includes('NetworkError')
      ));

    console.warn('[SystemContext] Health check failed:', error);

    return {
      status: isOffline ? 'offline' : 'unhealthy',
      timestamp: null,
      uptime: null,
      checks: null,
      lastChecked: new Date(),
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

export function SystemProvider({ children }: { children: ReactNode }) {
  const [healthData, setHealthData] = useState<SystemHealthData>(defaultHealthData);
  const [isChecking, setIsChecking] = useState(true);
  const checking = useRef(false);
  const [periodicCheckId, setPeriodicCheckId] = useState<ReturnType<typeof setInterval> | null>(null);

  /**
   * Check system health
   * 检查系统健康状态
   */
  const requestHealth = useCallback(async () => {
    // Skip if already checking
    if (checking.current) return;
    checking.current = true;

    const data = await fetchHealth();
    checking.current = false;
    setHealthData(data);
    setIsChecking(false);
  }, []);

  const checkHealth = useCallback(() => {
    setIsChecking(true);
    return requestHealth();
  }, [requestHealth]);

  /**
   * Start periodic health check
   * 启动定期健康检查
   */
  const startPeriodicCheck = useCallback((intervalMs = DEFAULT_HEALTH_CHECK_INTERVAL) => {
    // Stop existing periodic check
    if (periodicCheckId) {
      clearInterval(periodicCheckId);
    }

    // Start new periodic check
    const id = setInterval(checkHealth, intervalMs);
    setPeriodicCheckId(id);
  }, [checkHealth, periodicCheckId]);

  /**
   * Stop periodic health check
   * 停止定期健康检查
   */
  const stopPeriodicCheck = useCallback(() => {
    if (periodicCheckId) {
      clearInterval(periodicCheckId);
      setPeriodicCheckId(null);
    }
  }, [periodicCheckId]);

  // Check health on mount
  useEffect(() => {
    void requestHealth();
  }, [requestHealth]);

  // Listen for online/offline events
  useEffect(() => {
    const handleOnline = () => {
      console.info('[SystemContext] Network connection restored, checking health...');
      checkHealth();
    };

    const handleOffline = () => {
      console.warn('[SystemContext] Network connection lost');
      setHealthData(prev => ({
        ...prev,
        status: 'offline',
        error: 'No network connection',
      }));
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [checkHealth]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (periodicCheckId) {
        clearInterval(periodicCheckId);
      }
    };
  }, [periodicCheckId]);

  // Compute derived values
  const isSystemHealthy = healthData.status === 'healthy';

  const value: SystemContextType = {
    isSystemHealthy,
    healthStatus: healthData.status,
    healthData,
    isChecking,
    checkHealth,
    startPeriodicCheck,
    stopPeriodicCheck,
  };

  return (
    <SystemContext.Provider value={value}>
      {children}
    </SystemContext.Provider>
  );
}
