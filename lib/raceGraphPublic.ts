import { huanglong2027Display } from "./huanglong2027Display.ts";
import { registrationDisplay } from "./registrationDisplay.ts";
import {
  PUBLIC_RACE_GRAPH_SCHEMA_VERSION,
  type PublicRaceCategory,
  type PublicRaceDetail,
  type PublicRaceDetailResponse,
  type PublicRaceErrorResponse,
  type PublicRaceListResponse,
  type PublicRaceLocation,
  type PublicRaceGuide,
  type PublicRaceStrategy,
  type PublicAccommodationRecommendation,
} from "../types/publicRaceGraph.ts";
import type { CoursePoint, CoursePointDataStatus } from "../types/event.ts";
import { evaluatePrePublishFactGate, type PrePublishRaceGraphRecord } from "./prePublishFactGate.ts";
import { validateCoursePointDataStatus, validateTrailCoursePoints } from "./trailCoursePoints.ts";
import { getRaceEditorialContent } from "../data/race-guides/index.ts";
import type { RaceEditorialContent, RaceStrategyContent } from "../types/raceDetail.ts";
import { getRaceAccommodationRecommendations } from "../data/accommodations/index.ts";

type CanonicalGovernance = {
  verified?: boolean | null;
  verificationStatus?: string | null;
  internalFlags?: string[] | null;
  missingFields?: string[] | null;
  fieldSources?: Record<string, { sourceType?: string | null; sourceName?: string | null; updatedAt?: string | null }> | null;
  mergeTrace?: Array<{
    field?: string | null;
    selectedSource?: string | null;
    candidates?: unknown[] | null;
  }> | null;
  publicationGate?: import("../types/event.ts").PrePublishFactGate | null;
  sources: import("../types/event.ts").SourceRecord[];
};

type CanonicalEvent = {
  eventId: string;
  eventType: PublicRaceDetail["raceType"];
  lifecycleStatus: string;
  updatedAt: string;
  governance: CanonicalGovernance;
};

type CanonicalEdition = {
  editionId: string;
  eventId: string;
  editionName: string;
  editionYear: number;
  raceDate?: string | null;
  endDate?: string | null;
  coverImage?: string | null;
  heroImage?: string | null;
  primaryCategoryId?: string | null;
  country: string;
  province?: string | null;
  city?: string | null;
  district?: string | null;
  venue?: string | null;
  registrationOpenDate?: string | null;
  registrationCloseDate?: string | null;
  timezone?: string | null;
  registrationStatus: PublicRaceDetail["registrationStatus"];
  registrationUrl?: string | null;
  lifecycleStatus: string;
  updatedAt: string;
  governance: CanonicalGovernance;
};

type CanonicalCategory = {
  categoryId: string;
  editionId: string;
  categoryName: string;
  shortName?: string | null;
  distanceKm: number | null;
  elevationGain?: number | null;
  elevationLoss?: number | null;
  cutoffTimeHours?: number | null;
  startAt?: string | null;
  startTimes?: string[] | null;
  startLocation?: string | null;
  finishLocation?: string | null;
  registrationUrl?: string | null;
  displayOrder: number;
  coursePoints?: CoursePoint[] | null;
  coursePointDataStatus?: CoursePointDataStatus | null;
  updatedAt: string;
  governance: CanonicalGovernance;
};

type CanonicalRecord = {
  event: CanonicalEvent;
  edition: CanonicalEdition;
  categories: CanonicalCategory[];
};

type CanonicalSnapshot = {
  schemaVersion: "race-graph-v1";
  generatedAt: string;
  records: CanonicalRecord[];
};

type PublicResult<T> = { status: 200; body: T } | { status: 404 | 500; body: PublicRaceErrorResponse };

const INTERNAL_NON_PRODUCTION_FLAGS = new Set([
  "foundation_fixture",
  "test_only",
  "non_production_fixture",
  "not_production_data",
  "do_not_publish",
]);

