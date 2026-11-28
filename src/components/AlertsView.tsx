import React, { useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, ShieldAlert, Zap } from 'lucide-react';
import { AlertSeverity, AlertStatus, GrainAlert } from '../types/grain';

interface AlertsViewProps {
  alerts: GrainAlert[];
  onAcknowledge: (id: string) => void;
  onResolve: (id: string) => void;
  onResolveAll: () => void;
  onTriggerSpike: () => void;
}

export const AlertsView: React.FC<AlertsViewProps> = ({
  alerts,
  onAcknowledge,
  onResolve,
  onResolveAll,
  onTriggerSpike,
}) => {
  const [filter, setFilter] = useState<'all' | 'active' | 'critical' | 'resolved'>('all');

  const activeCount = alerts.filter((a) => a.status !== AlertStatus.Resolved).length;
  const criticalCount = alerts.filter(
    (a) => a.status !== AlertStatus.Resolved && a.severity === AlertSeverity.Critical
  ).length;

  const filteredAlerts = alerts.filter((alert) => {
    if (filter === 'active') return alert.status !== AlertStatus.Resolved;
    if (filter === 'critical')
      return alert.severity === AlertSeverity.Critical && alert.status !== AlertStatus.Resolved;
    if (filter === 'resolved') return alert.status === AlertStatus.Resolved;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="bg-[#0D1628] border border-slate-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-mono tabular-nums">
            <span className="text-amber-400 font-medium">{activeCount} Active Alerts</span>
            <span aria-hidden="true">·</span>
            <span className="text-rose-400">{criticalCount} Critical</span>
            <span aria-hidden="true">·</span>
            <span>Auto-triggered when simulated telemetry exceeds safe thresholds</span>
          </div>
          <h2 className="text-xl font-bold text-white mt-1">
            Smart Alert System & Threshold Guardrails
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onTriggerSpike}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Trigger Demo Threshold Alert</span>
          </button>

          {activeCount > 0 && (
            <button
              type="button"
              onClick={onResolveAll}
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Mark All Resolved
            </button>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-[#0D1628] border border-slate-800 rounded-lg">
          {(
            [
              { id: 'all', label: `All (${alerts.length})` },
              { id: 'active', label: `Active (${activeCount})` },
              { id: 'critical', label: `Critical (${criticalCount})` },
              {
                id: 'resolved',
                label: `Resolved (${alerts.filter((a) => a.status === AlertStatus.Resolved).length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab.id
                  ? 'bg-emerald-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Alerts List */}
      {filteredAlerts.length === 0 ? (
        <div className="bg-[#0D1628] border border-slate-800 rounded-xl p-10 text-center">
          <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-3" />
          <p className="text-sm font-semibold text-white">No alerts match this filter</p>
          <p className="text-xs text-slate-400 mt-1">
            All monitored zones in this view are within safe storage limits, or switch filter tabs to view history.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredAlerts.map((alert) => {
            const severityColor =
              alert.severity === AlertSeverity.Critical
                ? 'text-rose-400'
                : alert.severity === AlertSeverity.Warning
                ? 'text-amber-400'
                : 'text-sky-400';

            const borderColor =
              alert.status === AlertStatus.Resolved
                ? 'border-slate-800 opacity-75'
                : alert.severity === AlertSeverity.Critical
                ? 'border-rose-500/40'
                : 'border-slate-800';

            return (
              <div
                key={alert.id}
                className={`bg-[#0D1628] border ${borderColor} rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4`}
              >
                <div className="flex items-start gap-3.5">
                  <div className="p-2 rounded-lg bg-[#070D19] border border-slate-800 mt-0.5 shrink-0">
                    {alert.severity === AlertSeverity.Critical ? (
                      <ShieldAlert className="w-4 h-4 text-rose-400" />
                    ) : (
                      <AlertTriangle className={`w-4 h-4 ${severityColor}`} />
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                      <span className={`font-semibold ${severityColor}`}>
                        {alert.severity}
                      </span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="text-slate-300">{alert.zoneName}</span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="text-slate-400">{alert.createdAt}</span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span
                        className={
                          alert.status === AlertStatus.Resolved
                            ? 'text-emerald-400'
                            : alert.status === AlertStatus.Acknowledged
                            ? 'text-sky-400'
                            : 'text-amber-300'
                        }
                      >
                        Status: {alert.status}
                      </span>
                    </div>

                    <h3 className="text-sm font-semibold text-white">{alert.title}</h3>

                    <p className="text-xs text-slate-300 leading-relaxed">
                      <span className="text-slate-400 font-medium">Recommended Action: </span>
                      {alert.recommendedAction}
                    </p>
                  </div>
                </div>

                <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-3 shrink-0">
                  <div className="text-left lg:text-right font-mono tabular-nums">
                    <div className="text-[11px] text-slate-500">{alert.metricLabel}</div>
                    <div className="text-xs font-semibold text-white">{alert.metricValue}</div>
                  </div>

                  {alert.status !== AlertStatus.Resolved && (
                    <div className="flex items-center gap-2">
                      {alert.status === AlertStatus.Active && (
                        <button
                          type="button"
                          onClick={() => onAcknowledge(alert.id)}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Acknowledge
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onResolve(alert.id)}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Resolve</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
