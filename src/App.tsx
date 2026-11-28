import React, { useEffect, useState } from 'react';
import {
  Activity,
  BellRing,
  BrainCircuit,
  FileBarChart2,
  LayoutDashboard,
  Menu,
  Package,
  Warehouse,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AiPredictionView, PredictionInputs } from './components/AiPredictionView';
import { AlertsView } from './components/AlertsView';
import { BrandLogo } from './components/BrandLogo';
import { DashboardView } from './components/DashboardView';
import { InventoryView } from './components/InventoryView';
import { MonitoringView } from './components/MonitoringView';
import { ReportsView } from './components/ReportsView';
import { WarehouseZonesView } from './components/WarehouseZonesView';
import {
  INITIAL_ALERTS,
  INITIAL_INVENTORY,
  INITIAL_ZONES,
} from './data/initialWarehouseData';
import {
  AlertSeverity,
  AlertStatus,
  GrainAlert,
  GrainBatch,
  GrainType,
  NavigationTab,
  RiskLevel,
  StorageZone,
} from './types/grain';
import { assessSpoilageRisk, GRAIN_THRESHOLDS } from './utils/spoilageModel';

const NAV_ITEMS: Array<{
  id: NavigationTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: NavigationTab.Dashboard, label: 'Dashboard', icon: LayoutDashboard },
  { id: NavigationTab.Monitoring, label: 'Monitoring', icon: Activity },
  { id: NavigationTab.Zones, label: 'Warehouse Zones', icon: Warehouse },
  { id: NavigationTab.Prediction, label: 'AI Prediction', icon: BrainCircuit },
  { id: NavigationTab.Alerts, label: 'Alerts', icon: BellRing },
  { id: NavigationTab.Inventory, label: 'Inventory', icon: Package },
  { id: NavigationTab.Reports, label: 'Reports', icon: FileBarChart2 },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavigationTab>(NavigationTab.Dashboard);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [zones, setZones] = useState<StorageZone[]>(INITIAL_ZONES);
  const [alerts, setAlerts] = useState<GrainAlert[]>(INITIAL_ALERTS);
  const [inventory, setInventory] = useState<GrainBatch[]>(INITIAL_INVENTORY);
  const [selectedZoneId, setSelectedZoneId] = useState<string>(INITIAL_ZONES[2].id);
  const [isSimulating, setIsSimulating] = useState<boolean>(true);
  const [predictionInputs, setPredictionInputs] = useState<PredictionInputs>({
    grainType: GrainType.Maize,
    temperature: 30.6,
    humidity: 76.2,
    moisture: 14.9,
    storageDays: 148,
    ventilationActive: false,
  });

  // Live simulated telemetry & automated threshold alerting loop
  useEffect(() => {
    if (!isSimulating) return;

    const timer = setInterval(() => {
      const timeNow = new Date();
      const labelStr = timeNow.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });

      setZones((prevZones) => {
        const nextZones = prevZones.map((zone) => {
          // Physical direction: active ventilation/dehumidifier gently cools & dries
          const tempDrift = zone.ventilationActive
            ? -0.08 + (Math.random() - 0.45) * 0.12
            : (Math.random() - 0.44) * 0.18;
          const humDrift = zone.dehumidifierActive
            ? -0.25 + (Math.random() - 0.5) * 0.2
            : zone.ventilationActive
            ? -0.1 + (Math.random() - 0.48) * 0.25
            : (Math.random() - 0.45) * 0.35;
          const moistDrift = zone.dehumidifierActive
            ? -0.02
            : (Math.random() - 0.48) * 0.04;

          const temperature = Number(
            Math.max(16, Math.min(39, zone.temperature + tempDrift)).toFixed(1)
          );
          const humidity = Number(
            Math.max(40, Math.min(90, zone.humidity + humDrift)).toFixed(1)
          );
          const moisture = Number(
            Math.max(10, Math.min(18.5, zone.moisture + moistDrift)).toFixed(1)
          );

          const assessment = assessSpoilageRisk({
            temperature,
            humidity,
            moisture,
            storageDays: zone.storageDays,
            grainType: zone.grainType,
            ventilationActive: zone.ventilationActive,
          });

          const updatedHistory = [
            ...zone.history.slice(1),
            {
              timestamp: timeNow.toISOString(),
              label: labelStr.slice(0, 5),
              temperature,
              humidity,
              moisture,
              riskScore: assessment.score,
            },
          ];

          return {
            ...zone,
            temperature,
            humidity,
            moisture,
            lastUpdated: 'Just now',
            history: updatedHistory,
          };
        });

        // Evaluate automatic alerts against thresholds
        setAlerts((prevAlerts) => {
          const generated: GrainAlert[] = [];

          nextZones.forEach((zone) => {
            const t = GRAIN_THRESHOLDS[zone.grainType];
            const assessment = assessSpoilageRisk({
              temperature: zone.temperature,
              humidity: zone.humidity,
              moisture: zone.moisture,
              storageDays: zone.storageDays,
              grainType: zone.grainType,
              ventilationActive: zone.ventilationActive,
            });

            const hasActiveTitle = (titleFragment: string) =>
              prevAlerts.some(
                (a) =>
                  a.zoneId === zone.id &&
                  a.status !== AlertStatus.Resolved &&
                  a.title.includes(titleFragment)
              ) ||
              generated.some(
                (a) => a.zoneId === zone.id && a.title.includes(titleFragment)
              );

            if (assessment.level === RiskLevel.High && !hasActiveTitle('Potential spoilage risk')) {
              generated.push({
                id: `auto-risk-${zone.id}-${Date.now()}`,
                zoneId: zone.id,
                zoneName: zone.name,
                grainType: zone.grainType,
                title: `Potential spoilage risk detected in ${zone.code}`,
                metricLabel: 'AI Risk Score',
                metricValue: `${assessment.score}% (${assessment.level})`,
                severity: AlertSeverity.Critical,
                status: AlertStatus.Active,
                createdAt: 'Just now',
                recommendedAction: assessment.recommendations[0] ?? 'Inspect zone immediately.',
                autoGenerated: true,
              });
            } else if (zone.humidity >= t.warningHumidity && !hasActiveTitle('High humidity')) {
              generated.push({
                id: `auto-hum-${zone.id}-${Date.now()}`,
                zoneId: zone.id,
                zoneName: zone.name,
                grainType: zone.grainType,
                title: `High humidity detected in ${zone.code}`,
                metricLabel: 'Relative Humidity',
                metricValue: `${zone.humidity.toFixed(1)}% RH`,
                severity:
                  zone.humidity >= t.criticalHumidity
                    ? AlertSeverity.Critical
                    : AlertSeverity.Warning,
                status: AlertStatus.Active,
                createdAt: 'Just now',
                recommendedAction: `Enable cross-ventilation or dehumidifier to bring RH below ${t.safeHumidity}%.`,
                autoGenerated: true,
              });
            } else if (zone.temperature >= t.warningTemp && !hasActiveTitle('Temperature rising')) {
              generated.push({
                id: `auto-temp-${zone.id}-${Date.now()}`,
                zoneId: zone.id,
                zoneName: zone.name,
                grainType: zone.grainType,
                title: `Temperature rising above safe band in ${zone.code}`,
                metricLabel: 'Zone Temperature',
                metricValue: `${zone.temperature.toFixed(1)}°C`,
                severity: AlertSeverity.Warning,
                status: AlertStatus.Active,
                createdAt: 'Just now',
                recommendedAction: 'Run night-air cooling aeration cycle to reduce core stack heat.',
                autoGenerated: true,
              });
            } else if (zone.moisture >= t.warningMoisture && !hasActiveTitle('Moisture level warning')) {
              generated.push({
                id: `auto-moist-${zone.id}-${Date.now()}`,
                zoneId: zone.id,
                zoneName: zone.name,
                grainType: zone.grainType,
                title: `Moisture level warning in ${zone.code}`,
                metricLabel: 'Grain Moisture',
                metricValue: `${zone.moisture.toFixed(1)}%`,
                severity: AlertSeverity.Warning,
                status: AlertStatus.Active,
                createdAt: 'Just now',
                recommendedAction: `Probe depth moisture and schedule aeration for ${zone.grainType}.`,
                autoGenerated: true,
              });
            }
          });

          if (generated.length === 0) return prevAlerts;
          return [...generated, ...prevAlerts].slice(0, 25);
        });

        return nextZones;
      });
    }, 3000);

    return () => clearInterval(timer);
  }, [isSimulating]);

  const handleTriggerSpike = () => {
    setZones((prev) =>
      prev.map((z, idx) => {
        if (idx !== 1 && idx !== 4) return z;
        const nextTemp = Number(Math.min(35.5, z.temperature + 4.2).toFixed(1));
        const nextHum = Number(Math.min(84.0, z.humidity + 11.5).toFixed(1));
        const nextMoist = Number(Math.min(16.2, z.moisture + 1.3).toFixed(1));
        const assessment = assessSpoilageRisk({
          temperature: nextTemp,
          humidity: nextHum,
          moisture: nextMoist,
          storageDays: z.storageDays,
          grainType: z.grainType,
          ventilationActive: false,
        });

        return {
          ...z,
          temperature: nextTemp,
          humidity: nextHum,
          moisture: nextMoist,
          ventilationActive: false,
          lastUpdated: 'Just now',
          history: [
            ...z.history.slice(1),
            {
              timestamp: new Date().toISOString(),
              label: 'Spike',
              temperature: nextTemp,
              humidity: nextHum,
              moisture: nextMoist,
              riskScore: assessment.score,
            },
          ],
        };
      })
    );

    setAlerts((prev) => [
      {
        id: `spike-alert-${Date.now()}`,
        zoneId: 'zone-a2',
        zoneName: 'East Bay · Sharbati Wheat',
        grainType: GrainType.Wheat,
        title: 'Simulated humidity & temperature breach detected',
        metricLabel: 'Simulated Stress Test',
        metricValue: '77.9% RH · 30.0°C',
        severity: AlertSeverity.Critical,
        status: AlertStatus.Active,
        createdAt: 'Just now',
        recommendedAction:
          'Engage East Bay aeration fans, inspect roof vents for moisture ingress, and verify wheat core moisture.',
        autoGenerated: true,
      },
      ...prev,
    ]);
  };

  const handleResetNominal = () => {
    setZones(INITIAL_ZONES);
    setAlerts(INITIAL_ALERTS);
  };

  const handleToggleVentilation = (zoneId: string) => {
    setZones((prev) =>
      prev.map((z) =>
        z.id === zoneId ? { ...z, ventilationActive: !z.ventilationActive } : z
      )
    );
  };

  const handleToggleDehumidifier = (zoneId: string) => {
    setZones((prev) =>
      prev.map((z) =>
        z.id === zoneId ? { ...z, dehumidifierActive: !z.dehumidifierActive } : z
      )
    );
  };

  const handleOpenInPredictor = (zone: StorageZone) => {
    setPredictionInputs({
      grainType: zone.grainType,
      temperature: Number(zone.temperature.toFixed(1)),
      humidity: Number(zone.humidity.toFixed(1)),
      moisture: Number(zone.moisture.toFixed(1)),
      storageDays: zone.storageDays,
      ventilationActive: zone.ventilationActive,
    });
    setActiveTab(NavigationTab.Prediction);
  };

  const handleAcknowledgeAlert = (id: string) => {
    setAlerts((prev) =>
      prev.map((a) =>
        a.id === id ? { ...a, status: AlertStatus.Acknowledged } : a
      )
    );
  };

  const handleResolveAlert = (id: string) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: AlertStatus.Resolved } : a))
    );
  };

  const handleResolveAllAlerts = () => {
    setAlerts((prev) => prev.map((a) => ({ ...a, status: AlertStatus.Resolved })));
  };

  const handleAddBatch = (batch: Omit<GrainBatch, 'id' | 'batchCode'>) => {
    const nextCode = `GG-26-${batch.grainType.slice(0, 1).toUpperCase()}${
      100 + inventory.length + 1
    }`;
    const newBatch: GrainBatch = {
      ...batch,
      id: `batch-${Date.now()}`,
      batchCode: nextCode,
    };
    setInventory((prev) => [newBatch, ...prev]);
    setZones((prev) =>
      prev.map((z) =>
        z.id === batch.zoneId
          ? { ...z, storedTons: z.storedTons + batch.quantityTons }
          : z
      )
    );
  };

  const activeAlertCount = alerts.filter(
    (a) => a.status !== AlertStatus.Resolved
  ).length;
  const totalInventoryTons = inventory.reduce((sum, b) => sum + b.quantityTons, 0);
  const currentNavLabel =
    NAV_ITEMS.find((item) => item.id === activeTab)?.label ?? 'Dashboard';

  const handleSelectNav = (tab: NavigationTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#070D19] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#0A1222] border-r border-slate-800/90">
        <div className="h-16 px-5 border-b border-slate-800/90 flex items-center gap-3">
          <BrandLogo size={32} className="shrink-0" />
          <div className="min-w-0">
            <span className="font-display text-base font-bold tracking-tight text-white block whitespace-nowrap">
              GRAIN GUARD
            </span>
          </div>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Main Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-3 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === NavigationTab.Alerts && activeAlertCount > 0 && (
                  <span className="text-xs font-mono tabular-nums text-amber-400 font-semibold">
                    {activeAlertCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800/90 text-xs text-slate-400 space-y-1">
          <p className="font-medium text-slate-300">IIT Bombay Hackathon Demo</p>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Simulated warehouse sensors & explainable agronomy risk engine.
          </p>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-[#0A1222] border-r border-slate-800 flex flex-col z-10">
            <div className="h-16 px-5 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <BrandLogo size={28} />
                <span className="font-display text-base font-bold text-white">
                  GRAIN GUARD
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation"
                className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectNav(item.id)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/50 border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {item.id === NavigationTab.Alerts && activeAlertCount > 0 && (
                      <span className="text-xs font-mono tabular-nums text-amber-400">
                        {activeAlertCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <header className="no-print h-16 px-4 sm:px-6 lg:px-8 border-b border-slate-800/90 bg-[#070D19]/95 backdrop-blur-sm sticky top-0 z-30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">
                Grain Guard
              </span>
              <span className="text-slate-600 hidden sm:inline">/</span>
              <h1 className="font-semibold text-white truncate">{currentNavLabel}</h1>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden md:inline text-xs text-slate-400 whitespace-nowrap">
              Demo Mode · Simulated Sensors
            </span>
            <button
              type="button"
              onClick={() => setActiveTab(NavigationTab.Reports)}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Generate Report
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeTab === NavigationTab.Dashboard && (
                <DashboardView
                  zones={zones}
                  alerts={alerts}
                  totalInventoryTons={totalInventoryTons}
                  isSimulating={isSimulating}
                  onNavigate={setActiveTab}
                  onSelectZone={setSelectedZoneId}
                  onTriggerSpike={handleTriggerSpike}
                />
              )}

              {activeTab === NavigationTab.Monitoring && (
                <MonitoringView
                  zones={zones}
                  selectedZoneId={selectedZoneId}
                  onSelectZone={setSelectedZoneId}
                  isSimulating={isSimulating}
                  onToggleSimulating={() => setIsSimulating((s) => !s)}
                  onTriggerSpike={handleTriggerSpike}
                  onResetNominal={handleResetNominal}
                />
              )}

              {activeTab === NavigationTab.Zones && (
                <WarehouseZonesView
                  zones={zones}
                  selectedZoneId={selectedZoneId}
                  onSelectZone={setSelectedZoneId}
                  onToggleVentilation={handleToggleVentilation}
                  onToggleDehumidifier={handleToggleDehumidifier}
                  onOpenInPredictor={handleOpenInPredictor}
                  onNavigate={setActiveTab}
                />
              )}

              {activeTab === NavigationTab.Prediction && (
                <AiPredictionView
                  zones={zones}
                  inputs={predictionInputs}
                  onChangeInputs={setPredictionInputs}
                />
              )}

              {activeTab === NavigationTab.Alerts && (
                <AlertsView
                  alerts={alerts}
                  onAcknowledge={handleAcknowledgeAlert}
                  onResolve={handleResolveAlert}
                  onResolveAll={handleResolveAllAlerts}
                  onTriggerSpike={handleTriggerSpike}
                />
              )}

              {activeTab === NavigationTab.Inventory && (
                <InventoryView
                  inventory={inventory}
                  zones={zones}
                  onAddBatch={handleAddBatch}
                />
              )}

              {activeTab === NavigationTab.Reports && (
                <ReportsView zones={zones} alerts={alerts} inventory={inventory} />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
