import React, { useState } from 'react';
import { CheckCircle2, Download, FileText, Printer } from 'lucide-react';
import { AlertStatus, GrainAlert, GrainBatch, RiskLevel, StorageZone } from '../types/grain';
import { assessSpoilageRisk } from '../utils/spoilageModel';

interface ReportsViewProps {
  zones: StorageZone[];
  alerts: GrainAlert[];
  inventory: GrainBatch[];
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  zones,
  alerts,
  inventory,
}) => {
  const [reportGeneratedAt, setReportGeneratedAt] = useState<string>(
    () => new Date().toLocaleString()
  );
  const [downloadStatus, setDownloadStatus] = useState<string | null>(null);

  const zoneSummaries = zones.map((zone) => ({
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

  const totalTons = inventory.reduce((sum, b) => sum + b.quantityTons, 0);
  const avgTemp =
    zones.reduce((sum, z) => sum + z.temperature, 0) / Math.max(1, zones.length);
  const avgHumidity =
    zones.reduce((sum, z) => sum + z.humidity, 0) / Math.max(1, zones.length);
  const avgMoisture =
    zones.reduce((sum, z) => sum + z.moisture, 0) / Math.max(1, zones.length);

  const activeAlerts = alerts.filter((a) => a.status !== AlertStatus.Resolved);

  // Deduplicate top AI recommendations across zones sorted by highest risk first
  const prioritizedRecommendations = Array.from(
    new Set(
      [...zoneSummaries]
        .sort((a, b) => b.assessment.score - a.assessment.score)
        .flatMap((item) =>
          item.assessment.recommendations.map((rec) => `[${item.zone.code}] ${rec}`)
        )
    )
  ).slice(0, 6);

  const handleRegenerate = () => {
    setReportGeneratedAt(new Date().toLocaleString());
    setDownloadStatus('Snapshot refreshed with latest simulated telemetry.');
    setTimeout(() => setDownloadStatus(null), 3000);
  };

  const handleDownloadTxt = () => {
    const lines = [
      'GRAIN GUARD — WAREHOUSE HEALTH & SPOILAGE RISK REPORT',
      `Generated: ${reportGeneratedAt}`,
      'Data Source: Simulated Sensor Telemetry & Explainable Heuristic Model (Demo Mode)',
      '------------------------------------------------------------------------',
      `Total Grain Monitored: ${totalTons} MT across ${zones.length} Zones`,
      `Facility Averages: Temp ${avgTemp.toFixed(1)}°C | Humidity ${avgHumidity.toFixed(1)}% RH | Moisture ${avgMoisture.toFixed(1)}%`,
      `Active Alerts: ${activeAlerts.length}`,
      '',
      'ZONE SENSOR READINGS & RISK ASSESSMENT:',
      ...zoneSummaries.map(
        ({ zone, assessment }) =>
          `- ${zone.code} (${zone.name}): Temp ${zone.temperature.toFixed(1)}°C | RH ${zone.humidity.toFixed(1)}% | Moisture ${zone.moisture.toFixed(1)}% | Risk ${assessment.score}% (${assessment.level})`
      ),
      '',
      'ACTIVE SMART ALERTS:',
      ...(activeAlerts.length > 0
        ? activeAlerts.map(
            (a) => `- [${a.severity}] ${a.zoneName}: ${a.title} (${a.metricValue}) -> ${a.recommendedAction}`
          )
        : ['- No active threshold alerts.']),
      '',
      'PRIORITIZED AI PREVENTIVE RECOMMENDATIONS:',
      ...prioritizedRecommendations.map((r, i) => `${i + 1}. ${r}`),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `grain-guard-health-report-${new Date().toISOString().slice(0, 10)}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    setDownloadStatus('Downloaded text report (.txt).');
    setTimeout(() => setDownloadStatus(null), 3000);
  };

  const handleDownloadJson = () => {
    const payload = {
      reportTitle: 'GRAIN GUARD Warehouse Health Assessment',
      generatedAt: reportGeneratedAt,
      mode: 'Demo Simulation (Non-Physical Telemetry)',
      summary: {
        totalTons,
        avgTempC: Number(avgTemp.toFixed(1)),
        avgHumidityRH: Number(avgHumidity.toFixed(1)),
        avgMoisturePct: Number(avgMoisture.toFixed(1)),
        activeAlertCount: activeAlerts.length,
      },
      zones: zoneSummaries.map(({ zone, assessment }) => ({
        code: zone.code,
        name: zone.name,
        grainType: zone.grainType,
        storedTons: zone.storedTons,
        temperatureC: zone.temperature,
        humidityRH: zone.humidity,
        moisturePct: zone.moisture,
        riskScore: assessment.score,
        riskLevel: assessment.level,
        explanation: assessment.summaryExplanation,
      })),
      activeAlerts,
      recommendations: prioritizedRecommendations,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `grain-guard-health-report-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setDownloadStatus('Downloaded structured JSON report.');
    setTimeout(() => setDownloadStatus(null), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="no-print bg-[#0D1628] border border-slate-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-slate-400 font-mono">
            Snapshot Timestamp: {reportGeneratedAt}
          </p>
          <h2 className="text-xl font-bold text-white mt-0.5">
            Warehouse Health & Risk Assessment Report
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRegenerate}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Refresh Snapshot</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadTxt}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download TXT</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadJson}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download JSON</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>

      {downloadStatus && (
        <div className="no-print px-4 py-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 font-medium">
          {downloadStatus}
        </div>
      )}

      {/* Printable Report Document */}
      <div className="print-surface bg-[#0D1628] border border-slate-800 rounded-xl p-6 sm:p-8 space-y-8">
        {/* Document Header */}
        <div className="pb-6 border-b border-slate-800 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-emerald-400">
              GRAIN GUARD · WAREHOUSE INSPECTION AUDIT
            </p>
            <h3 className="text-2xl font-bold text-white mt-1">
              Facility Storage Health & Spoilage Risk Summary
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Generated {reportGeneratedAt} · Simulated Sensor Data & Explainable Heuristic Model (Demo)
            </p>
          </div>
          <div className="sm:text-right font-mono tabular-nums text-xs text-slate-400">
            <div>Total Stock: {totalTons.toLocaleString()} MT</div>
            <div>Zones Audited: {zones.length}</div>
          </div>
        </div>

        {/* Executive Telemetry Snapshot */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-lg bg-[#070D19] border border-slate-800">
            <span className="text-xs text-slate-400 block">Mean Temperature</span>
            <span className="text-xl font-bold font-mono tabular-nums text-white mt-1 block">
              {avgTemp.toFixed(1)}°C
            </span>
          </div>
          <div className="p-4 rounded-lg bg-[#070D19] border border-slate-800">
            <span className="text-xs text-slate-400 block">Mean Humidity</span>
            <span className="text-xl font-bold font-mono tabular-nums text-white mt-1 block">
              {avgHumidity.toFixed(1)}% RH
            </span>
          </div>
          <div className="p-4 rounded-lg bg-[#070D19] border border-slate-800">
            <span className="text-xs text-slate-400 block">Mean Grain Moisture</span>
            <span className="text-xl font-bold font-mono tabular-nums text-white mt-1 block">
              {avgMoisture.toFixed(1)}%
            </span>
          </div>
          <div className="p-4 rounded-lg bg-[#070D19] border border-slate-800">
            <span className="text-xs text-slate-400 block">Active Alerts</span>
            <span className="text-xl font-bold font-mono tabular-nums text-amber-400 mt-1 block">
              {activeAlerts.length}
            </span>
          </div>
        </div>

        {/* Per-Zone Risk Table */}
        <div>
          <h4 className="text-sm font-semibold text-white mb-3">
            1. Zone-by-Zone Sensor Readings & Risk Assessment
          </h4>
          <div className="overflow-x-auto border border-slate-800 rounded-lg">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-[#070D19] text-slate-400">
                  <th className="py-2.5 px-4 font-medium">Zone</th>
                  <th className="py-2.5 px-3 font-medium">Commodity</th>
                  <th className="py-2.5 px-3 font-medium text-right">Temp</th>
                  <th className="py-2.5 px-3 font-medium text-right">Humidity</th>
                  <th className="py-2.5 px-3 font-medium text-right">Moisture</th>
                  <th className="py-2.5 px-4 font-medium text-right">Risk Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {zoneSummaries.map(({ zone, assessment }) => (
                  <tr key={zone.id}>
                    <td className="py-2.5 px-4 font-medium text-white">{zone.code}</td>
                    <td className="py-2.5 px-3 text-slate-300">{zone.variety}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-200">
                      {zone.temperature.toFixed(1)}°C
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-200">
                      {zone.humidity.toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-200">
                      {zone.moisture.toFixed(1)}%
                    </td>
                    <td
                      className={`py-2.5 px-4 text-right font-mono tabular-nums font-semibold ${
                        assessment.level === RiskLevel.High
                          ? 'text-rose-400'
                          : assessment.level === RiskLevel.Moderate
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                      }`}
                    >
                      {assessment.score}% · {assessment.level}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Active Alerts Section */}
        <div>
          <h4 className="text-sm font-semibold text-white mb-3">
            2. Active Threshold Warnings & Incidents
          </h4>
          {activeAlerts.length === 0 ? (
            <p className="text-xs text-slate-400">No unresolved alerts at snapshot time.</p>
          ) : (
            <div className="space-y-2">
              {activeAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className="p-3 rounded-lg bg-[#070D19] border border-slate-800 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <span className="font-mono font-semibold text-amber-400 mr-2">
                      [{alert.severity}]
                    </span>
                    <span className="font-medium text-white">{alert.title}</span>
                    <span className="text-slate-400 ml-2">({alert.zoneName})</span>
                  </div>
                  <span className="font-mono text-slate-300 shrink-0">
                    {alert.metricValue}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* AI Recommendations */}
        <div>
          <h4 className="text-sm font-semibold text-white mb-3">
            3. Prioritized AI Preventive Recommendations
          </h4>
          <ul className="space-y-2">
            {prioritizedRecommendations.map((rec, idx) => (
              <li
                key={idx}
                className="text-xs text-slate-300 flex items-start gap-2 leading-relaxed"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
