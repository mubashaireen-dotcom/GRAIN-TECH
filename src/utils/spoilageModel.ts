import {
  GrainType,
  RiskFactorBreakdown,
  RiskLevel,
  SpoilageAssessment,
} from '../types/grain';

export interface GrainThresholds {
  safeMoisture: number;
  warningMoisture: number;
  criticalMoisture: number;
  idealTempMax: number;
  warningTemp: number;
  criticalTemp: number;
  safeHumidity: number;
  warningHumidity: number;
  criticalHumidity: number;
}

export const GRAIN_THRESHOLDS: Record<GrainType, GrainThresholds> = {
  [GrainType.Rice]: {
    safeMoisture: 13.0,
    warningMoisture: 13.8,
    criticalMoisture: 14.8,
    idealTempMax: 24.0,
    warningTemp: 28.0,
    criticalTemp: 32.0,
    safeHumidity: 62.0,
    warningHumidity: 70.0,
    criticalHumidity: 78.0,
  },
  [GrainType.Wheat]: {
    safeMoisture: 12.5,
    warningMoisture: 13.4,
    criticalMoisture: 14.4,
    idealTempMax: 22.0,
    warningTemp: 26.5,
    criticalTemp: 31.0,
    safeHumidity: 60.0,
    warningHumidity: 68.0,
    criticalHumidity: 76.0,
  },
  [GrainType.Maize]: {
    safeMoisture: 13.0,
    warningMoisture: 14.0,
    criticalMoisture: 15.2,
    idealTempMax: 23.0,
    warningTemp: 27.5,
    criticalTemp: 32.0,
    safeHumidity: 62.0,
    warningHumidity: 70.0,
    criticalHumidity: 78.0,
  },
  [GrainType.Pulses]: {
    safeMoisture: 11.5,
    warningMoisture: 12.5,
    criticalMoisture: 13.6,
    idealTempMax: 22.0,
    warningTemp: 26.0,
    criticalTemp: 30.5,
    safeHumidity: 58.0,
    warningHumidity: 66.0,
    criticalHumidity: 74.0,
  },
  [GrainType.Millet]: {
    safeMoisture: 12.0,
    warningMoisture: 13.0,
    criticalMoisture: 14.0,
    idealTempMax: 25.0,
    warningTemp: 29.0,
    criticalTemp: 33.5,
    safeHumidity: 60.0,
    warningHumidity: 69.0,
    criticalHumidity: 77.0,
  },
};

/**
 * Computes approximate dew point using the Magnus-Tetens formula.
 */
export function calculateDewPoint(tempC: number, relativeHumidity: number): number {
  const rh = Math.max(5, Math.min(100, relativeHumidity));
  const a = 17.27;
  const b = 237.7;
  const alpha = (a * tempC) / (b + tempC) + Math.log(rh / 100);
  const dewPoint = (b * alpha) / (a - alpha);
  return Number(dewPoint.toFixed(1));
}

/**
 * Explainable heuristic spoilage risk engine grounded in post-harvest grain
 * equilibrium moisture, fungal proliferation windows, and thermal respiration.
 */