export function createPublicRaceListResult(input: unknown, now = Date.now()): PublicResult<PublicRaceListResponse> {
  try {
    const snapshot = parseCanonicalSnapshot(input);
    return {
      status: 200,
      body: {
        schemaVersion: PUBLIC_RACE_GRAPH_SCHEMA_VERSION,
        dataUpdatedAt: getDataUpdatedAt(snapshot),
        races: snapshot.records
          .filter(isEditionPublishable)
          .map(record => toPublicRaceDetail(record, now))
          .map(({ categories: _categories, raceGuide: _raceGuide, raceStrategy: _raceStrategy, accommodationRecommendations: _accommodationRecommendations, ...race }) => race)
          .sort(compareRaceListItems),
      },
    };
  } catch {
    return canonicalUnavailable();
  }
}

export function createPublicRaceDetailResult(
  input: unknown,
  editionId: string,
  now = Date.now(),
): PublicResult<PublicRaceDetailResponse> {
  try {
    const snapshot = parseCanonicalSnapshot(input);
    const record = snapshot.records.find(
      (candidate) => candidate.edition.editionId === editionId && isEditionPublishable(candidate),
    );

    if (!record) {
      return {
        status: 404,
        body: {
          schemaVersion: PUBLIC_RACE_GRAPH_SCHEMA_VERSION,
          error: { code: "race_not_found", message: "Race edition not found." },
        },
      };
    }

    return {
      status: 200,
      body: {
        schemaVersion: PUBLIC_RACE_GRAPH_SCHEMA_VERSION,
        dataUpdatedAt: getDataUpdatedAt(snapshot),
        race: toPublicRaceDetail(record, now),
      },
    };
  } catch {
    return canonicalUnavailable();
  }
}

export function isEditionPublishable(record: CanonicalRecord): boolean {
  const { event, edition, categories } = record;
  if (!event || !edition || !Array.isArray(categories)) return false;
  if (!isNonEmptyString(event.eventId) || !isNonEmptyString(edition.editionId)) return false;
  if (edition.eventId !== event.eventId || !isNonEmptyString(edition.editionName)) return false;
  if (event.lifecycleStatus !== "active" || edition.lifecycleStatus !== "active") return false;
  if (edition.raceDate !== null && edition.raceDate !== undefined && !isValidDateOnly(edition.raceDate)) return false;
  if (edition.endDate !== null && edition.endDate !== undefined) {
    if (!isValidDateOnly(edition.raceDate) || !isValidDateOnly(edition.endDate) || edition.endDate < edition.raceDate) return false;
  }
  if (!isGovernancePublishable(event.governance) || !isGovernancePublishable(edition.governance)) return false;
  if (!evaluatePrePublishFactGate(record as PrePublishRaceGraphRecord).publishable) return false;

  const publicCategories = categories.filter((category) => isCategoryPublishable(category, edition));
  if (edition.primaryCategoryId && !publicCategories.some(({ categoryId }) => categoryId === edition.primaryCategoryId)) {
    return false;
  }

  return true;
}

export function formatLocationDisplay(location: PublicRaceLocation): string {
  const candidates = [location.province, location.city, location.district].filter(isNonEmptyString);
  const segments: string[] = [];

  for (const candidate of candidates) {
    const normalized = normalizeAdministrativeName(candidate);
    if (!segments.some((segment) => normalizeAdministrativeName(segment) === normalized)) segments.push(candidate);
  }

  const venue = stripLeadingLocationParts(location.venue, [location.country, ...segments]);
  if (venue && !segments.some((segment) => normalizeAdministrativeName(segment) === normalizeAdministrativeName(venue))) {
    segments.push(venue);
  }

  if (segments.length === 0 && isNonEmptyString(location.country)) return location.country;
  return segments.join(" · ");
}

export function formatDateDisplay(raceDate: string | null, endDate: string | null): string {
  if (!raceDate) return "日期待公布";
  const start = parseDateParts(raceDate);
  const end = endDate ? parseDateParts(endDate) : null;
  if (!start || (endDate && !end)) return raceDate;
  if (!end || raceDate === endDate) return `${start.month}月${start.day}日`;
  if (start.year === end.year && start.month === end.month) return `${start.month}月${start.day}–${end.day}日`;
  if (start.year === end.year) return `${start.month}月${start.day}日–${end.month}月${end.day}日`;
  return `${start.year}年${start.month}月${start.day}日–${end.year}年${end.month}月${end.day}日`;
}

