import type { TipoAssento } from "../contracts/assentos";
import type {
  AgeBand,
  ComparisonKind,
  DisabilityType,
  PeriodPreset,
  RetentionUnit,
} from "./constants";

export interface DashboardFilter {
  preset: PeriodPreset;
  startDate?: string;
  endDate?: string;
  categoryIds?: string[];
  ageBands?: AgeBand[];
  neighborhoods?: string[];
  postalCodes?: string[];
  disabilityTypes?: DisabilityType[];
}

export interface ProtectedCount {
  value: number | null;
  suppressed: boolean;
  reason?: "SMALL_GROUP" | "COMPLEMENTARY";
}

export interface EventOccupancy {
  eventId: string;
  name: string;
  startsAt: string;
  categoryId: string;
  categoryName: string;
  netCapacity: number;
  blockedSeats: number;
  issuedTickets: number;
  validTickets: number;
  occupancyRate: number | null;
  predominantAgeBand: AgeBand | null;
  isPartial: boolean;
}

export interface TrendPoint {
  bucketStart: string;
  granularity: "WEEK" | "MONTH";
  occupancyRate: number | null;
}

export interface DashboardKpis {
  averageOccupancyRate: number | null;
  validTickets: number;
  eventCount: number;
  retentionRate: number | null;
  peopleWithDisability: ProtectedCount;
}

export interface DashboardOverview {
  generatedAt: string;
  range: { start: string; end: string };
  kpis: DashboardKpis;
  events: EventOccupancy[];
  trend: TrendPoint[];
  previousYearTrend: TrendPoint[] | null;
  insufficientData: boolean;
}

export interface AgeDistribution {
  items: { ageBand: AgeBand; count: ProtectedCount }[];
  predominantAgeBand: AgeBand | null;
  notInformed: ProtectedCount;
}

export interface LocationDistributionItem {
  neighborhood: string;
  postalCode: string | null;
  count: ProtectedCount;
}

export interface LocationDistribution {
  items: LocationDistributionItem[];
  notInformed: ProtectedCount;
}

export interface AccessibilityIndicator {
  totalPeople: ProtectedCount;
  byType: { type: DisabilityType; count: ProtectedCount }[];
}

export interface DashboardProfile {
  ageDistribution: AgeDistribution;
  locationDistribution: LocationDistribution;
}

export interface DashboardFilterOptions {
  categories: { id: string; name: string }[];
  neighborhoods: string[];
  postalCodes: string[];
}

export interface RetentionIndicator {
  rate: number | null;
  baseSize: ProtectedCount;
  returned: ProtectedCount;
  window: { value: number; unit: RetentionUnit };
  mostFrequentAgeBand: AgeBand | null;
}

export interface SeatTypeOccupancy {
  seatType: TipoAssento;
  registered: number;
  occupied: number;
  blocked: number;
  available: number;
}

export interface EventDetail extends EventOccupancy {
  totalSeats: number;
  seatsByType: SeatTypeOccupancy[];
  ageDistribution: AgeDistribution;
  locationDistribution: LocationDistribution;
  peopleWithDisability: ProtectedCount;
}

export interface ComparisonItem {
  id: string;
  label: string;
  occupancyRate: number | null;
  predominantAgeBand: AgeBand | null;
  peopleWithDisability: ProtectedCount;
}

export interface ComparisonResult {
  kind: ComparisonKind;
  items: ComparisonItem[];
}

export interface ComparisonItemInput {
  id?: string;
  startDate?: string;
  endDate?: string;
  label?: string;
}

export interface ComparisonRequest {
  kind: ComparisonKind;
  items: ComparisonItemInput[];
}

export interface ReportRequest {
  startDate: string;
  endDate: string;
  categoryId?: string;
  eventId?: string;
  comparePeriod?: { startDate: string; endDate: string };
}

export interface AnalyticalReport {
  title: string;
  generatedAt: string;
  generatedBy: string;
  parameters: {
    startDate: string;
    endDate: string;
    categoryId: string | null;
    eventId: string | null;
    comparePeriod: { startDate: string; endDate: string } | null;
  };
  eventsConsidered: { id: string; name: string }[];
  sections: { heading: string; body: string }[];
  conclusions: string[];
  reviewNotice: string;
}

export interface DashboardSettingsDto {
  defaultPeriodPreset: Exclude<PeriodPreset, "CUSTOM">;
  retention: { value: number; unit: RetentionUnit };
  version: number;
  updatedAt: string;
}

export interface UpdateDashboardSettingsDto {
  defaultPeriodPreset: Exclude<PeriodPreset, "CUSTOM">;
  retention: { value: number; unit: RetentionUnit };
  version: number;
}
