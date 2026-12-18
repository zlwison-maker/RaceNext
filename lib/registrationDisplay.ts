import type { RegistrationStatus, SourceRecord } from "../types/event.ts";
import type { RaceListItem } from "../types/publicRaceGraph.ts";

type Edition = {
  editionId: string;
  editionYear: number;
  timezone?: string | null;
  registrationStatus: RegistrationStatus;
  registrationOpenDate?: string | null;
  registrationCloseDate?: string | null;
  governance: {
    verified?: boolean | null;
    verificationStatus?: string | null;
    fieldSources?: Record<string, {
      sourceType?: string | null;
      sourceName?: string | null;
      updatedAt?: string | null;
    }> | null;
    sources: SourceRecord[];
  };
};
type Display = Pick<RaceListItem, "registrationStatus" | "registrationPlan">;
type Boundary = { day: string; instant: number | null };
type Field = "registrationOpenDate" | "registrationCloseDate";
const uncertain: Display = { registrationStatus: "unknown" };

// Only scope exceptions, never replacement dates. See the Edition audit in docs/project.
// A partner's own checkout deadline is NOT an Edition window.
const preRegistration = new Set([
  "xiamen-marathon-2027", "guangzhou-100-2027", "hengqin-marathon-2026",
  "meishan-renshou-half-marathon-2027", "wuxi-marathon-2027",
  "tnf100-emeishan-trail-2027", "tengchong-gaoligong-ultra-2027", "wuhan-marathon-2027",
]);
const reviewedScheduleSources = new Set([
  "tnf100-emeishan-trail-2027-facts", "tnf100-emeishan-trail-2027-reference",
  "tengchong-gaoligong-ultra-2027-facts", "wuhan-marathon-2027-reference",
  "donghai-yunding-trail-race-2027-facts",
]);
const segmented = new Set([
  "weihai-100-2027", "ultra-trail-mogan-by-utmb-2027", "huangshan-huizhou-ancient-city-trail-2027",
  "dalian-100-2027", "outopia-baofujiao-trail-2027", "outopia-mogan-cloud-flower-trail-2027",
]);

function localDay(timestamp: number, zone: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(timestamp);
  return ["year", "month", "day"].map(key => parts.find(p => p.type === key)?.value).join("-");
}

// A date is an interval of uncertainty in the event's zone, never midnight UTC.
function parse(value: string, zone: string): Boundary | null {
  if (typeof value !== "string" || !/^\d{4}-\d\d-\d\d(?:T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-](?:(?:0\d|1[0-3]):[0-5]\d|14:00)))?$/.test(value)) return null;
  const date = value.slice(0, 10);
  if (!Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) return null;
  if (value === date) return { day: date, instant: null };
  const instant = Date.parse(value);
  return Number.isFinite(instant) ? { instant, day: localDay(instant, zone) } : null;
}

function matches(e: Edition, source: SourceRecord, field: Field | "registrationStatus") {
  const raw = source.rawData;
  return raw?.editionYear === e.editionYear && (!raw.editionId || raw.editionId === e.editionId)
    && (raw.latestRelevantOfficialEditionYear == null || raw.latestRelevantOfficialEditionYear === e.editionYear)
    && !raw.categoryId && !raw.categoryName && !raw.channelScope && !raw.channel
    && (!raw.scope || raw.scope === "edition") && !raw.registrationPhases && !raw.registrationStage
    && (!raw.phase || raw.phase === "registration") && raw[field] === e[field];
}

