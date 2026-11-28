import React, { useState } from 'react';
import { Pause, Play, RotateCcw, Zap } from 'lucide-react';
import { SEVEN_DAY_TREND } from '../data/initialWarehouseData';
import { StorageZone } from '../types/grain';
import { assessSpoilageRisk, GRAIN_THRESHOLDS } from '../utils/spoilageModel';
import { MultiTrendChart, SensorGauge } from './Charts';

interface MonitoringViewProps {
  zones: StorageZone[];
  selectedZoneId: string;
  onSelectZone: (zoneId: string) => void;
  isSimulating: boolean;
  onToggleSimulating: () => void;
  onTriggerSpike: () => void;
  onResetNominal: () => void;
}

export const MonitoringView: React.FC<MonitoringViewProps> = ({
  zones,
  selectedZoneId,
  onSelectZone,
  isSimulating,
  onToggleSimulating,
  onTriggerSpike,
  onResetNominal,
}) => {
  const [timeframe, setTimeframe] = useState<'24h' | '7d'>('24h');
  const [activeMetric, setActiveMetric] = useState<'all' | 'temperature' | 'humidity' | 'moisture' | 'risk'>('all');

  const activeZone = zones.find((z) => z.id === selectedZoneId) ?? zones[0];
  const thresholds = GRAIN_THRESHOLDS[activeZone.grainType];
  const assessment = assessSpoilageRisk({
    temperature: activeZone.temperature,
    humidity: activeZone.humidity,
    moisture: activeZone.moisture,
    storageDays: activeZone.storageDays,
    grainType: activeZone.grainType,
    ventilationActive: activeZone.ventilationActive,
  });

  const chartLabels =
    timeframe === '24h'
      ? activeZone.history.map((h) => h.label)
      : SEVEN_DAY_TREND.map((d) => d.day);

  const seriesMap = {
    temperature: {
      id: 'temperature',
      label: 'Temperature',
      unit: '°C',
      color: '#38BDF8',
      values:
        timeframe === '24h'
          ? activeZone.history.map((h) => h.temperature)
          : SEVEN_DAY_TREND.map((d) => d.avgTemp),
    },
    humidity: {
      id: 'humidity',
      label: 'Relative Humidity',
      unit: '% RH',
      color: '#10B981',
      values:
        timeframe === '24h'
          ? activeZone.history.map((h) => h.humidity)
          : SEVEN_DAY_TREND.map((d) => d.avgHumidity),
    },
    moisture: {
      id: 'moisture',
      label: 'Grain Moisture',
      unit: '%',
      color: '#A78BFA',
      values:
        timeframe === '24h'
          ? activeZone.history.map((h) => h.moisture)
          : SEVEN_DAY_TREND.map((d) => d.avgMoisture),
    },
    risk: {
      id: 'risk',
      label: 'AI Spoilage Risk',
      unit: '%',
      color: '#F59E0B',
      values:
        timeframe === '24h'
          ? activeZone.history.map((h) => h.riskScore)
          : SEVEN_DAY_TREND.map((d) => d.maxRisk),
    },
  };

  const selectedSeries =
    activeMetric === 'all'
      ? [seriesMap.temperature, seriesMap.humidity, seriesMap.moisture, seriesMap.risk]
      : [seriesMap[activeMetric]];

  return (
    <div className="space-y-6">
      {/* Demo Telemetry Banner & Simulation Controls */}
      <div className="bg-[#0D1628] border border-slate-800 rounded-xl p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="text-emerald-400 font-medium">
              Simulated Sensor Data (Demo Mode)
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">Node {activeZone.sensorNodeId}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">Updated {activeZone.lastUpdated}</span>
          </div>
          <h2 className="text-xl font-bold text-white mt-1">
            Live Sensor Telemetry & Environmental Analytics
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Select storage zone"
            value={activeZone.id}
            onChange={(e) => onSelectZone(e.target.value)}
            className="px-3 py-2 text-xs font-medium rounded-lg bg-[#070D19] border border-slate-700 text-slate-100 focus:outline-none focus:border-emerald-500"
          >
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.code} — {z.grainType} ({z.variety})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onToggleSimulating}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-[#070D19] text-slate-200 hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isSimulating ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isSimulating ? 'Pause Feed' : 'Resume Feed'}</span>
          </button>

          <button
            type="button"
            onClick={onTriggerSpike}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Simulate Spike</span>
          </button>

          <button
            type="button"
            onClick={onResetNominal}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Baseline</span>
          </button>
        </div>
      </div>

      {/* 3 Instrument Gauges */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <SensorGauge
          label="Temperature Sensor (PT100 Probe)"
          sublabel={`${activeZone.code} Core & Ambient`}
          value={activeZone.temperature}
          unit="°C"
          min={10}
          max={42}
          safeMax={thresholds.idealTempMax}
          warningMax={thresholds.warningTemp}
        />

        <SensorGauge
          label="Humidity Sensor (Capacitive RH)"
          sublabel={`Dew Point: ${assessment.dewPointC}°C`}
          value={activeZone.humidity}
          unit="% RH"
          min={30}
          max={95}
          safeMax={thresholds.safeHumidity}
          warningMax={thresholds.warningHumidity}
        />

        <SensorGauge
          label="Grain Moisture Sensor (Dielectric)"
          sublabel={`${activeZone.grainType} Safe Limit ≤ ${thresholds.safeMoisture}%`}
          value={activeZone.moisture}
          unit="%"
          min={8}
          max={20}
          safeMax={thresholds.safeMoisture}
          warningMax={thresholds.warningMoisture}
        />
      </div>

      {/* Interactive Multi-Metric Trend Analytics */}
      <div className="bg-[#0D1628] border border-slate-800 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-base font-semibold text-white">
              Data Analytics: Environmental & Spoilage Risk Trends
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {timeframe === '24h'
                ? `Simulated 24-hour sensor telemetry for ${activeZone.name}`
                : 'Facility-wide 7-day average telemetry and peak spoilage risk index'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Metric Filter Segmented Control */}
            <div className="flex items-center gap-1 p-1 bg-[#070D19] border border-slate-800 rounded-lg">
              {(
                [
                  { id: 'all', label: 'All Trends' },
                  { id: 'temperature', label: 'Temperature' },
                  { id: 'humidity', label: 'Humidity' },
                  { id: 'moisture', label: 'Moisture' },
                  { id: 'risk', label: 'Risk Score' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveMetric(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeMetric === tab.id
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Timeframe Segmented Control */}
            <div className="flex items-center gap-1 p-1 bg-[#070D19] border border-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setTimeframe('24h')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  timeframe === '24h'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                24h Zone
              </button>
              <button
                type="button"
                onClick={() => setTimeframe('7d')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  timeframe === '7d'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                7d Facility
              </button>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-5 mb-4 text-xs text-slate-300">
          {selectedSeries.map((s) => (
            <div key={s.id} className="flex items-center gap-2">
              <span
                className="inline-block w-3 h-1 rounded-full"
                style={{ backgroundColor: s.color }}
              />
              <span>{s.label}</span>
            </div>
          ))}
        </div>

        <MultiTrendChart
          labels={chartLabels}
          series={selectedSeries}
          height={260}
          thresholdValue={
            activeMetric === 'risk'
              ? 65
              : activeMetric === 'humidity'
              ? thresholds.warningHumidity
              : activeMetric === 'temperature'
              ? thresholds.warningTemp
              : activeMetric === 'moisture'
              ? thresholds.warningMoisture
              : undefined
          }
          thresholdLabel={
            activeMetric === 'risk'
              ? 'High Risk Cutoff (65%)'
              : activeMetric !== 'all'
              ? 'Warning Threshold'
              : undefined
          }
        />
      </div>
    </div>
  );
};