function parseCanonicalSnapshot(input: unknown): CanonicalSnapshot {
  if (!isObject(input) || input.schemaVersion !== "race-graph-v1" || !isNonEmptyString(input.generatedAt)) {
    throw new Error("invalid_canonical_snapshot");
  }
  if (!Array.isArray(input.records) || !input.records.every(isRaceGraphRecordShape)) {
    throw new Error("invalid_canonical_records");
  }
  return input as CanonicalSnapshot;
}

function isRaceGraphRecordShape(value: unknown): value is CanonicalRecord {
  return isObject(value) && isObject(value.event) && isObject(value.edition) && Array.isArray(value.categories);
}

function toPublicRaceDetail(record: CanonicalRecord, now: number): PublicRaceDetail {
  const { event, edition } = record;
  const location: PublicRaceLocation = {
    country: edition.country,
    province: edition.province ?? null,
    city: edition.city ?? null,
    district: edition.district ?? null,
    venue: edition.venue ?? null,
  };

  const editorialContent = getRaceEditorialContent(event.eventId);
  const raceStrategy = editorialContent?.raceStrategy ?? null;
  const raceStrategyCategoryId = raceStrategy?.categoryId ?? null;
  const categories = record.categories
    .filter((category) => isCategoryPublishable(category, edition))
    .sort((left, right) => left.displayOrder - right.displayOrder || left.categoryId.localeCompare(right.categoryId))
    .map((category) => toPublicCategory(category, edition.primaryCategoryId ?? null));

  return {
    editionId: edition.editionId,
    eventId: event.eventId,
    slug: edition.editionId,
    name: edition.editionName,
    raceType: event.eventType,
    raceDate: edition.raceDate ?? null,
    endDate: edition.endDate ?? null,
    dateDisplay: formatDateDisplay(edition.raceDate ?? null, edition.endDate ?? null),
    location,
    locationDisplay: formatLocationDisplay(location),
    coverImage: edition.coverImage ?? null,
    heroImage: edition.heroImage ?? null,
    registrationStatus: registrationDisplay(edition, now),
    registrationUrl: edition.registrationUrl ?? null,
    categories: huanglong2027Display(edition, categories),
    raceGuide: toPublicRaceGuide(editorialContent),
    raceStrategy: raceStrategyCategoryId === edition.primaryCategoryId
      && record.categories.some(({ categoryId }) => categoryId === raceStrategyCategoryId)
      ? toPublicRaceStrategy(raceStrategy)
      : null,
    accommodationRecommendations: getRaceAccommodationRecommendations(edition.editionId).map(
      ({ hotel, recommendation }): PublicAccommodationRecommendation => ({
        recommendationId: recommendation.recommendationId,
        hotelId: hotel.hotelId,
        hotelName: hotel.hotelName,
        reasonType: recommendation.reasonType,
        recommendationTitle: recommendation.recommendationTitle,
        recommendationReason: recommendation.recommendationReason,
        displayOrder: recommendation.displayOrder,
        actions: hotel.actions,
      }),
    ),
  };
}

export function toPublicRaceGuide(content: RaceEditorialContent | null): PublicRaceGuide | null {
  if (!content) return null;

  const runnerFitItems = content.suitability.items.map((item) => ({
    title: item.title,
    body: item.paragraphs.map(({ text }) => text),
  }));

  return {
    opening: {
      title: content.impression.title,
      body: content.impression.paragraphs.map(({ text }) => text),
    },
    judgment: {
      title: content.viewpoint.title,
      body: content.viewpoint.paragraphs.map(({ text }) => text),
    },
    experiences: content.evidence.sections.map((section) => ({
      title: section.title,
      body: section.paragraphs,
      conclusion: section.emphasis || null,
    })),
    runnerFit: runnerFitItems.length > 0
      ? {
          title: content.suitability.title,
          introduction: content.suitability.introduction || null,
          items: runnerFitItems,
        }
      : null,
    closing: content.transition ?? null,
  };
}

