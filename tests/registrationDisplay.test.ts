import { equal, ok } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { registrationDisplay } from "../lib/registrationDisplay.ts";
import { createPublicRaceDetailResult, createPublicRaceListResult } from "../lib/raceGraphPublic.ts";
import type { RegistrationStatus } from "../types/event.ts";

const read = (path: string) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const graph = JSON.parse(read("data/canonical/race-graph-v1.json"));
const pending = "data/pending/race-update-pending.json";
const start = "2026-12-10T10:00:00+08:00";
const end = "2026-12-15T11:00:00+08:00";
const inside = "2026-12-12T10:00:00+08:00";
const unknown = "unknown";
const closed = "registration_closed";
const open = "registration_open";

function resolve(at: string, options: {
  status?: RegistrationStatus; from?: string | null; until?: string | null;
  zone?: string; observed?: string; raw?: Record<string, unknown>;
  source?: "official" | "registration_platform";
  secondObservation?: Record<string, unknown>;
} = {}) {
  const { status = "upcoming", from = start, until = end, zone = "Asia/Shanghai",
    source = "official", observed } = options;
  const binding = { sourceType: source, sourceName: "organizer", updatedAt: observed };
  const facts = { registrationStatus: status, registrationOpenDate: from, registrationCloseDate: until };
  return registrationDisplay({
    editionId: "example-2027", editionYear: 2027, timezone: zone, ...facts,
    governance: {
      verificationStatus: "verified",
      fieldSources: { registrationStatus: binding, registrationOpenDate: binding, registrationCloseDate: binding },
      sources: [
        { ...binding, rawData: { ...facts, editionYear: 2027, fetchedAt: observed, ...options.raw } },
        { ...binding, rawData: { editionYear: 2027, ...options.secondObservation } },
      ],
    },
  }, Date.parse(at));
}

test("exact start inclusive and cutoff exclusive, independent of server timezone", () => {
  equal(resolve("2026-12-10T01:59:59.999Z"), "upcoming");
  equal(resolve(start), open);
  equal(resolve(inside), open);
  equal(resolve("2026-12-15T02:59:59Z"), open);
  equal(resolve(end), closed);
  equal(resolve("2026-12-16T01:00Z", { status: "registration_open", observed: inside }), closed);
});

test("terminal facts, early sellout, lottery and waiting list survive the ordinary window", () => {
  for (const status of ["cancelled", "race_finished", "registration_closed", "lottery", "waiting_list"] as const) {
    for (const now of [inside, end]) equal(resolve(now, { status }), status);
  }
});

test("new schedule, explicit reopening and the end of that observation's applicability", () => {
  equal(resolve(end, { until: "2026-12-21T00:00Z" }), open);
  const observed = "2026-12-16T00:30Z";
  equal(resolve("2026-12-16T01:00Z", { status: "registration_open", observed }), open);
  equal(resolve("2026-12-17T01:00Z", { status: "registration_open", observed }), unknown);
  equal(resolve(inside, { status: "registration_open", observed: inside }), open);
  equal(resolve(inside, { status: "registration_open" }), open);
  equal(resolve(inside, { status: "registration_open", observed: inside, until: null }), open);
  equal(resolve("2026-12-13T01:00Z", { status: "registration_open", observed: inside, until: null }), unknown);
});

test("reopening supersedes older sellout evidence but not a later or undated conflict", () => {
  const observed = "2026-12-16T00:30Z";
  for (const [fetchedAt, expected] of [[inside, open], [undefined, unknown], ["2026-12-16T00:45Z", unknown]] as const) {
    equal(resolve("2026-12-16T01:00Z", {
      status: open, observed, secondObservation: { registrationAvailability: "sold_out", fetchedAt },
    }), expected);
  }
});

test("one-sided, missing, invalid and contradictory boundaries fail conservatively", () => {
  equal(resolve(start, { from: null, until: null }), unknown);
  equal(resolve(inside, { from: null }), unknown);
  equal(resolve(end, { from: null }), closed);
  equal(resolve("2026-12-01", { until: null }), "upcoming");
  equal(resolve(end, { until: null }), unknown);
  equal(resolve("2026-12-01", { status: "registration_open" }), unknown);
  for (const from of ["", "2026-02-30", "2026-12-10T10:00", "2026-12-10T10:00+25:00", "2026-12-16", end]) {
    equal(resolve(inside, { from }), unknown, from);
  }
  equal(resolve(inside, { zone: "Not/A_Zone" }), unknown);
  equal(resolve("bad"), unknown);
});

test("date precision uses local calendar days, including DST, without inventing a midnight cutoff", () => {
  const options = { from: "2026-10-31", until: "2026-11-02", zone: "America/New_York" };
  equal(resolve("2026-10-31T03:59Z", options), "upcoming");
  equal(resolve("2026-10-31T04:00Z", options), unknown);
  equal(resolve("2026-11-02T04:59Z", options), open);
  equal(resolve("2026-11-02T05:00Z", options), unknown);
  equal(resolve("2026-11-03T04:59Z", options), unknown);
  equal(resolve("2026-11-03T05:00Z", options), closed);
});

