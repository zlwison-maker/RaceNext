import type { RegistrationStatus, SourceRecord } from "../types/event.ts";

type Edition = {
  editionId: string;
  editionYear: number;
  timezone?: string | null;
  registrationStatus: RegistrationStatus;
  registrationUrl?: string | null;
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
type Boundary = { day: string; instant: number | null };
type Field = "registrationOpenDate" | "registrationCloseDate";

// Only scope exceptions, never replacement dates. See the Edition audit in docs/project.
// A partner's own checkout deadline is NOT an Edition window.
// A conditional supplementary application is possible after the first draw.
// Its availability cannot be inferred from the first window's end.
const conditionalSupplement = new Set(["tengchong-gaoligong-ultra-2027"]);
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
  const reviewed = binding.updatedAt && parse(binding.updatedAt, zone);
  if (!reviewed || reviewed.instant == null || reviewed.instant > now) return null;
  let latest: { day: string; instant: number } | null = null;
  for (const source of e.governance.sources) {
    if (source.sourceType !== "official" || source.sourceName !== binding.sourceName ||
      !matches(e, source, "registrationStatus")) continue;
    const observed = source.rawData?.fetchedAt;
    const stamp = typeof observed === "string" && parse(observed, zone);
    if (stamp && stamp.instant != null && stamp.instant <= reviewed.instant &&
      (!latest || stamp.instant > latest.instant)) {
      latest = { day: stamp.day, instant: stamp.instant };
    }
  }
  return latest;
}

// Human review 2026-12-30: only the reviewed Zhoushan entry can support
// display until its own deadline. Expiry says nothing about other channels.
function zhoushanEntryOpen(e: Edition, zone: string, now: number, start: number): boolean {
  const url = "https://reg.zuicool.com/83859";
  const id = "trail-donghai-zhoushan-2027-facts";
  if (e.editionId !== "trail-donghai-zhoushan-2027" || e.editionYear !== 2027 ||
    e.registrationUrl !== url || e.registrationStatus !== "registration_open") return false;
  const fields = e.governance.fieldSources;
  const status = fields?.registrationStatus;
  const entry = fields?.registrationUrl;
  if (status?.sourceType !== "registration_platform" || status.sourceName !== id ||
    entry?.sourceType !== "registration_platform" || entry.sourceName !== id) return false;
  const source = e.governance.sources.find(s => s.sourceRecordId === id &&
    s.sourceName === id && s.sourceType === "registration_platform" && s.sourceUrl === url);
  const raw = source?.rawData;
  if (!raw || raw.editionId !== e.editionId || raw.editionYear !== e.editionYear ||
    raw.latestRelevantOfficialEditionYear !== e.editionYear || raw.registrationUrl !== url ||
    raw.channelScope !== "最酷" || raw.registrationStatus !== e.registrationStatus ||
    raw.categoryId || raw.categoryName || (raw.scope && raw.scope !== "edition") ||
    (raw.phase && raw.phase !== "registration")) return false;
  const observed = typeof raw.fetchedAt === "string" ? parse(raw.fetchedAt, zone)?.instant : null;
  const reviewed = status.updatedAt ? parse(status.updatedAt, zone)?.instant : null;
  const expiry = typeof raw.channelClose === "string" ? parse(raw.channelClose, zone)?.instant : null;
  return observed != null && reviewed != null && expiry != null &&
    start <= observed && observed <= reviewed && reviewed <= now && now < expiry;
}

export function registrationDisplay(e: Edition, now: number): RegistrationStatus {
  const status = e.registrationStatus;
  if (["cancelled", "race_finished", "registration_closed", "lottery", "waiting_list"].includes(status)) {
    return status;
  }
  const zone = e.timezone;
  if (!zone || !Number.isFinite(now) || e.governance.verified === false || e.governance.verificationStatus !== "verified") return "unknown";
  let today: string;
  try { today = localDay(now, zone); } catch { return "unknown"; }
  const open = e.registrationOpenDate == null ? null : parse(e.registrationOpenDate, zone);
  const close = e.registrationCloseDate == null ? null : parse(e.registrationCloseDate, zone);
  if ((e.registrationOpenDate != null && !open) || (e.registrationCloseDate != null && !close)) return "unknown";
  if (open && close && (open.instant != null && close.instant != null
    ? open.instant >= close.instant : open.day >= close.day)) return "unknown";

  const observation = officialOpening(e, zone, now);
  const current = observation?.day === today;
  const before = open && (open.instant == null ? today < open.day : now < open.instant);
  const ended = close && (close.instant == null ? today > close.day : now >= close.instant);
  if (status === "registration_not_announced") return open || close ? "unknown" : status;

  // An accepted closure is handled above. Conflicting availability, channel sales
  // and payment/waitlist evidence cannot independently establish an Edition status.
  const conflict = e.governance.sources.some(({ rawData: raw, sourceType }) => {
    if ((sourceType !== "official" && sourceType !== "registration_platform") ||
      raw?.editionYear !== e.editionYear || (raw.editionId && raw.editionId !== e.editionId)) return false;
    const contrary = raw.registrationAvailability === "sold_out" || raw.registrationAvailability === "closed" ||
      raw.registrationStatus === "registration_closed" ||
      (Array.isArray(raw.soldOutOnChannel) && raw.soldOutOnChannel.length > 0) ||
      raw.registrationStage || raw.registrationPhases;
    if (!contrary) return false;
    // A demonstrably older observation must not block a later official reopening.
    const stamp = typeof raw.fetchedAt === "string" ? parse(raw.fetchedAt, zone) : null;
    return !observation || stamp?.instant == null || stamp.instant >= observation.instant;
  });
  if (conflict) return "unknown";
  if (segmented.has(e.editionId)) return current ? "registration_open" : "unknown";
  if ((open && !trusted(e, "registrationOpenDate")) || (close && !trusted(e, "registrationCloseDate"))) return "unknown";
  if (before) return status === "registration_open" ? "unknown" : "upcoming";

  // A newer organizer reopening beats the old deadline. Never return to that
  // obsolete deadline when the unbounded observation goes stale.
  if (ended && close) {
    if (observation && (close.instant == null ? observation.day >= close.day : observation.instant >= close.instant)) {
      return current ? "registration_open" : "unknown";
    }
    return conditionalSupplement.has(e.editionId) ? "unknown" : "registration_closed";
  }
  if (current) return "registration_open";
  if ((open?.instant === null && today === open.day) || (close?.instant === null && today === close.day)) return "unknown";

  if (!close && open?.instant != null && zhoushanEntryOpen(e, zone, now, open.instant)) return "registration_open";

  // Ordinary pre-registration also accepts applications. An opening alone
  // cannot prove an ongoing window, nor does an open window guarantee a place.
  return open && close ? "registration_open" : "unknown";
}