export function toPublicRaceStrategy(content: RaceStrategyContent | null): PublicRaceStrategy | null {
  if (!content) return null;

  return {
    categoryId: content.categoryId,
    eyebrow: content.eyebrow,
    title: content.title,
    scopeNote: content.scopeNote,
    items: content.sections.map((section) => ({
      number: section.number,
      title: section.title,
      paragraphs: section.paragraphs.map((paragraph) => ({
        text: paragraph.text,
        emphasis: paragraph.emphasis === true,
      })),
    })),
    closing: content.closing ?? null,
  };
}

function toPublicCategory(category: CanonicalCategory, primaryCategoryId: string | null): PublicRaceCategory {
  return {
    categoryId: category.categoryId,
    name: category.categoryName,
    shortName: category.shortName ?? null,
    distanceKm: category.distanceKm,
    elevationGain: category.elevationGain ?? null,
    elevationLoss: category.elevationLoss ?? null,
    // WeChat 1.0.1 prints fractional hours verbatim. Keep 130 minutes in
    // Canonical and show the exact duration and wave basis in this guide.
    cutoffTimeHours: category.categoryId === "west-lake-half-marathon-2027-half-marathon"
      ? null
      : category.cutoffTimeHours ?? null,
    startAt: category.startAt ?? null,
    startTimes: category.startTimes?.length ? [...category.startTimes] : null,
    startLocation: category.categoryId === "beijing-marathon-2026-marathon"
      && category.startLocation === "Tian'anmen Square"
      ? "天安门广场"
      : category.startLocation ?? null,
    finishLocation: category.categoryId === "beijing-marathon-2026-marathon"
      && category.finishLocation === "Landscape Avenue, Central Area of Beijing Olympic Park"
      ? "奥林匹克公园中心区景观大道"
      : category.finishLocation ?? null,
    registrationUrl: category.registrationUrl ?? null,
    displayOrder: category.displayOrder,
    isPrimaryCategory: category.categoryId === primaryCategoryId,
    coursePoints: category.coursePoints === null || category.coursePoints === undefined
      ? null
      : [...category.coursePoints]
          .sort((left, right) => left.displayOrder - right.displayOrder || left.pointId.localeCompare(right.pointId))
          .map((point) => ({
            pointId: point.pointId,
            type: point.type,
            name: point.name,
            displayOrder: point.displayOrder,
            distanceKm: point.distanceKm,
            cutoffAt: point.cutoffAt,
            services: point.services === null ? null : [...point.services],
          })),
    coursePointDataStatus: category.coursePointDataStatus ?? "unknown",
  };
}

function isCategoryPublishable(category: CanonicalCategory, edition: CanonicalEdition): boolean {
  return Boolean(
    category
      && isNonEmptyString(category.categoryId)
      && category.editionId === edition.editionId
      && isNonEmptyString(category.categoryName)
      && Number.isFinite(category.displayOrder)
      && isOptionalNonNegativeFiniteNumber(category.elevationLoss)
      && validateTrailCoursePoints(category.categoryId, category.coursePoints).length === 0
      && validateCoursePointDataStatus(
        category.categoryId,
        category.coursePoints,
        category.coursePointDataStatus,
      ).length === 0
      && isCategoryGovernancePublishable(category, edition),
  );
}

