import {
  AlertSeverity,
  AlertStatus,
  GrainAlert,
  GrainBatch,
  GrainType,
  SensorReading,
  StorageZone,
} from '../types/grain';
import { assessSpoilageRisk } from '../utils/spoilageModel';

function buildHistorySeries(
  baseTemp: number,
  baseHumidity: number,
  baseMoisture: number,
  grainType: GrainType,
  storageDays: number,
  driftPattern: 'stable' | 'rising' | 'elevated'
): SensorReading[] {
  const points: SensorReading[] = [];
  const hours = ['00:00', '03:00', '06:00', '09:00', '12:00', '15:00', '18:00', '21:00', 'Now'];

  hours.forEach((label, idx) => {
    const progress = idx / (hours.length - 1);
    let tempOffset = Math.sin(progress * Math.PI) * 1.1 - 0.6;
    let humOffset = -Math.sin(progress * Math.PI) * 2.2 + 1.1;
    let moistOffset = 0;

    if (driftPattern === 'rising') {
      tempOffset = -2.1 + progress * 2.4;
      humOffset = -5.5 + progress * 6.0;
      moistOffset = -0.6 + progress * 0.7;
    } else if (driftPattern === 'elevated') {
      tempOffset = -1.2 + progress * 1.5;
      humOffset = -3.0 + progress * 3.4;
      moistOffset = -0.3 + progress * 0.4;
    }

    const temperature = Number((baseTemp + tempOffset).toFixed(1));
    const humidity = Number((baseHumidity + humOffset).toFixed(1));
    const moisture = Number((baseMoisture + moistOffset).toFixed(1));

    const assessment = assessSpoilageRisk({
      temperature,
      humidity,
      moisture,
      storageDays,
      grainType,
    });

    points.push({
      timestamp: `2026-11-26T${label === 'Now' ? '23:45' : label}:00`,
      label,
      temperature,
      humidity,
      moisture,
      riskScore: assessment.score,
    });
  });

  return points;
}

export const INITIAL_ZONES: StorageZone[] = [
  {
    id: 'zone-a1',
    code: 'ZONE A1',
    name: 'North Silo · Basmati Rice',
    grainType: GrainType.Rice,
    variety: 'Pusa Basmati 1121',
    capacityTons: 320,
    storedTons: 285,
    temperature: 21.4,
    humidity: 56.8,
    moisture: 12.1,
    storageDays: 64,
    ventilationActive: true,
    dehumidifierActive: false,
    sensorNodeId: 'GG-NODE-A104',
    lastUpdated: '2 sec ago',
    history: buildHistorySeries(21.4, 56.8, 12.1, GrainType.Rice, 64, 'stable'),
  },
  {
    id: 'zone-a2',
    code: 'ZONE A2',
    name: 'East Bay · Sharbati Wheat',
    grainType: GrainType.Wheat,
    variety: 'MP Sharbati Grade-A',
    capacityTons: 350,
    storedTons: 310,
    temperature: 25.8,
    humidity: 66.4,
    moisture: 13.1,
    storageDays: 112,
    ventilationActive: true,
    dehumidifierActive: false,
    sensorNodeId: 'GG-NODE-A209',
    lastUpdated: '2 sec ago',
    history: buildHistorySeries(25.8, 66.4, 13.1, GrainType.Wheat, 112, 'elevated'),
  },
  {
    id: 'zone-b1',
    code: 'ZONE B1',
    name: 'Central Vault · Yellow Maize',
    grainType: GrainType.Maize,
    variety: 'Hybrid Yellow Dent',
    capacityTons: 280,
    storedTons: 240,
    temperature: 30.6,
    humidity: 76.2,
    moisture: 14.9,
    storageDays: 148,
    ventilationActive: false,
    dehumidifierActive: false,
    sensorNodeId: 'GG-NODE-B112',
    lastUpdated: '2 sec ago',
    history: buildHistorySeries(30.6, 76.2, 14.9, GrainType.Maize, 148, 'rising'),
  },
  {
    id: 'zone-b2',
    code: 'ZONE B2',
    name: 'South Annex · Tur Pulses',
    grainType: GrainType.Pulses,
    variety: 'Akola Pigeon Pea',
    capacityTons: 200,
    storedTons: 175,
    temperature: 22.9,
    humidity: 55.2,
    moisture: 11.2,
    storageDays: 52,
    ventilationActive: true,
    dehumidifierActive: true,
    sensorNodeId: 'GG-NODE-B207',
    lastUpdated: '2 sec ago',
    history: buildHistorySeries(22.9, 55.2, 11.2, GrainType.Pulses, 52, 'stable'),
  },
  {
    id: 'zone-c1',
    code: 'ZONE C1',
    name: 'West Stack · Parboiled Rice',
    grainType: GrainType.Rice,
    variety: 'Sona Masoori Parboiled',
    capacityTons: 300,
    storedTons: 265,
    temperature: 27.4,
    humidity: 69.5,
    moisture: 13.7,
    storageDays: 134,
    ventilationActive: false,
    dehumidifierActive: false,
    sensorNodeId: 'GG-NODE-C103',
    lastUpdated: '2 sec ago',
    history: buildHistorySeries(27.4, 69.5, 13.7, GrainType.Rice, 134, 'elevated'),
  },
  {
    id: 'zone-c2',
    code: 'ZONE C2',
    name: 'Dry Vault · Pearl Millet',
    grainType: GrainType.Millet,
    variety: 'Bajra HHB-67',
    capacityTons: 180,
    storedTons: 145,
    temperature: 20.8,
    humidity: 52.4,
    moisture: 11.4,
    storageDays: 41,
    ventilationActive: true,
    dehumidifierActive: false,
    sensorNodeId: 'GG-NODE-C215',
    lastUpdated: '2 sec ago',
    history: buildHistorySeries(20.8, 52.4, 11.4, GrainType.Millet, 41, 'stable'),
  },
];

