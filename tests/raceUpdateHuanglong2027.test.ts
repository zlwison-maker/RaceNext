import { deepEqual, equal, ok } from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { evaluatePrePublishFactGate } from "../lib/prePublishFactGate.ts";
import { createPublicRaceDetailResult, createPublicRaceListResult } from "../lib/raceGraphPublic.ts";
import { loadRaceSourceRegistry } from "../scripts/race-update/sourceRegistry.ts";
import type { RaceGraphSnapshot } from "../types/raceUpdate.ts";
import { openHotelMiniProgram } from "../miniprogram/services/accommodation.ts";
import input from "../docs/project/inputs/huanglong-20261225/manifest.json" with { type: "json" };

const id = "huanglong-extreme-endurance-race-2027";
const files = "docs/project/inputs/huanglong-20261225";
const read = (path: string) => readFileSync(new URL("../" + path, import.meta.url));
const graph: RaceGraphSnapshot = JSON.parse(read("data/canonical/race-graph-v1.json").toString());
const record = graph.records.find(({ edition }) => edition.editionId === id)!;
const now = Date.parse("2026-12-25T17:20:00+08:00");

function detail(at = now) {
  const result = createPublicRaceDetailResult(graph, id, at);
  if (result.status !== 200) throw new Error("Huanglong missing");
  return result.body.race;
}

test("Huanglong binds each fact to the current Edition and preserves the five controlling images", async () => {
  const registry = await loadRaceSourceRegistry();
  const entry = registry.editions.find(e => e.editionId === id)!;
  ok(entry);
  deepEqual(evaluatePrePublishFactGate(record, entry).issues, []);
  for (const asset of [...input.assets, input.guide]) {
    const bytes = read(asset.path === input.visual.source
      ? "public/races/huanglong-extreme-endurance-race/2027/original.webp"
      : files + "/" + asset.path);
    equal(createHash("sha256").update(bytes).digest("hex"), asset.sha256);
  }
  for (const owner of [record.event, record.edition, ...record.categories]) {
    for (const [key, binding] of Object.entries(owner.governance.fieldSources)) {
      const source = owner.governance.sources.find(s => s.sourceName === binding.sourceName)!;
      equal(source.sourceType, binding.sourceType);
      const raw = source.rawData!;
      equal(raw.editionId, id);
      if ("categoryId" in owner) equal(raw.categoryId, owner.categoryId);
      deepEqual(raw[key], Reflect.get(owner, key));
      if (source.sourceType === "official") {
        equal(createHash("sha256").update(read(String(raw.originalFile))).digest("hex"), raw.sha256);
      } else {
        equal(source.sourceType, "registration_platform");
        equal(entry.sources.find(s => s.sourceId === source.sourceRecordId)!.url, source.sourceUrl);
      }
    }
  }
});

test("Huanglong keeps three Canonical categories, two multi-wave starts and no CP", () => {
  const race = detail();
  deepEqual([race.raceDate, race.endDate], ["2027-06-24", "2027-06-27"]);
  deepEqual(record.categories.map(c => c.distanceKm), [15, 30, 50]);
  const daily = race.categories.slice(0, 3);
  deepEqual(daily.map(c => c.categoryId), record.categories.map(c => c.categoryId));
  equal(race.raceStrategy, null);
  for (const [i, c] of daily.entries()) {
    const expected = input.categories[i];
    const starts = expected.waves.map(w => expected.date + "T" + w.start + ":00+08:00");
    equal(c.name, expected.name);
    equal(c.startAt, starts.length === 1 ? starts[0] : null);
    deepEqual(c.startTimes, starts);
    deepEqual([c.startLocation, c.finishLocation], [expected.start, expected.finish]);
    deepEqual([c.elevationGain, c.elevationLoss], [expected.elevationGainM, expected.elevationLossM]);
    equal(c.cutoffTimeHours, expected.limitMinutes / 60);
    ok(!c.coursePoints?.length);
    const category = record.categories.find(row => row.categoryId === c.categoryId)!;
    equal(category.itraPoints, null);
    const raw = category.governance.sources.find(s => s.sourceType === "registration_platform")!.rawData!;
    equal(raw.actualKm, expected.actualKm);
    for (const [j, wave] of expected.waves.entries()) {
      equal(Date.parse(expected.date + "T" + wave.cutoff + ":00+08:00") - Date.parse(starts[j]),
        expected.limitMinutes * 60_000);
    }
  }
});

