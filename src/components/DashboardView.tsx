import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Droplets,
  ShieldAlert,
  ShieldCheck,
  Thermometer,
  Warehouse,
  Wind,
} from 'lucide-react';
import {
  AlertStatus,
  GrainAlert,
  NavigationTab,
  RiskLevel,
  StorageZone,
} from '../types/grain';
import { assessSpoilageRisk } from '../utils/spoilageModel';
import { MultiTrendChart } from './Charts';

interface DashboardViewProps {
  zones: StorageZone[];
  alerts: GrainAlert[];
  totalInventoryTons: number;
  isSimulating: boolean;
  onNavigate: (tab: NavigationTab) => void;
  onSelectZone: (zoneId: string) => void;
  onTriggerSpike: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  zones,
  alerts,
  totalInventoryTons,
  isSimulating,
  onNavigate,
  onSelectZone,
  onTriggerSpike,
}) => {
  const zoneAssessments = zones.map((zone) => ({
    zone,
    assessment: assessSpoilageRisk({
      temperature: zone.temperature,
      humidity: zone.humidity,
      moisture: zone.moisture,
      storageDays: zone.storageDays,
      grainType: zone.grainType,
      ventilationActive: zone.ventilationActive,
    }),
  }));

  const avgTemp =
    zones.reduce((sum, z) => sum + z.temperature, 0) / Math.max(1, zones.length);
  const avgHumidity =
    zones.reduce((sum, z) => sum + z.humidity, 0) / Math.max(1, zones.length);
  const avgMoisture =
    zones.reduce((sum, z) => sum + z.moisture, 0) / Math.max(1, zones.length);

  const highestRiskItem = [...zoneAssessments].sort(
    (a, b) => b.assessment.score - a.assessment.score
  )[0];
  const avgRiskScore = Math.round(
    zoneAssessments.reduce((sum, item) => sum + item.assessment.score, 0) /
      Math.max(1, zoneAssessments.length)
  );

  const activeAlerts = alerts.filter((a) => a.status !== AlertStatus.Resolved);
  const criticalCount = activeAlerts.filter((a) => a.severity === 'Critical').length;

  const highRiskZones = zoneAssessments.filter(
    (item) => item.assessment.level === RiskLevel.High
  ).length;
  const moderateRiskZones = zoneAssessments.filter(
    (item) => item.assessment.level === RiskLevel.Moderate
  ).length;

  const storageHealthStatus =
    highRiskZones > 0
      ? 'Action Required'
      : moderateRiskZones > 0
      ? 'Watchlist Active'
      : 'Optimal Condition';

  const healthColorClass =
    highRiskZones > 0
      ? 'text-rose-400'
      : moderateRiskZones > 0
      ? 'text-amber-400'
      : 'text-emerald-400';

  // Aggregate facility 24h trend from zone histories
  const sampleLabels = zones[0]?.history.map((h) => h.label) ?? [];
  const facilityAvgTemp = sampleLabels.map((_, idx) =>
    Number(
      (
        zones.reduce((sum, z) => sum + (z.history[idx]?.temperature ?? z.temperature), 0) /
        Math.max(1, zones.length)
      ).toFixed(1)
    )
  );
  const facilityAvgHumidity = sampleLabels.map((_, idx) =>
    Number(
      (
        zones.reduce((sum, z) => sum + (z.history[idx]?.humidity ?? z.humidity), 0) /
        Math.max(1, zones.length)
      ).toFixed(1)
    )
  );
  const facilityPeakRisk = sampleLabels.map((_, idx) =>
    Math.max(...zones.map((z) => z.history[idx]?.riskScore ?? 0))
  );

  return (
    <div className="space-y-6">
      {/* Context & Demo Transparency Strip */}
      <div className="bg-[#0D1628] border border-slate-800 rounded-xl px-5 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="text-emerald-400 font-medium">
              {isSimulating ? 'Live Demo Stream Active' : 'Demo Stream Paused'}
            </span>
            <span aria-hidden="true">·</span>
            <span>Simulated Sensor Telemetry</span>
            <span aria-hidden="true">·</span>
            <span>Explainable Heuristic Spoilage Model (Non-ML Demo)</span>
          </div>
          <h2 className="text-xl font-bold text-white mt-1 tracking-tight text-balance">
            Warehouse Storage Health Overview
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onTriggerSpike}
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Simulate Threshold Breach
          </button>
          <button
            type="button"
            onClick={() => onNavigate(NavigationTab.Prediction)}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open AI Risk Predictor
          </button>
        </div>
      </div>

      {/* Primary KPI Grid (7 Core Dashboard Metrics) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#0D1628] border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Grain Monitored</span>
            <Warehouse className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-white mt-2">
            {totalInventoryTons.toLocaleString()} <span className="text-sm font-normal text-slate-400">MT</span>
          </p>
          <p className="text-xs text-slate-400 mt-2">
            Across {zones.length} active storage zones
          </p>
        </div>

        <div className="bg-[#0D1628] border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Warehouse Temperature</span>
            <Thermometer className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-white mt-2">
            {avgTemp.toFixed(1)} <span className="text-sm font-normal text-slate-400">°C avg</span>
          </p>
          <p className="text-xs text-slate-400 mt-2 font-mono tabular-nums">
            Peak zone: {Math.max(...zones.map((z) => z.temperature)).toFixed(1)}°C
          </p>
        </div>

        <div className="bg-[#0D1628] border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Humidity & Grain Moisture</span>
            <Droplets className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-white mt-2">
            {avgHumidity.toFixed(1)}% <span className="text-sm font-normal text-slate-400">RH</span>
            <span className="text-slate-600 mx-2">/</span>
            {avgMoisture.toFixed(1)}% <span className="text-sm font-normal text-slate-400">MC</span>
          </p>
          <p className="text-xs text-slate-400 mt-2">
            Relative humidity / average moisture content
          </p>
        </div>

        <div className="bg-[#0D1628] border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Storage Health & Risk</span>
            {highRiskZones > 0 ? (
              <ShieldAlert className="w-4 h-4 text-rose-400" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            )}
          </div>
          <p className={`text-xl font-bold mt-2 ${healthColorClass}`}>
            {storageHealthStatus}
          </p>
          <div className="flex items-center justify-between text-xs text-slate-300 mt-2 font-mono tabular-nums">
            <span>Facility Risk: {avgRiskScore}%</span>
            <span>Peak: {highestRiskItem?.assessment.score ?? 0}%</span>
          </div>
        </div>
      </div>

      {/* Middle Section: AI Spoilage Spotlight + Active Alerts Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Facility Telemetry & Peak Risk Trajectory */}
        <div className="lg:col-span-8 bg-[#0D1628] border border-slate-800 rounded-xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h3 className="text-base font-semibold text-white">
                Facility Telemetry & Peak Risk Trajectory (24h Demo)
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Hover over the timeline to inspect simulated ambient humidity, temperature, and peak zone risk.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(NavigationTab.Monitoring)}
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Full Sensor Analytics</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <MultiTrendChart
            labels={sampleLabels}
            yMin={10}
            yMax={100}
            thresholdValue={65}
            thresholdLabel="High Risk Threshold (65%)"
            series={[
              {
                id: 'risk',
                label: 'Peak AI Risk',
                unit: '%',
                color: '#F59E0B',
                values: facilityPeakRisk,
              },
              {
                id: 'humidity',
                label: 'Avg Humidity',
                unit: '% RH',
                color: '#10B981',
                values: facilityAvgHumidity,
              },
              {
                id: 'temp',
                label: 'Avg Temp',
                unit: '°C',
                color: '#38BDF8',
                values: facilityAvgTemp,
              },
            ]}
          />
        </div>

        {/* Priority Alert & Highest Risk Zone Card */}
        <div className="lg:col-span-4 bg-[#0D1628] border border-slate-800 rounded-xl p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">
                Priority Warnings
              </h3>
              <button
                type="button"
                onClick={() => onNavigate(NavigationTab.Alerts)}
                className="text-xs font-mono tabular-nums text-amber-400 hover:text-amber-300 cursor-pointer"
              >
                {activeAlerts.length} Active ({criticalCount} Critical)
              </button>
            </div>

            {highestRiskItem && (
              <div className="mt-4 p-4 rounded-lg bg-[#070D19] border border-slate-800">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-mono">
                    {highestRiskItem.zone.code} · {highestRiskItem.zone.grainType}
                  </span>
                  <span
                    className={`font-semibold ${
                      highestRiskItem.assessment.level === RiskLevel.High
                        ? 'text-rose-400'
                        : highestRiskItem.assessment.level === RiskLevel.Moderate
                        ? 'text-amber-400'
                        : 'text-emerald-400'
                    }`}
                  >
                    {highestRiskItem.assessment.level} ({highestRiskItem.assessment.score}%)
                  </span>
                </div>
                <p className="text-sm font-semibold text-white mt-1.5">
                  {highestRiskItem.zone.name}
                </p>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                  {highestRiskItem.assessment.summaryExplanation}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onSelectZone(highestRiskItem.zone.id);
                    onNavigate(NavigationTab.Zones);
                  }}
                  className="mt-3 text-xs font-semibold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Inspect Zone Telemetry</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-medium text-slate-400">Recent Threshold Alerts</p>
            {activeAlerts.slice(0, 2).map((alert) => (
              <div
                key={alert.id}
                className="p-3 rounded-lg bg-[#070D19] border border-slate-800 flex items-start gap-2.5"
              >
                <AlertTriangle
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    alert.severity === 'Critical'
                      ? 'text-rose-400'
                      : 'text-amber-400'
                  }`}
                />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-white truncate">
                    {alert.title}
                  </p>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">
                    {alert.metricValue} · {alert.createdAt}
                  </p>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => onNavigate(NavigationTab.Alerts)}
              className="w-full py-2 px-4 text-xs font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800/70 transition-colors cursor-pointer"
            >
              View All Smart Alerts
            </button>
          </div>
        </div>
      </div>

      {/* Zone Health Matrix */}
      <div className="bg-[#0D1628] border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-white">
              Storage Zone Status Matrix
            </h3>
            <p className="text-xs text-slate-400">
              Click any warehouse zone to inspect sensor probes, ventilation state, and preventive actions.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(NavigationTab.Zones)}
            className="text-xs font-medium text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Open Warehouse Map</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="py-3 px-6 font-medium">Zone / Grain</th>
                <th className="py-3 px-4 font-medium text-right">Stock (MT)</th>
                <th className="py-3 px-4 font-medium text-right">Temp</th>
                <th className="py-3 px-4 font-medium text-right">Humidity</th>
                <th className="py-3 px-4 font-medium text-right">Moisture</th>
                <th className="py-3 px-4 font-medium text-right">Aeration</th>
                <th className="py-3 px-6 font-medium text-right">AI Spoilage Risk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-sm">
              {zoneAssessments.map(({ zone, assessment }) => {
                const riskClass =
                  assessment.level === RiskLevel.High
                    ? 'text-rose-400'
                    : assessment.level === RiskLevel.Moderate
                    ? 'text-amber-400'
                    : 'text-emerald-400';

                return (
                  <tr
                    key={zone.id}
                    onClick={() => {
                      onSelectZone(zone.id);
                      onNavigate(NavigationTab.Zones);
                    }}
                    className="hover:bg-slate-800/40 transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-6">
                      <div className="font-medium text-white">{zone.name}</div>
                      <div className="text-xs text-slate-400 font-mono">
                        {zone.code} · {zone.variety}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-200">
                      {zone.storedTons}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-200">
                      {zone.temperature.toFixed(1)}°C
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-200">
                      {zone.humidity.toFixed(1)}%
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-200">
                      {zone.moisture.toFixed(1)}%
                    </td>
                    <td className="py-3.5 px-4 text-right text-xs font-mono">
                      <span
                        className={`inline-flex items-center gap-1 ${
                          zone.ventilationActive ? 'text-emerald-400' : 'text-slate-500'
                        }`}
                      >
                        <Wind className="w-3.5 h-3.5" />
                        {zone.ventilationActive ? 'Running' : 'Idle'}
                      </span>
                    </td>
                    <td className={`py-3.5 px-6 text-right font-mono tabular-nums font-semibold ${riskClass}`}>
                      {assessment.score}% · {assessment.level}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
