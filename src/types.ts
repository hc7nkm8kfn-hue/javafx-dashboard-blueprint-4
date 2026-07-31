export type UserRole = 'ADMIN' | 'ANALYST';

export type ReservoirStatus = 'OVERFLOW' | 'NORMAL' | 'WARNING' | 'CRITICAL';

export type ElNinoClass = 'STRONG' | 'MODERATE' | 'WEAK' | 'NEUTRAL' | 'LA_NINA';

export type AlgorithmType = 'SMA' | 'WMA' | 'EMA';

export interface User {
  id: number;
  username: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  failedAttempts: number;
  themePreference: 'dark' | 'light';
  createdDate: string;
}

export interface Reservoir {
  id: number;
  name: string;
  district: string;
  state: string;
  maxCapacityMcm: number; // Million Cubic Meters
  currentLevelMcm: number;
  deadStorageMcm: number;
  dangerLevelMcm: number;
  catchmentFactor: number; // Conversion factor for mm rainfall to MCM storage
  avgMonthlyOutflowMcm: number;
  damType: string;
  yearCommissioned: number;
  isActive: boolean;
}

export interface RainfallRecord {
  id: number;
  reservoirId: number;
  reservoirName: string;
  year: number;
  month: number; // 1 to 12
  rainfallMm: number;
  elNinoClass: ElNinoClass;
}

export interface PredictionResult {
  monthIndex: number;
  year: number;
  monthName: string;
  predictedRainfallMm: number;
  predictedLevelMcm: number;
  predictedLiveStorageMcm: number;
  percentageFull: number;
  isDepleted: boolean;
  status: ReservoirStatus;
}

export interface AlgorithmMetrics {
  smaMae: number;
  wmaMae: number;
  emaMae: number;
  bestAlgorithm: AlgorithmType;
}

export interface PredictionRun {
  id: number;
  timestamp: string;
  userId: number;
  userName: string;
  reservoirId: number;
  reservoirName: string;
  algorithm: AlgorithmType;
  windowSize: number;
  smoothingFactor: number;
  forecastMonths: number;
  maeScore: number;
  depletionMonth: string | null; // e.g. "March 2027" or "No Depletion in Horizon"
  results: PredictionResult[];
}

export interface SimulationScenario {
  id: number;
  name: string;
  reservoirId: number;
  rainfallOverrideMm: number;
  outflowOverrideMcm: number;
  elNinoOverride: ElNinoClass;
  estimatedDepletionMonths: number;
  createdDate: string;
}

export interface AuditLogEntry {
  id: number;
  timestamp: string;
  userName: string;
  action: string;
  entityType: string;
  description: string;
}