test("Huanglong exposes eight distinct tabs for five options without creating registration targets", () => {
  const before = structuredClone(record);
  const race = detail();
  const rows = race.categories;
  deepEqual(rows.map(c => c.shortName), [
    "古韵松潘 15K", "茶路砺行 30K", "瑶池黄龙 50K",
    "黄龙双境 T2·D1 30K", "黄龙双境 T2·D2 50K",
    "黄龙三径 T3·D1 22K", "黄龙三径 T3·D2 30K", "黄龙三径 T3·D3 50K",
  ]);
  equal(new Set(rows.map(c => c.categoryId)).size, 8);
  deepEqual(rows.map(c => c.displayOrder), [1, 2, 3, 4, 5, 6, 7, 8]);
  deepEqual(rows.filter(c => c.isPrimaryCategory).map(c => c.categoryId), [record.edition.primaryCategoryId]);
  const options = record.edition.governance.sources.find(s => s.sourceRecordId === id + "-registration")!;
  deepEqual(options.rawData?.options, ["15K", "30K", "50K", "T3", "T2"]);
  for (const challenge of input.multiDayChallenges) {
    for (const stage of challenge.stages) {
      const course = [...input.categories, ...input.stageOnly].find(c => c.key === stage.stage)!;
      const c = rows.find(r => r.categoryId === id + "-" + challenge.key.toLowerCase() + "-d" + stage.day)!;
      const wave = course.waves[stage.wave - 1];
      const start = course.date + "T" + wave.start + ":00+08:00";
      deepEqual([c.startAt, c.startTimes], [start, [start]]);
      deepEqual([c.distanceKm, c.elevationGain, c.elevationLoss, c.cutoffTimeHours],
        [course.nominalKm, course.elevationGainM, course.elevationLossM, course.limitMinutes / 60]);
      equal(Date.parse(start) + course.limitMinutes * 60_000, Date.parse(course.date + "T" + wave.cutoff + ":00+08:00"));
      deepEqual([c.startLocation, c.finishLocation], [course.start, course.finish]);
      deepEqual([c.registrationUrl, c.coursePoints, c.coursePointDataStatus], [null, null, "unknown"]);
      deepEqual(Object.keys(c).sort(), Object.keys(rows[0]).sort());
    }
  }
  deepEqual(record, before);
});

test("Huanglong stage tabs require published courses, the reviewed second guns and current challenge evidence", () => {
  function simulate(change: (item: typeof record) => void) {
    const item = structuredClone(record);
    change(item);
    const response = createPublicRaceDetailResult({ ...graph, records: [item] }, id, now);
    if (response.status !== 200) throw new Error("Missing base edition");
    return response.body.race.categories;
  }
  const noTea = simulate(item => { item.categories[1].governance.internalFlags = ["do_not_publish"]; });
  deepEqual(noTea.map(c => c.distanceKm), [15, 50]);
  const single = simulate(item => { item.categories[1].startTimes = ["2027-06-26T07:30:00+08:00"]; });
  equal(single.length, 3);
  const reversed = simulate(item => { item.categories[2].startTimes!.reverse(); });
  equal(reversed.length, 3);
  const noT3 = simulate(item => {
    item.edition.governance.sources = item.edition.governance.sources.filter(s => s.sourceRecordId !== id + "-official-e01b");
  });
  deepEqual(noT3.slice(3).map(c => c.shortName), ["黄龙双境 T2·D1 30K", "黄龙双境 T2·D2 50K"]);
  const noT2 = simulate(item => {
    item.edition.governance.sources = item.edition.governance.sources.filter(s => s.sourceRecordId !== id + "-official-e01c");
  });
  deepEqual(noT2.slice(3).map(c => c.displayOrder), [4, 5, 6]);
  deepEqual(noT2.slice(3).map(c => c.categoryId), detail().categories.slice(5).map(c => c.categoryId));
  const changed = simulate(item => { item.categories[1].elevationGain = 1440; });
  deepEqual(changed.filter(c => c.distanceKm === 30).map(c => c.elevationGain), [1440, 1440, 1440]);
});