function trusted(e: Edition, field: Field): boolean {
  const binding = e.governance.fieldSources?.[field];
  // First5 predates field bindings. Pin the reviewed pair to the existing
  // organizer record. Any revision requires a normal binding (audit § Xiamen).
  if (!binding && e.editionId === "xiamen-marathon-2027" && e.editionYear === 2027) {
    return e.registrationOpenDate === "2026-09-23T10:00:00+08:00"
      && e.registrationCloseDate === "2026-10-14T18:00:00+08:00"
      && e.governance.sources.some(s => s.sourceType === "official" && s.sourceRecordId === "xiamen-marathon-official-home");
  }
  return e.governance.sources.some(source => {
    if (!matches(e, source, field)) return false;
    if (source.sourceType === "official" && binding?.sourceType === "registration_platform"
      && source.sourceRecordId === "wenling-golden-coast-trail-2027-organizer-wenling_official_announcement"
      && e.editionId === "wenling-golden-coast-trail-2027") return true;
    if (!binding || source.sourceName !== binding.sourceName || source.sourceType !== binding.sourceType) return false;
    return source.sourceType === "official" || (source.sourceType === "registration_platform"
      && !!source.sourceRecordId?.startsWith(e.editionId + "-") && reviewedScheduleSources.has(source.sourceRecordId));
  });
}

// A later, explicit organizer observation can supersede an old schedule. A re-crawl,
// an unrelated edit or a platform button alone cannot renew the observation.
function officialOpening(e: Edition, zone: string, now: number): { day: string; instant: number } | null {
  const binding = e.governance.fieldSources?.registrationStatus;
  if (e.registrationStatus !== "registration_open" || binding?.sourceType !== "official") return null;
  const source = e.governance.sources.find(s => s.sourceType === "official" &&
    s.sourceName === binding.sourceName && matches(e, s, "registrationStatus"));
  const observed = source?.rawData?.fetchedAt;
  if (typeof observed !== "string" || !binding.updatedAt) return null;
  const stamp = parse(observed, zone);
  const reviewed = parse(binding.updatedAt, zone);
  return stamp?.instant != null && reviewed?.instant != null && stamp.instant <= reviewed.instant &&
    reviewed.instant <= now ? { day: stamp.day, instant: stamp.instant } : null;
}

export function registrationDisplay(e: Edition, now: number): Display {
  const status = e.registrationStatus;
  if (["cancelled", "race_finished", "registration_closed", "lottery", "waiting_list"].includes(status)) {
    return { registrationStatus: status };
  }
  const zone = e.timezone;
  if (!zone || !Number.isFinite(now) || e.governance.verified === false || e.governance.verificationStatus !== "verified") return uncertain;
  let today: string;
  try { today = localDay(now, zone); } catch { return uncertain; }
  const open = e.registrationOpenDate == null ? null : parse(e.registrationOpenDate, zone);
  const close = e.registrationCloseDate == null ? null : parse(e.registrationCloseDate, zone);
  if ((e.registrationOpenDate != null && !open) || (e.registrationCloseDate != null && !close)) return uncertain;
  if (open && close && (open.instant != null && close.instant != null
    ? open.instant >= close.instant : open.day >= close.day)) return uncertain;

  const observation = officialOpening(e, zone, now);
  // No persistence of a live-open claim past the local observation day.
  const current = observation?.day === today;
  if (status === "registration_not_announced" && (open || close)) return uncertain;
  if (segmented.has(e.editionId)) return uncertain;
  if ((open && !trusted(e, "registrationOpenDate")) || (close && !trusted(e, "registrationCloseDate"))) return uncertain;
  const pre = preRegistration.has(e.editionId);
  const before = open && (open.instant == null ? today < open.day : now < open.instant);
  const ended = close && (close.instant == null ? today > close.day : now >= close.instant);
  if (ended && close) {
    if (observation && (close.instant == null ? observation.day >= close.day : observation.instant >= close.instant)) {
      return current && !pre ? { registrationStatus: status } : uncertain;
    }
    return { ...uncertain, registrationPlan: pre ? "pre_closed" : "closed" };
  }
  if (current && !pre && !before) return { registrationStatus: status };
  if (before) return status === "registration_open" ? uncertain : { registrationStatus: "upcoming" };
  if ((open?.instant === null && today === open.day) || (close?.instant === null && today === close.day)) return uncertain;
  if (open && close) return { ...uncertain, registrationPlan: pre ? "pre_window" : "window" };
  if (!open && !close && status === "registration_not_announced") return { registrationStatus: status };
  // An opening alone cannot prove remaining places or ongoing availability.
  return uncertain;
}