export const INITIAL_INVENTORY: GrainBatch[] = [
  {
    id: 'batch-101',
    batchCode: 'GG-26-R104',
    grainType: GrainType.Rice,
    variety: 'Pusa Basmati 1121',
    quantityTons: 285,
    zoneId: 'zone-a1',
    zoneName: 'Zone A1 · North Silo',
    storageDate: '2026-09-23',
    moistureAtIntake: 12.0,
    currentMoisture: 12.1,
    supplierRegion: 'Karnal, Haryana',
  },
  {
    id: 'batch-102',
    batchCode: 'GG-26-W209',
    grainType: GrainType.Wheat,
    variety: 'MP Sharbati Grade-A',
    quantityTons: 310,
    zoneId: 'zone-a2',
    zoneName: 'Zone A2 · East Bay',
    storageDate: '2026-08-06',
    moistureAtIntake: 12.2,
    currentMoisture: 13.1,
    supplierRegion: 'Sehore, Madhya Pradesh',
  },
  {
    id: 'batch-103',
    batchCode: 'GG-26-M312',
    grainType: GrainType.Maize,
    variety: 'Hybrid Yellow Dent',
    quantityTons: 240,
    zoneId: 'zone-b1',
    zoneName: 'Zone B1 · Central Vault',
    storageDate: '2026-07-01',
    moistureAtIntake: 13.2,
    currentMoisture: 14.9,
    supplierRegion: 'Davangere, Karnataka',
  },
  {
    id: 'batch-104',
    batchCode: 'GG-26-P407',
    grainType: GrainType.Pulses,
    variety: 'Akola Pigeon Pea (Tur)',
    quantityTons: 175,
    zoneId: 'zone-b2',
    zoneName: 'Zone B2 · South Annex',
    storageDate: '2026-10-05',
    moistureAtIntake: 11.1,
    currentMoisture: 11.2,
    supplierRegion: 'Akola, Maharashtra',
  },
  {
    id: 'batch-105',
    batchCode: 'GG-26-R503',
    grainType: GrainType.Rice,
    variety: 'Sona Masoori Parboiled',
    quantityTons: 265,
    zoneId: 'zone-c1',
    zoneName: 'Zone C1 · West Stack',
    storageDate: '2026-07-15',
    moistureAtIntake: 12.8,
    currentMoisture: 13.7,
    supplierRegion: 'Raichur, Karnataka',
  },
  {
    id: 'batch-106',
    batchCode: 'GG-26-L615',
    grainType: GrainType.Millet,
    variety: 'Bajra HHB-67',
    quantityTons: 145,
    zoneId: 'zone-c2',
    zoneName: 'Zone C2 · Dry Vault',
    storageDate: '2026-10-16',
    moistureAtIntake: 11.3,
    currentMoisture: 11.4,
    supplierRegion: 'Bhiwani, Haryana',
  },
];