test("Huanglong never promotes a channel deadline to an Edition closure", () => {
  const { registration } = input.edition;
  equal(record.edition.registrationOpenDate, registration.opensAt);
  equal(record.edition.registrationCloseDate, null);
  const original = JSON.stringify(record);
  for (const at of [now, Date.parse(registration.channelDeadline), Date.parse("2027-01-01T12:00:00+08:00")]) {
    const list = createPublicRaceListResult(graph, at);
    if (list.status !== 200) throw new Error("List unavailable");
    const race = detail(at);
    equal(race.registrationUrl, registration.url);
    equal(race.registrationStatus, "unknown");
    equal(list.body.races.find(r => r.editionId === id)?.registrationStatus, race.registrationStatus);
  }
  equal(JSON.stringify(record), original);
});

test("Huanglong public guide preserves approved paragraphs, challenge names, second waves and closing", () => {
  const g = detail().raceGuide!;
  const original = read(files + "/RACE_GUIDE_FINAL.md").toString().trim().split("\n\n")
    .filter(line => !line.startsWith("### C｜"))
    .map(line => line.replace(/^### [ABD]｜/, "").replaceAll("**", ""));
  deepEqual([g.opening.title, ...g.opening.body, g.judgment.title, ...g.judgment.body,
    ...g.experiences.flatMap(x => [x.title, ...x.body]), g.runnerFit!.title,
    ...g.runnerFit!.items.flatMap(x => [x.title, ...x.body]), g.closing], original);
  for (const name of ["黄龙三径 T3", "黄龙双境 T2", "09:00–15:30", "08:00–17:00", "07:30–22:30"]) {
    ok(g.experiences[2].body.join("").includes(name));
  }
});

test("Huanglong retains five literal actions, simulates four approved jumps and excludes the Dawan hold", () => {
  const approved = read(files + "/FINAL_HUANGLONG_2027_20261225.md").toString();
  deepEqual(approved.match(/^\/pages\/hotel\/detail\/index\?[^\n]+/gm), input.hotels.map(h => h.action.path));
  ok(input.hotels.every(h => h.action.appId === "wx0e6ed4f51db9d078"));
  const race = detail();
  const cards = race.accommodationRecommendations;
  equal(cards.length, 4);
  ok(!JSON.stringify(race).includes("134442840"));
  const previous = Reflect.get(globalThis, "wx");
  const jumps: unknown[] = [];
  Reflect.set(globalThis, "wx", { navigateToMiniProgram(o: { appId: string; path: string; envVersion: string; success(): void }) {
    jumps.push({ appId: o.appId, path: o.path, envVersion: o.envVersion });
    o.success();
  } });
  try {
    for (const [i, card] of cards.entries()) {
      const h = input.hotels[i];
      deepEqual([card.hotelName, card.recommendationTitle, card.recommendationReason, card.displayOrder],
        [h.name, h.title, h.description, i + 1]);
      openHotelMiniProgram(card.actions.wechat!, { success() {}, fail() { throw new Error("jump failed"); } });
    }
    deepEqual(jumps, input.hotels.slice(0, 4).map(h => ({ ...h.action, envVersion: "release" })));
  } finally {
    if (previous === undefined) Reflect.deleteProperty(globalThis, "wx");
    else Reflect.set(globalThis, "wx", previous);
  }
});
