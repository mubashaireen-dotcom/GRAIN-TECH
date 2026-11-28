import React from 'react';
import { CheckCircle2, Info, RotateCcw, ShieldAlert, ShieldCheck, Wind } from 'lucide-react';
import { GrainType, RiskLevel, StorageZone } from '../types/grain';
import { assessSpoilageRisk, GRAIN_THRESHOLDS } from '../utils/spoilageModel';

export interface PredictionInputs {
  grainType: GrainType;
  temperature: number;
  humidity: number;
  moisture: number;
  storageDays: number;
  ventilationActive: boolean;
}

interface AiPredictionViewProps {
  zones: StorageZone[];
  inputs: PredictionInputs;
  onChangeInputs: (next: PredictionInputs) => void;
}

export const AiPredictionView: React.FC<AiPredictionViewProps> = ({
  zones,
  inputs,
  onChangeInputs,
}) => {
  const assessment = assessSpoilageRisk(inputs);
  const thresholds = GRAIN_THRESHOLDS[inputs.grainType];

  const loadZonePreset = (zone: StorageZone) => {
    onChangeInputs({
      grainType: zone.grainType,
      temperature: Number(zone.temperature.toFixed(1)),
      humidity: Number(zone.humidity.toFixed(1)),
      moisture: Number(zone.moisture.toFixed(1)),
      storageDays: zone.storageDays,
      ventilationActive: zone.ventilationActive,
    });
  };

  const resetSafePreset = () => {
    onChangeInputs({
      grainType: GrainType.Rice,
      temperature: 21.0,
      humidity: 56.0,
      moisture: 12.2,
      storageDays: 45,
      ventilationActive: true,
    });
  };

  const levelStyles =
    assessment.level === RiskLevel.High
      ? {
          text: 'text-rose-400',
          border: 'border-rose-500/40',
          bar: 'bg-rose-500',
          icon: <ShieldAlert className="w-5 h-5 text-rose-400" />,
        }
      : assessment.level === RiskLevel.Moderate
      ? {
          text: 'text-amber-400',
          border: 'border-amber-500/40',
          bar: 'bg-amber-500',
          icon: <ShieldAlert className="w-5 h-5 text-amber-400" />,
        }
      : {
          text: 'text-emerald-400',
          border: 'border-emerald-500/40',
          bar: 'bg-emerald-500',
          icon: <ShieldCheck className="w-5 h-5 text-emerald-400" />,
        };

  return (
    <div className="space-y-6">
      {/* Header & Zone Preset Bar */}
      <div className="bg-[#0D1628] border border-slate-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="text-emerald-400 font-medium">
              Explainable Heuristic Prediction Engine (Demo Model)
            </span>
            <span aria-hidden="true">·</span>
            <span>Agronomic Equilibrium Moisture & Fungal Growth Curves</span>
          </div>
          <h2 className="text-xl font-bold text-white mt-1">
            AI Spoilage Risk Prediction & Factor Attribution
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400 mr-1">Load Live Zone:</span>
          {zones.slice(0, 4).map((zone) => (
            <button
              key={zone.id}
              type="button"
              onClick={() => loadZonePreset(zone)}
              className="px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-700 bg-[#070D19] text-slate-200 hover:border-emerald-500/60 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {zone.code}
            </button>
          ))}
          <button
            type="button"
            onClick={resetSafePreset}
            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Nominal Preset</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Input Parameter Controls */}
        <div className="xl:col-span-5 bg-[#0D1628] border border-slate-800 rounded-xl p-6 space-y-5">
          <div>
            <h3 className="text-base font-semibold text-white">
              Storage Condition Parameters
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Adjust environmental variables to evaluate how spoilage risk and preventive actions respond.
            </p>
          </div>

          {/* Grain Type Selector */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-2">
              Stored Grain Commodity
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 xl:grid-cols-3 gap-2">
              {Object.values(GrainType).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => onChangeInputs({ ...inputs, grainType: type })}
                  className={`py-2 px-3 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    inputs.grainType === type
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                      : 'border-slate-700 bg-[#070D19] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          {/* Temperature Slider */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-300 font-medium">Warehouse Temperature</span>
              <span className="font-mono tabular-nums font-semibold text-white">
                {inputs.temperature.toFixed(1)} °C{' '}
                <span className="text-slate-500 font-normal">
                  (Ideal ≤ {thresholds.idealTempMax}°C)
                </span>
              </span>
            </div>
            <input
              type="range"
              min={12}
              max={40}
              step={0.5}
              value={inputs.temperature}
              onChange={(e) =>
                onChangeInputs({ ...inputs, temperature: Number(e.target.value) })
              }
              className="w-full accent-emerald-500 cursor-pointer"
            />
          </div>

          {/* Humidity Slider */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-300 font-medium">Relative Humidity</span>
              <span className="font-mono tabular-nums font-semibold text-white">
                {inputs.humidity.toFixed(1)} % RH{' '}
                <span className="text-slate-500 font-normal">
                  (Safe ≤ {thresholds.safeHumidity}%)
                </span>
              </span>
            </div>
            <input
              type="range"
              min={35}
              max={92}
              step={0.5}
              value={inputs.humidity}
              onChange={(e) =>
                onChangeInputs({ ...inputs, humidity: Number(e.target.value) })
              }
              className="w-full accent-emerald-500 cursor-pointer"
            />
          </div>

          {/* Grain Moisture Slider */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-300 font-medium">Grain Moisture Content</span>
              <span className="font-mono tabular-nums font-semibold text-white">
                {inputs.moisture.toFixed(1)} %{' '}
                <span className="text-slate-500 font-normal">
                  (Safe ≤ {thresholds.safeMoisture}%)
                </span>
              </span>
            </div>
            <input
              type="range"
              min={9}
              max={19}
              step={0.1}
              value={inputs.moisture}
              onChange={(e) =>
                onChangeInputs({ ...inputs, moisture: Number(e.target.value) })
              }
              className="w-full accent-emerald-500 cursor-pointer"
            />
          </div>

          {/* Storage Duration Slider */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-300 font-medium">Storage Duration</span>
              <span className="font-mono tabular-nums font-semibold text-white">
                {inputs.storageDays} days
              </span>
            </div>
            <input
              type="range"
              min={7}
              max={240}
              step={1}
              value={inputs.storageDays}
              onChange={(e) =>
                onChangeInputs({ ...inputs, storageDays: Number(e.target.value) })
              }
              className="w-full accent-emerald-500 cursor-pointer"
            />
          </div>

          {/* Ventilation Toggle */}
          <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <Wind className="w-4 h-4 text-emerald-400" />
              <span>Active Bay Aeration / Cross-Ventilation</span>
            </div>
            <button
              type="button"
              onClick={() =>
                onChangeInputs({
                  ...inputs,
                  ventilationActive: !inputs.ventilationActive,
                })
              }
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                inputs.ventilationActive
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-slate-700 bg-[#070D19] text-slate-400'
              }`}
            >
              {inputs.ventilationActive ? 'Enabled' : 'Disabled'}
            </button>
          </div>
        </div>

        {/* Right: Explainable Risk Output & Recommendations */}
        <div className="xl:col-span-7 space-y-6">
          {/* Score Card */}
          <div className={`bg-[#0D1628] border ${levelStyles.border} rounded-xl p-6`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-lg bg-[#070D19] border border-slate-800">
                  {levelStyles.icon}
                </div>
                <div>
                  <p className="text-xs text-slate-400">
                    Predicted Spoilage Risk Classification
                  </p>
                  <h3 className={`text-2xl font-bold ${levelStyles.text}`}>
                    {assessment.level}
                  </h3>
                </div>
              </div>

              <div className="sm:text-right font-mono tabular-nums">
                <div className="text-3xl font-bold text-white">
                  {assessment.score}%
                </div>
                <div className="text-xs text-slate-400">
                  Est. Safe Window: ~{assessment.estimatedSafeDays} days
                </div>
              </div>
            </div>

            {/* Score Progress Bar */}
            <div className="mt-5">
              <div className="h-2.5 w-full bg-[#070D19] border border-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full ${levelStyles.bar} transition-all duration-200`}
                  style={{ width: `${assessment.score}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] font-mono text-slate-500 mt-1.5">
                <span>0% Low Risk (&lt;35%)</span>
                <span>35% Moderate Risk</span>
                <span>65% High Risk</span>
                <span>100%</span>
              </div>
            </div>

            {/* Explainable Reasoning Box */}
            <div className="mt-5 p-4 rounded-lg bg-[#070D19] border border-slate-800">
              <p className="text-xs font-semibold text-white mb-1">
                Why This Risk Level Was Generated
              </p>
              <p className="text-xs text-slate-300 leading-relaxed">
                {assessment.summaryExplanation}
              </p>
              <div className="mt-3 pt-3 border-t border-slate-800/80 flex flex-wrap gap-6 text-xs font-mono tabular-nums text-slate-400">
                <span>Dew Point: {assessment.dewPointC}°C</span>
                <span>Condensation Margin: {assessment.condensationMarginC}°C</span>
                <span>
                  {inputs.grainType} Safe Moisture: ≤ {assessment.safeMoistureLimit}%
                </span>
              </div>
            </div>
          </div>

          {/* Factor Attribution Breakdown */}
          <div className="bg-[#0D1628] border border-slate-800 rounded-xl p-6">
            <h4 className="text-sm font-semibold text-white mb-4">
              Explainable Risk Factor Breakdown
            </h4>
            <div className="space-y-4">
              {assessment.factors.map((factor) => {
                const factorColor =
                  factor.status === 'Critical'
                    ? 'text-rose-400'
                    : factor.status === 'Elevated'
                    ? 'text-amber-400'
                    : 'text-emerald-400';
                const barColor =
                  factor.status === 'Critical'
                    ? 'bg-rose-500'
                    : factor.status === 'Elevated'
                    ? 'bg-amber-500'
                    : 'bg-emerald-500';

                return (
                  <div key={factor.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-white">{factor.label}</span>
                      <div className="flex items-center gap-3 font-mono tabular-nums">
                        <span className={factorColor}>{factor.status}</span>
                        <span className="text-slate-400">
                          {factor.points}/{factor.maxPoints} pts ({factor.sharePercent}% share)
                        </span>
                      </div>
                    </div>
                    <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${barColor} rounded-full transition-all duration-200`}
                        style={{
                          width: `${Math.min(100, (factor.points / factor.maxPoints) * 100)}%`,
                        }}
                      />
                    </div>
                    <p className="text-xs text-slate-400">{factor.detail}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Preventive Recommendations */}
          <div className="bg-[#0D1628] border border-slate-800 rounded-xl p-6">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-semibold text-white">
                AI Preventive Recommendations
              </h4>
              <span className="text-xs text-slate-400 font-mono">
                {assessment.recommendations.length} Actions
              </span>
            </div>
            <ul className="space-y-2.5">
              {assessment.recommendations.map((rec, idx) => (
                <li
                  key={idx}
                  className="p-3 rounded-lg bg-[#070D19] border border-slate-800 text-xs text-slate-200 flex items-start gap-2.5 leading-relaxed"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-start gap-2 text-[11px] text-slate-500">
              <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span>
                Note: Predictions are computed by a deterministic agronomy heuristic model for hackathon demonstration and are not derived from a field-calibrated ML model or live physical sensor hardware.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
