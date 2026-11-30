export interface PointsSettings {
  /** Amount spent to earn 1 point (e.g. 10 = 1 point per $10) */
  earnAmountPerPoint: number;
  /** Number of points equal to $1 (e.g. 10 = 10 points = $1) */
  pointsPerCurrency: number;
}

const STORAGE_KEY = "tafe_points_settings";

const DEFAULT_SETTINGS: PointsSettings = {
  earnAmountPerPoint: 10,
  pointsPerCurrency: 10,
};

export function getPointsSettings(): PointsSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<PointsSettings>;
    return {
      earnAmountPerPoint:
        parsed.earnAmountPerPoint && parsed.earnAmountPerPoint > 0
          ? Number(parsed.earnAmountPerPoint)
          : DEFAULT_SETTINGS.earnAmountPerPoint,
      pointsPerCurrency:
        parsed.pointsPerCurrency && parsed.pointsPerCurrency > 0
          ? Number(parsed.pointsPerCurrency)
          : DEFAULT_SETTINGS.pointsPerCurrency,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function savePointsSettings(settings: PointsSettings): PointsSettings {
  const clean: PointsSettings = {
    earnAmountPerPoint: Math.max(0.01, Number(settings.earnAmountPerPoint) || 10),
    pointsPerCurrency: Math.max(1, Number(settings.pointsPerCurrency) || 10),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  return clean;
}
