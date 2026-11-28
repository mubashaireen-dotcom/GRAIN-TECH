import React from 'react';
import { ArrowRight, CheckCircle2, Droplets, Fan, Thermometer, Wind } from 'lucide-react';
import { NavigationTab, RiskLevel, StorageZone } from '../types/grain';
import { assessSpoilageRisk } from '../utils/spoilageModel';
import { MultiTrendChart } from './Charts';

interface WarehouseZonesViewProps {
  zones: StorageZone[];
  selectedZoneId: string;
  onSelectZone: (zoneId: string) => void;
  onToggleVentilation: (zoneId: string) => void;
  onToggleDehumidifier: (zoneId: string) => void;
  onOpenInPredictor: (zone: StorageZone) => void;
  onNavigate: (tab: NavigationTab) => void;
}

export const WarehouseZonesView: React.FC<WarehouseZonesViewProps> = ({
  zones,
  selectedZoneId,
  onSelectZone,
  onToggleVentilation,
  onToggleDehumidifier,
  onOpenInPredictor,
}) => {
  const selectedZone = zones.find((z) => z.id === selectedZoneId) ?? zones[0];
  const selectedAssessment = assessSpoilageRisk({
    temperature: selectedZone.temperature,
    humidity: selectedZone.humidity,
    moisture: selectedZone.moisture,
    storageDays: selectedZone.storageDays,
    grainType: selectedZone.grainType,
    ventilationActive: selectedZone.ventilationActive,
  });

  return (
    <div className="space-y-6">
      <div className="bg-[#0D1628] border border-slate-800 rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs text-slate-400">
            Interactive Facility Floor Plan · 6 Monitored Storage Bays (Simulated Telemetry)
          </p>
          <h2 className="text-xl font-bold text-white mt-0.5">
            Warehouse Zones & Microclimate Inspector
          </h2>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono">
          <span className="text-emerald-400">Low Risk (&lt;35%)</span>
          <span className="text-amber-400">Moderate (35–64%)</span>
          <span className="text-rose-400">High Risk (≥65%)</span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Visual Warehouse Storage Grid */}
        <div className="xl:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-4">
          {zones.map((zone) => {
            const assessment = assessSpoilageRisk({
              temperature: zone.temperature,
              humidity: zone.humidity,
              moisture: zone.moisture,
              storageDays: zone.storageDays,
              grainType: zone.grainType,
              ventilationActive: zone.ventilationActive,
            });
            const isSelected = zone.id === selectedZone.id;
            const utilizationPct = Math.round((zone.storedTons / zone.capacityTons) * 100);

            const statusColor =
              assessment.level === RiskLevel.High
                ? 'text-rose-400'
                : assessment.level === RiskLevel.Moderate
                ? 'text-amber-400'
                : 'text-emerald-400';

            const borderStyle = isSelected
              ? 'border-emerald-500 bg-[#101C33]'
              : assessment.level === RiskLevel.High
              ? 'border-rose-500/40 bg-[#0D1628] hover:border-rose-400/70'
              : 'border-slate-800 bg-[#0D1628] hover:border-slate-700';

            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => onSelectZone(zone.id)}
                className={`text-left rounded-xl border p-5 transition-colors cursor-pointer ${borderStyle}`}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-mono">
                  <span className="text-slate-400">
                    {zone.code} · {zone.sensorNodeId}
                  </span>
                  <span className={`font-semibold ${statusColor}`}>
                    {assessment.score}% · {assessment.level}
                  </span>
                </div>

                <h3 className="text-base font-semibold text-white mt-2">
                  {zone.name}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {zone.variety} · Stored {zone.storageDays} days
                </p>

                {/* Sensor Readings Strip */}
                <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-800/80 font-mono tabular-nums">
                  <div>
                    <span className="text-[11px] text-slate-500 block">Temp</span>
                    <span className="text-sm font-semibold text-white">
                      {zone.temperature.toFixed(1)}°C
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 block">Humidity</span>
                    <span className="text-sm font-semibold text-white">
                      {zone.humidity.toFixed(1)}%
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 block">Moisture</span>
                    <span className="text-sm font-semibold text-white">
                      {zone.moisture.toFixed(1)}%
                    </span>
                  </div>
                </div>

                {/* Bay Fill Capacity & Hardware State */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs text-slate-400 font-mono tabular-nums mb-1.5">
                    <span>
                      Capacity: {zone.storedTons}/{zone.capacityTons} MT ({utilizationPct}%)
                    </span>
                    <span className={zone.ventilationActive ? 'text-emerald-400' : 'text-slate-500'}>
                      Fans: {zone.ventilationActive ? 'ON' : 'OFF'}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        assessment.level === RiskLevel.High
                          ? 'bg-rose-500'
                          : assessment.level === RiskLevel.Moderate
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${utilizationPct}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Zone Detailed Condition Inspector */}
        <div className="xl:col-span-5 bg-[#0D1628] border border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-mono text-emerald-400">
                {selectedZone.code} · {selectedZone.sensorNodeId}
              </p>
              <h3 className="text-lg font-bold text-white mt-0.5">
                {selectedZone.name}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {selectedZone.variety} · {selectedZone.storedTons} MT stored for{' '}
                {selectedZone.storageDays} days
              </p>
            </div>
            <div className="text-right font-mono tabular-nums">
              <div
                className={`text-2xl font-bold ${
                  selectedAssessment.level === RiskLevel.High
                    ? 'text-rose-400'
                    : selectedAssessment.level === RiskLevel.Moderate
                    ? 'text-amber-400'
                    : 'text-emerald-400'
                }`}
              >
                {selectedAssessment.score}%
              </div>
              <div className="text-xs text-slate-400">{selectedAssessment.level}</div>
            </div>
          </div>

          {/* Live Condition Metrics */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-[#070D19] border border-slate-800">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Thermometer className="w-3.5 h-3.5 text-sky-400" />
                <span>Temp</span>
              </div>
              <p className="text-base font-bold font-mono tabular-nums text-white mt-1">
                {selectedZone.temperature.toFixed(1)}°C
              </p>
            </div>

            <div className="p-3 rounded-lg bg-[#070D19] border border-slate-800">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Droplets className="w-3.5 h-3.5 text-emerald-400" />
                <span>Humidity</span>
              </div>
              <p className="text-base font-bold font-mono tabular-nums text-white mt-1">
                {selectedZone.humidity.toFixed(1)}%
              </p>
            </div>

            <div className="p-3 rounded-lg bg-[#070D19] border border-slate-800">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Wind className="w-3.5 h-3.5 text-violet-400" />
                <span>Dew Margin</span>
              </div>
              <p className="text-base font-bold font-mono tabular-nums text-white mt-1">
                {selectedAssessment.condensationMarginC.toFixed(1)}°C
              </p>
            </div>
          </div>

          {/* Explainable Summary */}
          <div className="p-4 rounded-lg bg-[#070D19] border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white">AI Condition Diagnosis</span>
              <span className="font-mono text-slate-400">
                Safe Window: ~{selectedAssessment.estimatedSafeDays} days
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {selectedAssessment.summaryExplanation}
            </p>
          </div>

          {/* Interactive Environmental Control Simulators */}
          <div className="space-y-2.5">
            <p className="text-xs font-medium text-slate-400">
              Simulated Bay Controls (Updates Live Telemetry)
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onToggleVentilation(selectedZone.id)}
                className={`px-3.5 py-2.5 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  selectedZone.ventilationActive
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-700 bg-[#070D19] text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Fan className="w-3.5 h-3.5" />
                <span>
                  Aeration Fans: {selectedZone.ventilationActive ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onToggleDehumidifier(selectedZone.id)}
                className={`px-3.5 py-2.5 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  selectedZone.dehumidifierActive
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-700 bg-[#070D19] text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Droplets className="w-3.5 h-3.5" />
                <span>
                  Dehumidifier: {selectedZone.dehumidifierActive ? 'ON' : 'OFF'}
                </span>
              </button>
            </div>
          </div>

          {/* Zone 24h Risk Chart */}
          <div>
            <p className="text-xs font-medium text-slate-400 mb-2">
              24-Hour Zone Spoilage Risk Curve
            </p>
            <MultiTrendChart
              labels={selectedZone.history.map((h) => h.label)}
              height={170}
              yMin={0}
              yMax={100}
              thresholdValue={65}
              series={[
                {
                  id: 'zone-risk',
                  label: 'Risk Score',
                  unit: '%',
                  color:
                    selectedAssessment.level === RiskLevel.High
                      ? '#EF4444'
                      : selectedAssessment.level === RiskLevel.Moderate
                      ? '#F59E0B'
                      : '#10B981',
                  values: selectedZone.history.map((h) => h.riskScore),
                },
              ]}
            />
          </div>

          {/* Preventive Actions */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-400">
              Recommended Actions for {selectedZone.code}
            </p>
            <ul className="space-y-1.5">
              {selectedAssessment.recommendations.slice(0, 3).map((rec, i) => (
                <li
                  key={i}
                  className="text-xs text-slate-300 flex items-start gap-2 leading-relaxed"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={() => onOpenInPredictor(selectedZone)}
            className="w-full py-2.5 px-4 text-xs font-semibold rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>Simulate Parameters in AI Risk Predictor</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