export function assessSpoilageRisk(params: {
  temperature: number;
  humidity: number;
  moisture: number;
  storageDays: number;
  grainType: GrainType;
  ventilationActive?: boolean;
}): SpoilageAssessment {
  const {
    temperature,
    humidity,
    moisture,
    storageDays,
    grainType,
    ventilationActive = false,
  } = params;

  const t = GRAIN_THRESHOLDS[grainType];
  const dewPointC = calculateDewPoint(temperature, humidity);
  const condensationMarginC = Number((temperature - dewPointC).toFixed(1));

  // 1. Grain Moisture Stress (0 - 34 pts)
  let moisturePts = 0;
  if (moisture <= t.safeMoisture) {
    moisturePts = Math.max(0, (moisture / t.safeMoisture) * 6);
  } else if (moisture <= t.warningMoisture) {
    const ratio = (moisture - t.safeMoisture) / (t.warningMoisture - t.safeMoisture);
    moisturePts = 6 + ratio * 13;
  } else {
    const excess = (moisture - t.warningMoisture) / Math.max(0.5, t.criticalMoisture - t.warningMoisture);
    moisturePts = 19 + Math.min(15, excess * 15);
  }

  // 2. Relative Humidity & Dew-Point Factor (0 - 28 pts)
  let humidityPts = 0;
  if (humidity <= t.safeHumidity) {
    humidityPts = Math.max(0, (humidity / t.safeHumidity) * 5);
  } else if (humidity <= t.warningHumidity) {
    const ratio = (humidity - t.safeHumidity) / (t.warningHumidity - t.safeHumidity);
    humidityPts = 5 + ratio * 11;
  } else {
    const excess = (humidity - t.warningHumidity) / Math.max(2, t.criticalHumidity - t.warningHumidity);
    humidityPts = 16 + Math.min(12, excess * 12);
  }
  if (condensationMarginC <= 4.0) {
    humidityPts = Math.min(28, humidityPts + (4.0 - condensationMarginC) * 1.5);
  }

  // 3. Temperature Respiration & Mold Window (0 - 24 pts)
  let tempPts = 0;
  if (temperature <= t.idealTempMax) {
    tempPts = Math.max(0, ((temperature - 10) / Math.max(5, t.idealTempMax - 10)) * 5);
  } else if (temperature <= t.warningTemp) {
    const ratio = (temperature - t.idealTempMax) / (t.warningTemp - t.idealTempMax);
    tempPts = 5 + ratio * 9;
  } else {
    const excess = (temperature - t.warningTemp) / Math.max(2, t.criticalTemp - t.warningTemp);
    tempPts = 14 + Math.min(10, excess * 10);
  }

  // 4. Storage Duration Compounding (0 - 14 pts)
  const durationBase = Math.min(1, Math.max(0, storageDays / 210));
  // Duration amplifies risk faster when moisture or humidity is elevated
  const conditionMultiplier = moisture > t.safeMoisture || humidity > t.safeHumidity ? 1.0 : 0.45;
  const durationPts = durationBase * 14 * conditionMultiplier;

  let rawScore = moisturePts + humidityPts + tempPts + durationPts;

  // Compounding synergy when both warmth (>27°C) and high humidity (>70%) coincide
  if (temperature > t.warningTemp && humidity > t.warningHumidity) {
    rawScore += 6;
  }

  // Active aeration slightly mitigates microclimate buildup
  if (ventilationActive && rawScore > 12) {
    rawScore -= 4;
  }

  const score = Math.round(Math.max(4, Math.min(99, rawScore)));

  let level = RiskLevel.Low;
  if (score >= 65) {
    level = RiskLevel.High;
  } else if (score >= 35) {
    level = RiskLevel.Moderate;
  }

  const totalPts = Math.max(1, moisturePts + humidityPts + tempPts + durationPts);

  const factors: RiskFactorBreakdown[] = [
    {
      id: 'moisture',
      label: 'Grain Moisture Content',
      points: Number(moisturePts.toFixed(1)),
      maxPoints: 34,
      sharePercent: Math.round((moisturePts / totalPts) * 100),
      status:
        moisture >= t.criticalMoisture || moisture > t.warningMoisture
          ? 'Critical'
          : moisture > t.safeMoisture
          ? 'Elevated'
          : 'Nominal',
      detail:
        moisture > t.safeMoisture
          ? `${moisture.toFixed(1)}% exceeds ${grainType} safe equilibrium threshold (${t.safeMoisture.toFixed(1)}%) by +${(moisture - t.safeMoisture).toFixed(1)}%.`
          : `${moisture.toFixed(1)}% is within the safe ${grainType} storage limit (≤ ${t.safeMoisture.toFixed(1)}%).`,
    },
    {
      id: 'humidity',
      label: 'Ambient Relative Humidity',
      points: Number(humidityPts.toFixed(1)),
      maxPoints: 28,
      sharePercent: Math.round((humidityPts / totalPts) * 100),
      status:
        humidity > t.warningHumidity || condensationMarginC <= 3.5
          ? 'Critical'
          : humidity > t.safeHumidity
          ? 'Elevated'
          : 'Nominal',
      detail:
        humidity > t.safeHumidity
          ? `${humidity.toFixed(1)}% RH promotes hygroscopic moisture absorption; dew-point margin is ${condensationMarginC.toFixed(1)}°C.`
          : `${humidity.toFixed(1)}% RH keeps equilibrium moisture stable with a ${condensationMarginC.toFixed(1)}°C dew-point buffer.`,
    },
    {
      id: 'temperature',
      label: 'Warehouse Temperature',
      points: Number(tempPts.toFixed(1)),
      maxPoints: 24,
      sharePercent: Math.round((tempPts / totalPts) * 100),
      status:
        temperature > t.warningTemp
          ? 'Critical'
          : temperature > t.idealTempMax
          ? 'Elevated'
          : 'Nominal',
      detail:
        temperature > t.idealTempMax
          ? `${temperature.toFixed(1)}°C accelerates grain respiration and Aspergillus/Penicillium fungal growth.`
          : `${temperature.toFixed(1)}°C maintains low metabolic respiration and suppresses insect development.`,
    },
    {
      id: 'duration',
      label: 'Storage Duration Exposure',
      points: Number(durationPts.toFixed(1)),
      maxPoints: 14,
      sharePercent: Math.round((durationPts / totalPts) * 100),
      status:
        storageDays > 150 && (moisture > t.safeMoisture || humidity > t.safeHumidity)
          ? 'Critical'
          : storageDays > 120
          ? 'Elevated'
          : 'Nominal',
      detail: `${storageDays} days stored in current microclimate${
        moisture > t.safeMoisture ? ' with compounding moisture exposure' : ''
      }.`,
    },
  ];

  // Sort factors by contribution descending for clarity in explanation
  const sortedByImpact = [...factors].sort((a, b) => b.points - a.points);
  const primaryDriver = sortedByImpact[0];
  const secondaryDriver = sortedByImpact[1];

  let summaryExplanation = '';
  if (level === RiskLevel.High) {
    summaryExplanation = `High spoilage risk (${score}%) is primarily driven by ${primaryDriver.label.toLowerCase()} (${primaryDriver.detail.toLowerCase()}) combined with ${secondaryDriver.label.toLowerCase()}. Immediate intervention is needed to prevent localized heating and mold proliferation.`;
  } else if (level === RiskLevel.Moderate) {
    summaryExplanation = `Moderate risk (${score}%) stems mainly from ${primaryDriver.label.toLowerCase()} and ${secondaryDriver.label.toLowerCase()}. While widespread spoilage has not occurred, prolonged exposure under these conditions reduces safe storage stability.`;
  } else {
    summaryExplanation = `Low spoilage risk (${score}%). ${grainType} storage parameters remain inside safe post-harvest thresholds, keeping fungal respiration and moisture migration suppressed.`;
  }

  // Estimate remaining safe storage window (days)
  const estimatedSafeDays = Math.max(
    3,
    Math.round(
      level === RiskLevel.High
        ? Math.max(3, 18 - (score - 65) * 0.4)
        : level === RiskLevel.Moderate
        ? Math.max(18, 65 - (score - 35) * 1.4)
        : Math.max(75, 190 - score * 2.5)
    )
  );

  // Build targeted, non-generic preventive recommendations
  const recommendations: string[] = [];

  if (humidity > t.safeHumidity) {
    recommendations.push(
      `Improve cross-ventilation and engage dehumidification to bring relative humidity below ${t.safeHumidity.toFixed(0)}% RH.`
    );
  }
  if (condensationMarginC <= 4.5) {
    recommendations.push(
      `Inspect roof trusses, outer walls, and grain surface top-layer for condensation (dew-point spread is only ${condensationMarginC.toFixed(1)}°C).`
    );
  }
  if (moisture > t.safeMoisture) {
    recommendations.push(
      `Draw multi-depth moisture probe samples (0.5m and 1.5m) and schedule aeration or supplemental drying to lower ${grainType} moisture to ≤ ${t.safeMoisture.toFixed(1)}%.`
    );
  }
  if (temperature > t.idealTempMax) {
    recommendations.push(
      `Run ambient night-air cooling cycles when external air drops below ${Math.max(18, temperature - 4).toFixed(0)}°C to dissipate core stack heat.`
    );
  }
  if (storageDays > 120) {
    recommendations.push(
      `Rotate stock (FIFO) and perform visual/odor inspection of ${storageDays}-day-old stacks for caking or hotspots.`
    );
  }
  if (!ventilationActive && score >= 35) {
    recommendations.push(
      `Activate automated bay circulation fans immediately to eliminate stagnant humid air pockets.`
    );
  }
  if (recommendations.length === 0) {
    recommendations.push(
      `Maintain current aeration schedule and continue automated 15-minute telemetry logging.`,
      `Verify sensor probe calibration during routine fortnightly warehouse walkthrough.`
    );
  }

  return {
    score,
    level,
    dewPointC,
    condensationMarginC,
    safeMoistureLimit: t.safeMoisture,
    estimatedSafeDays,
    summaryExplanation,
    factors,
    recommendations,
  };
}
