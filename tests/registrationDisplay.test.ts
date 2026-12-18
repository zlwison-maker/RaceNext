import { deepEqual, equal, ok } from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { registrationDisplay } from "../lib/registrationDisplay.ts";
import { createPublicRaceDetailResult, createPublicRaceListResult } from "../lib/raceGraphPublic.ts";
import { formatRaceRegistration } from "../miniprogram/utils/racePresentation.ts";
import type { RegistrationStatus } from "../types/event.ts";

const read = (path: string) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const graph = JSON.parse(read("data/canonical/race-graph-v1.json"));
const pending = "data/pending/race-update-pending.json";
const start = "2026-12-10T10:00:00+08:00";
const end = "2026-12-15T11:00:00+08:00";
const inside = "2026-12-12T10:00:00+08:00";
const unknown = { registrationStatus: "unknown" };
const windowPlan = { ...unknown, registrationPlan: "window" };
const closed = { ...unknown, registrationPlan: "closed" };
const open = { registrationStatus: "registration_open" };

function resolve(at: string, options: {
  status?: RegistrationStatus; from?: string | null; until?: string | null;
  zone?: string; observed?: string; raw?: Record<string, unknown>;
  source?: "official" | "registration_platform";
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
      sources: [{ ...binding, rawData: { ...facts, editionYear: 2027, fetchedAt: observed, ...options.raw } }],
    },
  }, Date.parse(at));
}

test("exact start inclusive and cutoff exclusive, independent of server timezone", () => {
  deepEqual(resolve("2026-12-10T01:59:59.999Z"), { registrationStatus: "upcoming" });
  deepEqual(resolve(start), windowPlan);
  deepEqual(resolve(inside), windowPlan);
  deepEqual(resolve("2026-12-15T02:59:59Z"), windowPlan);
  deepEqual(resolve(end), closed);
  deepEqual(resolve("2026-12-16T01:00Z", { status: "registration_open", observed: inside }), closed);
});

test("terminal facts, early sellout, lottery and waiting list survive the ordinary window", () => {
  for (const status of ["cancelled", "race_finished", "registration_closed", "lottery", "waiting_list"] as const) {
    for (const now of [inside, end]) deepEqual(resolve(now, { status }), { registrationStatus: status });
  }
});

test("new schedule, explicit reopening and the end of that observation's applicability", () => {
  deepEqual(resolve(end, { until: "2026-12-21T00:00Z" }), windowPlan);
  const observed = "2026-12-16T00:30Z";
  deepEqual(resolve("2026-12-16T01:00Z", { status: "registration_open", observed }), open);
  deepEqual(resolve("2026-12-17T01:00Z", { status: "registration_open", observed }), unknown);
  deepEqual(resolve(inside, { status: "registration_open", observed: inside }), open);
  deepEqual(resolve(inside, { status: "registration_open" }), windowPlan);
  deepEqual(resolve(inside, { status: "registration_open", observed: inside, until: null }), open);
  deepEqual(resolve("2026-12-13T01:00Z", { status: "registration_open", observed: inside, until: null }), unknown);
});

test("one-sided, missing, invalid and contradictory boundaries fail conservatively", () => {
  deepEqual(resolve(start, { from: null, until: null }), unknown);
  deepEqual(resolve(inside, { from: null }), unknown);
  deepEqual(resolve(end, { from: null }), closed);
  deepEqual(resolve("2026-12-01", { until: null }), { registrationStatus: "upcoming" });
  deepEqual(resolve(end, { until: null }), unknown);
  deepEqual(resolve("2026-12-01", { status: "registration_open" }), unknown);
  for (const from of ["", "2026-02-30", "2026-12-10T10:00", "2026-12-10T10:00+25:00", "2026-12-16", end]) {
    deepEqual(resolve(inside, { from }), unknown, from);
  }
  deepEqual(resolve(inside, { zone: "Not/A_Zone" }), unknown);
  deepEqual(resolve("bad"), unknown);
});