export const INITIAL_ALERTS: GrainAlert[] = [
  {
    id: 'alert-init-1',
    zoneId: 'zone-b1',
    zoneName: 'Central Vault · Yellow Maize',
    grainType: GrainType.Maize,
    title: 'Potential spoilage risk detected in Zone B1',
    metricLabel: 'Composite AI Risk / Moisture',
    metricValue: '84% Risk · 14.9% Moisture',
    severity: AlertSeverity.Critical,
    status: AlertStatus.Active,
    createdAt: '14 min ago',
    recommendedAction:
      'Activate Zone B1 aeration fans immediately, draw 1.5m core probe sample, and isolate damp top-layer maize.',
    autoGenerated: true,
  },
  {
    id: 'alert-init-2',
    zoneId: 'zone-b1',
    zoneName: 'Central Vault · Yellow Maize',
    grainType: GrainType.Maize,
    title: 'High humidity and thermal buildup detected',
    metricLabel: 'Ambient RH / Temp',
    metricValue: '76.2% RH · 30.6°C',
    severity: AlertSeverity.Critical,
    status: AlertStatus.Active,
    createdAt: '22 min ago',
    recommendedAction:
      'Engage dehumidification unit and check roof vents for nocturnal moisture ingress.',
    autoGenerated: true,
  },
  {
    id: 'alert-init-3',
    zoneId: 'zone-c1',
    zoneName: 'West Stack · Parboiled Rice',
    grainType: GrainType.Rice,
    title: 'Moisture level approaching warning threshold',
    metricLabel: 'Grain Moisture',
    metricValue: '13.7% (Safe ≤ 13.0%)',
    severity: AlertSeverity.Warning,
    status: AlertStatus.Active,
    createdAt: '48 min ago',
    recommendedAction:
      'Enable Zone C1 cross-ventilation fans and monitor dew-point spread over the next 6 hours.',
    autoGenerated: true,
  },
  {
    id: 'alert-init-4',
    zoneId: 'zone-a2',
    zoneName: 'East Bay · Sharbati Wheat',
    grainType: GrainType.Wheat,
    title: 'Humidity rising in East Bay',
    metricLabel: 'Ambient RH',
    metricValue: '66.4% RH',
    severity: AlertSeverity.Advisory,
    status: AlertStatus.Acknowledged,
    createdAt: '2 hr ago',
    recommendedAction:
      'Continue automated aeration cycle and inspect perimeter wall seals.',
    autoGenerated: true,
  },
];

export const SEVEN_DAY_TREND = [
  { day: 'Nov 20', avgTemp: 23.1, avgHumidity: 58.2, avgMoisture: 12.1, maxRisk: 34 },
  { day: 'Nov 21', avgTemp: 23.4, avgHumidity: 59.8, avgMoisture: 12.3, maxRisk: 39 },
  { day: 'Nov 22', avgTemp: 23.9, avgHumidity: 61.5, avgMoisture: 12.4, maxRisk: 46 },
  { day: 'Nov 23', avgTemp: 24.3, avgHumidity: 62.9, avgMoisture: 12.6, maxRisk: 55 },
  { day: 'Nov 24', avgTemp: 24.8, avgHumidity: 63.7, avgMoisture: 12.7, maxRisk: 64 },
  { day: 'Nov 25', avgTemp: 24.6, avgHumidity: 62.8, avgMoisture: 12.7, maxRisk: 76 },
  { day: 'Nov 26', avgTemp: 24.9, avgHumidity: 62.6, avgMoisture: 12.7, maxRisk: 84 },
];