function isCategoryGovernancePublishable(category: CanonicalCategory, edition: CanonicalEdition): boolean {
  const governance = category.governance;
  if (!governance) return false;
  const flags = governance.internalFlags ?? [];
  if (flags.some(flag => flag === "start_location_conflict_needs_review" || flag === "finish_location_conflict_needs_review")
    || governance.mergeTrace?.some(({ field, selectedSource, candidates }) =>
      (field === "startLocation" || field === "finishLocation") && selectedSource === "placeholder" && (candidates?.length ?? 0) > 1)) {
    return false;
  }
  if (isGovernancePublishable(governance)) return true;
  if (governance.verificationStatus !== "pending") return false;
  if (hasVerifiedCoreWithMissingLocations(category, edition)) return true;

  if (flags.length === 0 || flags.some((flag) => INTERNAL_NON_PRODUCTION_FLAGS.has(flag))) return false;
  if (flags.some((flag) => !flag.endsWith("_conflict_needs_review"))) return false;
  if (!governance.sources.some(({ sourceType }) => sourceType === "official")) return false;

  if (!isPositiveFiniteNumber(category.distanceKm) || !isPositiveFiniteNumber(category.cutoffTimeHours)) return false;
  if (!isNonEmptyString(category.startLocation) || !isNonEmptyString(category.finishLocation)) return false;
  if (governance.fieldSources?.distanceKm?.sourceType !== "official") return false;
  if (governance.fieldSources?.cutoffTimeHours?.sourceType !== "official") return false;
  if (!hasMatchingOfficialRawFact(governance, "startLocation", category.startLocation)) return false;
  if (!hasMatchingOfficialRawFact(governance, "finishLocation", category.finishLocation)) return false;

  const conflicts = (governance.mergeTrace ?? []).filter(
    ({ selectedSource, candidates }) => selectedSource === "placeholder" && (candidates?.length ?? 0) > 1,
  );
  if (conflicts.length === 0) return false;

  const categoryFacts = category as unknown as Record<string, unknown>;
  return conflicts.every(({ field }) =>
    isNonEmptyString(field)
      && (governance.missingFields ?? []).includes(field)
      && categoryFacts[field] == null
      && field !== "distanceKm"
      && field !== "cutoffTimeHours"
      && field !== "startLocation"
      && field !== "finishLocation");
}

function hasVerifiedCoreWithMissingLocations(category: CanonicalCategory, edition: CanonicalEdition): boolean {
  const { governance } = category;
  const missing = governance.missingFields ?? [];
  const locationFields = ["startLocation", "finishLocation"] as const;
  if (!edition.raceDate || governance.internalFlags?.length) return false;
  if (governance.mergeTrace?.some(({ selectedSource }) => selectedSource === "placeholder")) return false;
  if (!missing.some(field => field === "startLocation" || field === "finishLocation")) return false;
  if (missing.some(field => field !== "startLocation" && field !== "finishLocation"
    && !(field === "coursePoints" && category.coursePoints == null))) return false;

  const times = category.startTimes;
  if (!isPositiveFiniteNumber(category.distanceKm) || !isPositiveFiniteNumber(category.cutoffTimeHours)) return false;
  if (!isOptionalNonNegativeFiniteNumber(category.elevationGain)) return false;
  if (!Array.isArray(times) || times.length === 0) return false;
  const raceDate = edition.raceDate;
  const endDate = edition.endDate ?? raceDate;
  if (times.some(time => {
    if (!isNonEmptyString(time)) return true;
    const day = time.slice(0, 10);
    return !Number.isFinite(Date.parse(time)) || day < raceDate || day > endDate;
  })) return false;
  if (category.startAt != null && (times.length !== 1 || category.startAt !== times[0])) return false;

  const directSources = governance.sources.filter(({ sourceType, sourceRecordId, sourceUrl, rawData }) =>
    (sourceType === "official" || sourceType === "registration_platform")
      && isNonEmptyString(sourceRecordId)
      && isNonEmptyString(sourceUrl)
      && rawData?.editionYear === edition.editionYear
      && rawData.categoryId === category.categoryId,
  );
  const hasBoundFact = (field: string, value: string | number | string[]): boolean => {
    const binding = governance.fieldSources?.[field];
    return directSources.some(({ sourceType, sourceName, rawData }) => {
      if (binding?.sourceType !== sourceType || binding.sourceName !== sourceName) return false;
      const observed = rawData?.[field];
      return Array.isArray(value)
        ? Array.isArray(observed) && observed.length === value.length && value.every((item, index) => item === observed[index])
        : observed === value;
    });
  };
  if (!hasBoundFact("categoryName", category.categoryName)
    || !hasBoundFact("distanceKm", category.distanceKm)
    || !hasBoundFact("cutoffTimeHours", category.cutoffTimeHours)
    || !hasBoundFact("startTimes", times)) return false;
  if (category.elevationGain != null && !hasBoundFact("elevationGain", category.elevationGain)) return false;
  if (category.elevationLoss != null && !hasBoundFact("elevationLoss", category.elevationLoss)) return false;
  if (category.registrationUrl != null && !hasBoundFact("registrationUrl", category.registrationUrl)) return false;

  return locationFields.every(field => {
    const value = category[field];
    const observations = directSources.map(source => source.rawData?.[field]).filter(isNonEmptyString);
    if (value == null) return missing.includes(field) && !governance.fieldSources?.[field] && observations.length === 0;
    return isNonEmptyString(value) && !missing.includes(field) && hasBoundFact(field, value)
      && observations.every(observed => observed === value);
  });
}

