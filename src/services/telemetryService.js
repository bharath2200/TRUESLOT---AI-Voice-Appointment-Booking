const ERROR_LOGS_KEY = 'trueslot_error_logs';
const ANALYTICS_KEY = 'trueslot_website_analytics';
const MAX_ERROR_LOGS = 150;

let initialized = false;
let sessionStartTime = Date.now();
const listeners = new Set();

let notifyScheduled = false;

function notifyListeners() {
  if (notifyScheduled) return;
  notifyScheduled = true;
  setTimeout(() => {
    notifyScheduled = false;
    listeners.forEach((cb) => {
      try {
        cb();
      } catch {
        // Ignore subscriber errors
      }
    });
  }, 0);
}

export function subscribeTelemetry(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getErrorLogs() {
  try {
    const saved = localStorage.getItem(ERROR_LOGS_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

function saveErrorLogs(logs) {
  try {
    localStorage.setItem(ERROR_LOGS_KEY, JSON.stringify(logs.slice(0, MAX_ERROR_LOGS)));
  } catch {
    // Storage quota exceeded or unavailable
  }
}

export function clearErrorLogs() {
  try {
    localStorage.setItem(ERROR_LOGS_KEY, JSON.stringify([]));
  } catch {
    // ignore
  }
  notifyListeners();
}

function formatArgs(args) {
  return args
    .map((arg) => {
      if (arg instanceof Error) {
        return `${arg.name}: ${arg.message}`;
      }
      if (typeof arg === 'object' && arg !== null) {
        try {
          return JSON.stringify(arg);
        } catch {
          return String(arg);
        }
      }
      return String(arg);
    })
    .join(' ');
}

export function recordErrorLog({ level = 'error', message, source = '', stack = '', route = '' }) {
  if (!message) return;
  const entry = {
    id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    level, // 'error' | 'rejection' | 'warn'
    message: String(message).slice(0, 800),
    source: String(source || ''),
    stack: String(stack || '').slice(0, 2000),
    route: route || (typeof window !== 'undefined' ? window.location.pathname : '/'),
    timestamp: new Date().toISOString(),
  };

  const current = getErrorLogs();
  const next = [entry, ...current].slice(0, MAX_ERROR_LOGS);
  saveErrorLogs(next);
  notifyListeners();
}

export function getWebsiteAnalytics() {
  try {
    const saved = localStorage.getItem(ANALYTICS_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch {
    // fallback
  }
  return {
    totalViews: 0,
    sessionViews: 0,
    routeCounts: {},
    lastRoute: '/',
    lastVisitedAt: null,
    sessionStartedAt: new Date(sessionStartTime).toISOString(),
  };
}

export function recordPageView(pathname = '/') {
  const cleanPath = pathname || '/';
  const current = getWebsiteAnalytics();
  const next = {
    totalViews: (current.totalViews || 0) + 1,
    sessionViews: (current.sessionViews || 0) + 1,
    routeCounts: {
      ...(current.routeCounts || {}),
      [cleanPath]: ((current.routeCounts && current.routeCounts[cleanPath]) || 0) + 1,
    },
    lastRoute: cleanPath,
    lastVisitedAt: new Date().toISOString(),
    sessionStartedAt: current.sessionStartedAt || new Date(sessionStartTime).toISOString(),
  };

  try {
    localStorage.setItem(ANALYTICS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  notifyListeners();
}

export function resetWebsiteAnalytics() {
  sessionStartTime = Date.now();
  const fresh = {
    totalViews: 0,
    sessionViews: 0,
    routeCounts: {},
    lastRoute: typeof window !== 'undefined' ? window.location.pathname : '/',
    lastVisitedAt: null,
    sessionStartedAt: new Date(sessionStartTime).toISOString(),
  };
  try {
    localStorage.setItem(ANALYTICS_KEY, JSON.stringify(fresh));
  } catch {
    // ignore
  }
  notifyListeners();
}

export function getPerformanceSnapshot() {
  if (typeof window === 'undefined' || !window.performance) {
    return {
      pageLoadMs: null,
      domInteractiveMs: null,
      ttfbMs: null,
      fcpMs: null,
      resourceCount: 0,
      totalTransferKb: 0,
      jsHeapUsedMb: null,
      jsHeapLimitMb: null,
      online: true,
      networkType: 'unknown',
      downlinkMbps: null,
      rttMs: null,
      viewport: 'unknown',
      userAgent: '',
      uptimeSeconds: 0,
    };
  }

  const navEntries = window.performance.getEntriesByType('navigation');
  const nav = navEntries && navEntries.length > 0 ? navEntries[0] : null;
  const paintEntries = window.performance.getEntriesByType('paint') || [];
  const fcpEntry = paintEntries.find((e) => e.name === 'first-contentful-paint');
  const resources = window.performance.getEntriesByType('resource') || [];

  const totalBytes = resources.reduce((sum, r) => sum + (Number(r.transferSize) || 0), 0);
  const pageLoadRaw = nav ? (nav.loadEventEnd > 0 ? nav.loadEventEnd - nav.startTime : nav.domComplete - nav.startTime) : 0;
  const domIntRaw = nav ? nav.domInteractive - nav.startTime : 0;
  const ttfbRaw = nav ? nav.responseStart - nav.requestStart : 0;

  const mem = window.performance.memory;
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;

  return {
    pageLoadMs: pageLoadRaw > 0 ? Math.round(pageLoadRaw) : null,
    domInteractiveMs: domIntRaw > 0 ? Math.round(domIntRaw) : null,
    ttfbMs: ttfbRaw >= 0 && nav ? Math.round(ttfbRaw) : null,
    fcpMs: fcpEntry ? Math.round(fcpEntry.startTime) : null,
    resourceCount: resources.length,
    totalTransferKb: Math.round((totalBytes / 1024) * 10) / 10,
    jsHeapUsedMb: mem ? Math.round((mem.usedJSHeapSize / (1024 * 1024)) * 10) / 10 : null,
    jsHeapLimitMb: mem ? Math.round((mem.jsHeapSizeLimit / (1024 * 1024)) * 10) / 10 : null,
    online: navigator.onLine,
    networkType: conn?.effectiveType || 'unknown',
    downlinkMbps: conn?.downlink ?? null,
    rttMs: conn?.rtt ?? null,
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    userAgent: navigator.userAgent || '',
    uptimeSeconds: Math.max(0, Math.floor((Date.now() - sessionStartTime) / 1000)),
  };
}

export function initTelemetry() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  sessionStartTime = Date.now();

  // Reset sessionViews counter on fresh page load while preserving totalViews
  try {
    const existing = getWebsiteAnalytics();
    localStorage.setItem(
      ANALYTICS_KEY,
      JSON.stringify({
        ...existing,
        sessionViews: 0,
        sessionStartedAt: new Date(sessionStartTime).toISOString(),
      })
    );
  } catch {
    // ignore
  }

  window.addEventListener('error', (event) => {
    const msg = event?.message || 'Uncaught runtime error';
    const src = event?.filename ? `${event.filename}:${event.lineno || 0}:${event.colno || 0}` : '';
    const stack = event?.error?.stack || '';
    recordErrorLog({ level: 'error', message: msg, source: src, stack });
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event?.reason;
    const msg = reason instanceof Error ? `${reason.name}: ${reason.message}` : String(reason || 'Unhandled promise rejection');
    const stack = reason instanceof Error ? reason.stack || '' : '';
    recordErrorLog({ level: 'rejection', message: msg, stack });
  });

  const originalError = console.error.bind(console);
  console.error = (...args) => {
    try {
      const firstErr = args.find((a) => a instanceof Error);
      recordErrorLog({
        level: 'error',
        message: formatArgs(args),
        stack: firstErr?.stack || '',
      });
    } catch {
      // never break logging
    }
    originalError(...args);
  };

  const originalWarn = console.warn.bind(console);
  console.warn = (...args) => {
    try {
      recordErrorLog({
        level: 'warn',
        message: formatArgs(args),
      });
    } catch {
      // never break logging
    }
    originalWarn(...args);
  };
}