test("date precision uses local calendar days, including DST, without inventing a midnight cutoff", () => {
  const options = { from: "2026-10-31", until: "2026-11-02", zone: "America/New_York" };
  deepEqual(resolve("2026-10-31T03:59Z", options), { registrationStatus: "upcoming" });
  deepEqual(resolve("2026-10-31T04:00Z", options), unknown);
  deepEqual(resolve("2026-11-02T04:59Z", options), windowPlan);
  deepEqual(resolve("2026-11-02T05:00Z", options), unknown);
  deepEqual(resolve("2026-11-03T04:59Z", options), unknown);
  deepEqual(resolve("2026-11-03T05:00Z", options), closed);
});

test("unrelated year, group, stage, channel and mismatched evidence cannot grant a window", () => {
  for (const raw of [{ editionYear: 2026 }, { latestRelevantOfficialEditionYear: 2025 }, { editionId: "other" }, { categoryId: "10k" },
    { phase: "payment" }, { registrationStage: "supplement" }, { scope: "category" },
    { channel: "partner" }, { channelScope: "partner" }, { registrationPhases: {} }, { registrationCloseDate: start }]) {
    deepEqual(resolve(inside, { raw }), unknown);
  }
  deepEqual(resolve(inside, { source: "registration_platform" }), unknown);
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
  equal(detail(xiamen, "2026-10-14T09:59Z").registrationPlan, "pre_window");
  equal(detail(xiamen, "2026-10-14T10:00Z").registrationPlan, "pre_closed");
  const wenling = "wenling-golden-coast-trail-2027";
  equal(formatRaceRegistration(detail(wenling, "2026-12-17T01:59Z")), "报名未开始");
  equal(formatRaceRegistration(detail(wenling, "2026-12-17T02:00Z")), "报名信息待确认");
  const renshou = "meishan-renshou-half-marathon-2027";
  equal(detail(renshou, "2026-12-19T15:59Z").registrationPlan, "pre_window");
  equal(detail(renshou, "2026-12-20T12:00Z").registrationPlan, undefined);
  equal(detail(renshou, "2026-12-20T16:00Z").registrationPlan, "pre_closed");
  const wuhan = "wuhan-marathon-2027";
  equal(detail(wuhan, "2026-12-25T05:59Z").registrationPlan, "pre_window");
  equal(detail(wuhan, "2026-12-25T06:00Z").registrationPlan, "pre_closed");
  const emei = "tnf100-emeishan-trail-2027";
  equal(detail(emei, "2026-12-18T09:00Z").registrationPlan, undefined);
  equal(detail(emei, "2026-12-18T16:00Z").registrationPlan, "pre_closed");
  equal(JSON.stringify(graph), before);
  equal(read(pending), ledger);
});

test("all public editions agree across endpoints and mini-program bindings", () => {
  const clock = "2026-12-18T09:00Z";
  const list = createPublicRaceListResult(graph, Date.parse(clock));
  if (list.status !== 200) throw new Error("list");
  const expected = new Map([
    ["xiamen-marathon-2027", "预报名期已过"], ["guangzhou-100-2027", "预报名期已过"],
    ["weihai-100-2027", "报名信息待确认"], ["outopia-baofujiao-trail-2027", null],
    ["wuxi-marathon-2027", "预报名期内"], ["donghai-yunding-trail-race-2027", "计划报名期内"],
  ]);
  for (const item of list.body.races) {
    const race = detail(item.editionId, clock);
    equal(item.registrationStatus, race.registrationStatus);
    equal(item.registrationPlan, race.registrationPlan);
    if (item.registrationPlan) equal(item.registrationStatus, "unknown");
    if (expected.has(item.editionId)) {
      equal(formatRaceRegistration(item), expected.get(item.editionId));
      expected.delete(item.editionId);
    }
  }
  equal(expected.size, 0);
  for (const [page, binding] of [["index", "item"], ["races/detail", "detail"]]) {
    ok(read(`miniprogram/pages/${page}/index.wxml`).includes(`{{${binding}.registrationDisplay}}`));
    ok(read(`miniprogram/pages/${page}/index.ts`).includes("onShow()"));
  }
});

test("both registration routes remain runtime reads with bounded cache freshness", () => {
  for (const path of ["app/api/races/route.ts", "app/api/races/[editionId]/route.ts"]) {
    const route = read(path);
    ok(route.includes('dynamic = "force-dynamic"'));
    ok(route.includes("public, max-age=0, s-maxage=120, must-revalidate"));
    ok(!route.includes("stale-while-revalidate"));
  }
});