test("unrelated year, group, stage, channel and mismatched evidence cannot grant a window", () => {
  for (const raw of [{ editionYear: 2026 }, { latestRelevantOfficialEditionYear: 2025 }, { editionId: "other" }, { categoryId: "10k" },
    { phase: "payment" }, { registrationStage: "supplement" }, { scope: "category" },
    { channel: "partner" }, { channelScope: "partner" }, { registrationPhases: {} }, { registrationCloseDate: start }]) {
    equal(resolve(inside, { raw }), unknown);
  }
  equal(resolve(inside, { source: "registration_platform" }), unknown);
});

function detail(id: string, at: string) {
  const result = createPublicRaceDetailResult(graph, id, Date.parse(at));
  if (result.status !== 200) throw new Error(id);
  return result.body.race;
}
test("one immutable snapshot changes on read, with no Pending or fact write", () => {
  const before = JSON.stringify(graph);
  const ledger = read(pending);
  const xiamen = "xiamen-marathon-2027";
  equal(detail(xiamen, "2026-10-14T09:59Z").registrationStatus, open);
  equal(detail(xiamen, "2026-10-14T10:00Z").registrationStatus, closed);
  const wenling = "wenling-golden-coast-trail-2027";
  equal(detail(wenling, "2026-12-17T01:59Z").registrationStatus, "upcoming");
  equal(detail(wenling, "2026-12-17T02:00Z").registrationStatus, unknown);
  const renshou = "meishan-renshou-half-marathon-2027";
  equal(detail(renshou, "2026-12-19T15:59Z").registrationStatus, open);
  equal(detail(renshou, "2026-12-20T12:00Z").registrationStatus, unknown);
  equal(detail(renshou, "2026-12-20T16:00Z").registrationStatus, closed);
  const wuhan = "wuhan-marathon-2027";
  equal(detail(wuhan, "2026-12-25T05:59Z").registrationStatus, open);
  equal(detail(wuhan, "2026-12-25T06:00Z").registrationStatus, closed);
  const emei = "tnf100-emeishan-trail-2027";
  equal(detail(emei, "2026-12-18T09:00Z").registrationStatus, unknown);
  equal(detail(emei, "2026-12-18T16:00Z").registrationStatus, closed);
  equal(detail("tengchong-gaoligong-ultra-2027", "2027-01-04T02:00Z").registrationStatus, unknown);
  equal(JSON.stringify(graph), before);
  equal(read(pending), ledger);
});

test("in-window sellout and conflicting channel evidence prevent opening without proving global closure", () => {
  for (const raw of [{ registrationAvailability: "sold_out" }, { registrationAvailability: "closed" },
    { soldOutOnChannel: ["10K"] }, { registrationStage: "lottery_result_payment" }]) {
    equal(resolve(inside, { status: open, raw }), unknown);
  }
  equal(resolve(inside, { status: open, observed: start }), open);
});

test("all public editions agree across endpoints using the original status contract", () => {
  const clock = "2026-12-18T09:00Z";
  const list = createPublicRaceListResult(graph, Date.parse(clock));
  if (list.status !== 200) throw new Error("list");
  const expected = new Map<string, RegistrationStatus>([
    ["xiamen-marathon-2027", closed], ["guangzhou-100-2027", closed],
    ["weihai-100-2027", unknown], ["outopia-baofujiao-trail-2027", unknown],
    ["wenling-golden-coast-trail-2027", unknown], ["tnf100-emeishan-trail-2027", unknown],
    ["meishan-renshou-half-marathon-2027", open], ["wuhan-marathon-2027", open],
    ["wuxi-marathon-2027", open], ["donghai-yunding-trail-race-2027", open],
    ["tengchong-gaoligong-ultra-2027", open], ["hengqin-marathon-2026", unknown],
  ]);
  for (const item of list.body.races) {
    const race = detail(item.editionId, clock);
    equal(item.registrationStatus, race.registrationStatus);
    equal("registrationPlan" in item || "registrationPlan" in race, false);
    if (expected.has(item.editionId)) {
      equal(item.registrationStatus, expected.get(item.editionId), item.editionId);
      expected.delete(item.editionId);
    }
  }
  equal(expected.size, 0);
});

test("both registration routes remain runtime reads with bounded cache freshness", () => {
  for (const path of ["app/api/races/route.ts", "app/api/races/[editionId]/route.ts"]) {
    const route = read(path);
    ok(route.includes('dynamic = "force-dynamic"'));
    ok(route.includes("public, max-age=0, s-maxage=120, must-revalidate"));
    ok(!route.includes("stale-while-revalidate"));
  }
});