function hasMatchingOfficialRawFact(
  governance: CanonicalGovernance,
  field: string,
  value: string,
): boolean {
  return governance.sources.some(({ sourceType, rawData }) =>
    sourceType === "official" && rawData?.[field] === value);
}

function isPositiveFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function isOptionalNonNegativeFiniteNumber(value: unknown): value is number | null | undefined {
  return value === undefined || value === null
    || (typeof value === "number" && Number.isFinite(value) && value >= 0);
}

function isGovernancePublishable(governance: CanonicalGovernance): boolean {
  if (!governance || governance.verified !== true) return false;
  if (governance.verificationStatus !== "verified" && governance.verificationStatus !== "auto_verified") return false;
  return !(governance.internalFlags ?? []).some((flag) => INTERNAL_NON_PRODUCTION_FLAGS.has(flag));
}

function getDataUpdatedAt(snapshot: CanonicalSnapshot): string {
  const timestamps = [snapshot.generatedAt];
  for (const { event, edition, categories } of snapshot.records) {
    timestamps.push(event.updatedAt, edition.updatedAt, ...categories.map(({ updatedAt }) => updatedAt));
  }
  return timestamps.filter(isNonEmptyString).sort().at(-1) ?? snapshot.generatedAt;
}

function compareRaceListItems(
  left: Pick<PublicRaceDetail, "raceDate" | "editionId">,
  right: Pick<PublicRaceDetail, "raceDate" | "editionId">,
): number {
  return (left.raceDate ?? "9999-12-31").localeCompare(right.raceDate ?? "9999-12-31")
    || left.editionId.localeCompare(right.editionId);
}

function canonicalUnavailable(): PublicResult<never> {
  return {
    status: 500,
    body: {
      schemaVersion: PUBLIC_RACE_GRAPH_SCHEMA_VERSION,
      error: { code: "canonical_unavailable", message: "Race data is temporarily unavailable." },
    },
  };
}

function isValidDateOnly(value: unknown): value is string {
  const parts = typeof value === "string" ? parseDateParts(value) : null;
  if (!parts) return false;
  const parsed = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  return parsed.getUTCFullYear() === parts.year
    && parsed.getUTCMonth() === parts.month - 1
    && parsed.getUTCDate() === parts.day;
}

function parseDateParts(value: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

function stripLeadingLocationParts(value: string | null, parts: Array<string | null>): string | null {
  if (!isNonEmptyString(value)) return null;
  let result = value.trim();
  let changed = true;
  while (changed) {
    changed = false;
    for (const part of parts.filter(isNonEmptyString).sort((left, right) => right.length - left.length)) {
      if (result.startsWith(part)) {
        result = result.slice(part.length).trim().replace(/^[·,，、/\s-]+/, "");
        changed = true;
      }
    }
  }
  return result || null;
}

function normalizeAdministrativeName(value: string): string {
  return value.trim().replace(/(?:特别行政区|壮族自治区|回族自治区|维吾尔自治区|自治区|省|市|地区|自治州|州|区|县)$/u, "");
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}
