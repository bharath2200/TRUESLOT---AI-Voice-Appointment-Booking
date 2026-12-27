import React, { useState, useEffect, useMemo } from 'react';
import {
  Activity,
  Gauge,
  AlertTriangle,
  XCircle,
  Copy,
  Check,
  Trash2,
  RefreshCw,
  Globe,
  Wifi,
  WifiOff,
  Search,
  BarChart3,
  Clock,
  HardDrive,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import {
  getErrorLogs,
  clearErrorLogs,
  getWebsiteAnalytics,
  resetWebsiteAnalytics,
  getPerformanceSnapshot,
  subscribeTelemetry,
} from '../services/telemetryService';

export default function WebsitePerformanceTab({
  appointments = [],
  doctors = [],
  hospitals = [],
  callLogs = [],
  hospitalStaff = [],
  firebaseStatus,
  firebaseError,
  outperoStatus,
}) {
  const [errorLogs, setErrorLogs] = useState(() => getErrorLogs());
  const [analytics, setAnalytics] = useState(() => getWebsiteAnalytics());
  const [perf, setPerf] = useState(() => getPerformanceSnapshot());
  const [logFilter, setLogFilter] = useState('all'); // 'all' | 'error' | 'rejection' | 'warn'
  const [logSearch, setLogSearch] = useState('');
  const [copiedAll, setCopiedAll] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    const sync = () => {
      setErrorLogs(getErrorLogs());
      setAnalytics(getWebsiteAnalytics());
      setPerf(getPerformanceSnapshot());
    };
    const unsub = subscribeTelemetry(sync);
    const interval = setInterval(() => {
      setPerf(getPerformanceSnapshot());
    }, 5000);

    return () => {
      unsub();
      clearInterval(interval);
    };
  }, []);

  const handleRefresh = () => {
    setErrorLogs(getErrorLogs());
    setAnalytics(getWebsiteAnalytics());
    setPerf(getPerformanceSnapshot());
  };

  // Error counts
  const logCounts = useMemo(() => {
    const errors = errorLogs.filter((l) => l.level === 'error').length;
    const rejections = errorLogs.filter((l) => l.level === 'rejection').length;
    const warns = errorLogs.filter((l) => l.level === 'warn').length;
    return { all: errorLogs.length, errors, rejections, warns };
  }, [errorLogs]);

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return errorLogs.filter((log) => {
      if (logFilter !== 'all' && log.level !== logFilter) return false;
      if (!q) return true;
      return (
        log.message?.toLowerCase().includes(q) ||
        log.route?.toLowerCase().includes(q) ||
        log.source?.toLowerCase().includes(q) ||
        log.stack?.toLowerCase().includes(q)
      );
    });
  }, [errorLogs, logFilter, logSearch]);

  // Route analytics sorted by hits
  const sortedRoutes = useMemo(() => {
    const entries = Object.entries(analytics.routeCounts || {});
    return entries.sort((a, b) => b[1] - a[1]);
  }, [analytics.routeCounts]);

  const maxRouteViews = useMemo(() => {
    return sortedRoutes.length > 0 ? Math.max(...sortedRoutes.map(([, c]) => c), 1) : 1;
  }, [sortedRoutes]);

  // Booking channel analytics
  const bookingStats = useMemo(() => {
    const webConfirm = appointments.filter(
      (a) => !a.bookingSource || a.bookingSource === 'website'
    ).length;
    const aiVoice = appointments.filter(
      (a) => a.bookingSource === 'ai_voice_booking' || a.bookingSource === 'inbound_ai_call'
    ).length;
    const walkIn = appointments.filter((a) => a.bookingSource === 'hospital_walkin').length;
    const confirmed = appointments.filter((a) => a.status === 'confirmed').length;
    const completed = appointments.filter((a) => a.status === 'completed').length;
    const cancelledOrExpired = appointments.filter((a) =>
      ['cancelled', 'declined', 'expired'].includes(a.status)
    ).length;

    return { webConfirm, aiVoice, walkIn, confirmed, completed, cancelledOrExpired };
  }, [appointments]);

  const buildCopyBundle = () => {
    const report = {
      generatedAt: new Date().toISOString(),
      service: 'TRUESLOT Website Diagnostics & Error Logs',
      performance: perf,
      cloudStatus: {
        firebaseStatus,
        firebaseError: firebaseError || null,
        outperoLive: Boolean(outperoStatus?.isLive),
      },
      websiteAnalytics: {
        totalViews: analytics.totalViews,
        sessionViews: analytics.sessionViews,
        routeCounts: analytics.routeCounts,
        bookingStats,
        collectionCounts: {
          hospitals: hospitals.length,
          doctors: doctors.length,
          appointments: appointments.length,
          callLogs: callLogs.length,
          hospitalStaff: hospitalStaff.length,
        },
      },
      errorLogsFilter: logFilter,
      errorLogsCount: filteredLogs.length,
      errorLogs: filteredLogs,
    };
    return JSON.stringify(report, null, 2);
  };

  const handleCopyAllLogs = async () => {
    try {
      await navigator.clipboard.writeText(buildCopyBundle());
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2500);
    } catch {
      // Clipboard blocked
    }
  };

  const handleCopySingleLog = async (log) => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(log, null, 2));
      setCopiedId(log.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-600" />
            Website Performance, Analytics &amp; Error Logs
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Live browser speed timings, route traffic analytics, booking funnel metrics, and captured runtime error logs.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleRefresh}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold text-xs flex items-center gap-1.5 shadow-2xs transition"
          >
            <RefreshCw className="w-3.5 h-3.5 text-emerald-600" />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleCopyAllLogs}
            className={`px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-sm transition ${
              copiedAll
                ? 'bg-emerald-600 text-white'
                : 'bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white'
            }`}
          >
            {copiedAll ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedAll ? 'Copied Logs!' : 'Copy Logs'}</span>
          </button>
        </div>
      </div>

      {/* 1. Performance KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <span>Page Load Speed</span>
            <Gauge className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 font-mono">
            {perf.pageLoadMs !== null ? `${perf.pageLoadMs} ms` : 'Live'}
          </p>
          <p className="text-[11px] text-slate-500">
            DOM Interactive: <strong className="text-slate-700 font-mono">{perf.domInteractiveMs ?? '-'} ms</strong>
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <span>First Paint (FCP)</span>
            <Clock className="w-4 h-4 text-teal-600" />
          </div>
          <p className="text-2xl font-extrabold text-teal-700 font-mono">
            {perf.fcpMs !== null ? `${perf.fcpMs} ms` : '-'}
          </p>
          <p className="text-[11px] text-slate-500">
            Server TTFB: <strong className="text-slate-700 font-mono">{perf.ttfbMs ?? '-'} ms</strong>
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <span>Assets &amp; Memory</span>
            <HardDrive className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-extrabold text-indigo-700 font-mono">
            {perf.resourceCount} <span className="text-xs font-sans font-semibold text-slate-500">files</span>
          </p>
          <p className="text-[11px] text-slate-500">
            {perf.totalTransferKb} KB{perf.jsHeapUsedMb !== null ? ` • Heap ${perf.jsHeapUsedMb} MB` : ''}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <span>Network &amp; Errors</span>
            {perf.online ? (
              <Wifi className="w-4 h-4 text-emerald-600" />
            ) : (
              <WifiOff className="w-4 h-4 text-rose-600" />
            )}
          </div>
          <p className={`text-2xl font-extrabold font-mono ${logCounts.errors + logCounts.rejections > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
            {logCounts.errors + logCounts.rejections} <span className="text-xs font-sans font-semibold text-slate-500">errors</span>
          </p>
          <p className="text-[11px] text-slate-500">
            {perf.online ? 'Online' : 'Offline'} ({perf.networkType}) • {logCounts.warns} warnings
          </p>
        </div>
      </div>

      {/* 2. Website Analytics & Booking Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Route Traffic Analytics */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-emerald-600" />
                Website Traffic Analytics
              </h4>
              <p className="text-[11px] text-slate-500">
                Total Views: <strong className="text-slate-900">{analytics.totalViews}</strong> • This Session:{' '}
                <strong className="text-emerald-700">{analytics.sessionViews}</strong> • Viewport:{' '}
                <strong className="font-mono text-slate-700">{perf.viewport}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={resetWebsiteAnalytics}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-semibold flex items-center gap-1 transition"
              title="Reset local route view counters"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>

          {sortedRoutes.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No page views recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {sortedRoutes.map(([route, count]) => {
                const pct = Math.max(6, Math.round((count / maxRouteViews) * 100));
                return (
                  <div key={route} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-semibold text-slate-800 flex items-center gap-1.5">
                        <Globe className="w-3 h-3 text-emerald-600" />
                        {route}
                      </span>
                      <span className="font-mono font-bold text-slate-700">{count} views</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Booking Channels & Platform Health */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
          <div>
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Activity className="w-4 h-4 text-teal-600" />
              Booking Channel &amp; Cloud Sync Analytics
            </h4>
            <p className="text-[11px] text-slate-500">
              Live breakdown across Web + AI Confirmation, AI Voice Booking, and Firestore collections
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] font-bold uppercase text-slate-500 block">Web + AI Confirm</span>
              <span className="text-lg font-extrabold text-slate-900 mt-0.5 block">{bookingStats.webConfirm}</span>
            </div>
            <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200">
              <span className="text-[10px] font-bold uppercase text-indigo-700 block">AI Voice Book</span>
              <span className="text-lg font-extrabold text-indigo-700 mt-0.5 block">{bookingStats.aiVoice}</span>
            </div>
            <div className="p-3 rounded-xl bg-teal-50 border border-teal-200">
              <span className="text-[10px] font-bold uppercase text-teal-700 block">Walk-In</span>
              <span className="text-lg font-extrabold text-teal-700 mt-0.5 block">{bookingStats.walkIn}</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-600">Firestore Sync Status:</span>
              <span className={`font-bold ${firebaseStatus === 'connected' ? 'text-emerald-700' : 'text-rose-700'}`}>
                {firebaseStatus}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Hospitals / Doctors / Staff:</span>
              <span className="font-mono font-bold text-slate-900">
                {hospitals.length} / {doctors.length} / {hospitalStaff.length}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Confirmed / Completed / Cancelled:</span>
              <span className="font-mono font-bold text-slate-900">
                {bookingStats.confirmed} / {bookingStats.completed} / {bookingStats.cancelledOrExpired}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Session Uptime:</span>
              <span className="font-mono font-bold text-slate-700">{perf.uptimeSeconds}s</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Error Logs Console with Copy Logs */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 bg-slate-50 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              Captured Website Error Logs ({filteredLogs.length})
            </h4>
            <p className="text-[11px] text-slate-500">
              Runtime errors, unhandled promise rejections, and console warnings captured across sessions.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleCopyAllLogs}
              className={`px-3.5 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition shadow-2xs ${
                copiedAll
                  ? 'bg-emerald-600 text-white'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white'
              }`}
            >
              {copiedAll ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedAll ? 'Copied Logs!' : 'Copy Logs'}</span>
            </button>

            {errorLogs.length > 0 && (
              <button
                type="button"
                onClick={clearErrorLogs}
                className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-semibold text-xs flex items-center gap-1.5 transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Logs</span>
              </button>
            )}
          </div>
        </div>

        {/* Filter Bar */}
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex flex-nowrap items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200 overflow-x-auto self-start">
            {[
              { id: 'all', label: `All (${logCounts.all})` },
              { id: 'error', label: `Errors (${logCounts.errors})` },
              { id: 'rejection', label: `Rejections (${logCounts.rejections})` },
              { id: 'warn', label: `Warnings (${logCounts.warns})` },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setLogFilter(pill.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition ${
                  logFilter === pill.id
                    ? 'bg-white text-slate-900 shadow-2xs border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <div className="relative flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={logSearch}
              onChange={(e) => setLogSearch(e.target.value)}
              placeholder="Search message, route, stack..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {/* Logs List */}
        {firebaseError && (
          <div className="mx-4 mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
            <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>
              <strong>Active Firebase Notice:</strong> {firebaseError}
            </span>
          </div>
        )}

        <div className="p-4 max-h-[420px] overflow-y-auto space-y-2.5">
          {filteredLogs.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <CheckCircle2 className="w-9 h-9 text-emerald-500 mx-auto" />
              <p className="text-xs font-bold text-slate-800">
                {errorLogs.length === 0
                  ? 'Zero runtime errors or warnings captured'
                  : 'No logs match the selected filter'}
              </p>
              <p className="text-[11px] text-slate-500">
                Any JS error, unhandled promise rejection, or console warning will appear here automatically.
              </p>
            </div>
          ) : (
            filteredLogs.map((log) => {
              const isWarn = log.level === 'warn';
              const isRejection = log.level === 'rejection';
              return (
                <div
                  key={log.id}
                  className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                    isWarn
                      ? 'bg-amber-50/60 border-amber-200'
                      : 'bg-rose-50/60 border-rose-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-2 py-0.5 rounded-md font-mono font-bold text-[10px] uppercase ${
                          isWarn
                            ? 'bg-amber-100 text-amber-800 border border-amber-300'
                            : isRejection
                              ? 'bg-purple-100 text-purple-800 border border-purple-300'
                              : 'bg-rose-100 text-rose-800 border border-rose-300'
                        }`}
                      >
                        {log.level}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-white border border-slate-200 font-mono text-[10px] text-slate-700">
                        {log.route || '/'}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">
                        {log.timestamp?.replace('T', ' ').slice(0, 19)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopySingleLog(log)}
                      className="px-2 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[10px] font-semibold flex items-center gap-1 shrink-0"
                      title="Copy this error entry"
                    >
                      {copiedId === log.id ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedId === log.id ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>

                  <p className="font-mono text-slate-900 break-words font-semibold">
                    {log.message}
                  </p>

                  {log.source && (
                    <p className="font-mono text-[10px] text-slate-600 break-all">
                      Source: {log.source}
                    </p>
                  )}

                  {log.stack && (
                    <pre className="p-2.5 rounded-lg bg-slate-900 text-slate-200 font-mono text-[10px] overflow-x-auto max-h-32 leading-relaxed">
                      {log.stack}
                    </pre>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
