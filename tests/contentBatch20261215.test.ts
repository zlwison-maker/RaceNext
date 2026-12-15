import { deepEqual, equal, ok } from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { test } from "node:test";
import sharp from "sharp";

import { batch20261215Hotels, candidateRecommendations20261215 } from "../data/accommodations/batch-20261215.ts";
import { evaluatePrePublishFactGate } from "../lib/prePublishFactGate.ts";
import { loadRaceSourceRegistry } from "../scripts/race-update/sourceRegistry.ts";
import { getRaceEditorialContent } from "../data/race-guides/index.ts";
import { createPublicRaceDetailResult } from "../lib/raceGraphPublic.ts";
import type { RaceGraphSnapshot } from "../types/raceUpdate.ts";
import { decemberEditionIds } from "./fixtures/contentBatch20261020.ts";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith(".") && !/\.[a-z0-9]+$/i.test(specifier)) {
      try { return nextResolve(`${specifier}.ts`, context); } catch { /* Try the original specifier. */ }
    }
    return nextResolve(specifier, context);
  },
});
const { createRaceDetailViewModel, selectRaceCategory } = await import("../miniprogram/utils/raceDetailPresentation.ts");
const { createRaceShareConfig } = await import("../miniprogram/utils/raceShare.ts");
const { openHotelMiniProgram } = await import("../miniprogram/services/accommodation.ts");

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url));

const input = "docs/project/inputs/eight-races-20261215";
type Candidate = {
  slug: string; finalDocument: string; researchDocument: string; guideSha256: string;
  nominalDistancesKm: number[];
  image: { bytes: number; sha256: string; width: number; height: number };
  hotels: Array<{
    hotelId: string; hotelName: string; recommendationTitle: string; reason: string;
    rankOriginal: number; gateStatus: string; action: { appId: string; path: string } | null;
  }>;
};
const manifest: { races: Candidate[] } = JSON.parse(read(`${input}/manifest.json`).toString());
const registry = await loadRaceSourceRegistry();
const graph: RaceGraphSnapshot = JSON.parse(read("data/canonical/race-graph-v1.json").toString());
function getRace(editionId: string) {
  const result = createPublicRaceDetailResult(graph, editionId);
  equal(result.status, 200, editionId);
  if (result.status !== 200) throw new Error("Missing public race");
  return result.body.race;
}


const batch = manifest.races.map((candidate, i) => {
  const id = decemberEditionIds[i];
  const record = graph.records.find(({ edition }) => edition.editionId === id)!;
  return { candidate, id, record, race: getRace(id) };
});
const digest = (data: string | Buffer) => createHash("sha256").update(data).digest("hex");

test("eight current editions retain source identity, Fact Gate, nominal lengths and category selection", () => {
  equal(batch.length, 8);
  equal(batch.flatMap(({ race }) => race.categories).length, 33);
  for (const { candidate, id, record, race } of batch) {
    const entry = registry.editions.find(e => e.editionId === id)!;
    ok(entry);
    deepEqual(evaluatePrePublishFactGate(record, entry).issues, []);
    equal(record.edition.editionYear, 2027);
    for (const { governance } of [record.event, record.edition, ...record.categories]) {
      for (const [field, binding] of Object.entries(governance.fieldSources)) {
        const source = governance.sources.find(s => s.sourceName === binding.sourceName)!;
        equal(source.sourceType, binding.sourceType);
        if (source.sourceUrl) {
          const link = entry.sources.find(s => s.sourceId === source.sourceRecordId)!;
          equal(link.url, source.sourceUrl);
          if (link.domain === "zuicool.com") equal(binding.sourceType, "registration_platform");
        } else {
          equal(digest(read(String(source.rawData?.originalFile))), source.rawData?.sha256);
        }
        ok(source.rawData?.[field] != null, field);
      }
    }
    deepEqual(race.categories.map(c => c.distanceKm), candidate.nominalDistancesKm);
    const vm = createRaceDetailViewModel(race);
    equal(vm.showCategorySelector, race.categories.length > 1);
    equal(vm.hasAccommodation, race.accommodationRecommendations.length > 0);
    equal(race.raceStrategy, null);
    for (const c of race.categories) {
      const view = selectRaceCategory(vm, c.categoryId);
      equal(view.selectedCategoryId, c.categoryId);
      equal(view.showRaceStrategy, false);
      if (candidate.slug !== "weihai") equal(view.selectedCategory?.coursePointSection, null);
      if (c.startTimes && c.startTimes.length > 1) equal(c.startAt, null);
    }
  }
  const clocks = batch.map(({ race }) => race.categories.map(c => c.startTimes?.map(t => t.slice(11, 16)).join("/") ?? null));
  deepEqual(clocks, [
    ["07:00/07:20/07:40", "07:20/07:40"],
    ["10:00/10:30", "09:00/09:30", "08:00/08:30", "06:30/07:00", "06:00/07:00/07:30", "00:00/00:30", null, null],
    ["07:00"], [null, null, null],
    ["20:00", "06:00", "07:00", "06:00/06:30", "07:30/08:00", "09:00"],
    ["20:00", "21:00", "06:00", "21:00", "05:00", "00:00", "06:00", "05:00"],
    ["07:30/07:40", "08:00"], ["07:00/07:10", "08:00", "08:00"],
  ]);
  const groups = batch.map(b => b.race.categories);
  equal(groups[1][5].startTimes![0], "2027-04-18T00:00:00+08:00");
  equal(groups[1][7].elevationLoss, null);
  equal(groups[2][0].finishLocation, null);
  equal(groups[2][0].elevationGain, null);
  ok(groups[3].every(c => c.cutoffTimeHours === null && c.elevationGain === null));
  ok(groups[4].every(c => c.startLocation === null && c.finishLocation === null));
  equal(groups[4][4].elevationLoss, null);
  deepEqual(groups[6].map(c => c.finishLocation), ["青山江滩", "书卷路"]);
  deepEqual(groups[7].map(c => c.startLocation), ["双林村", "双林村", "星海小学"]);
});

test("all eight Final sections and original research match the public editorial copy", () => {
  for (const { candidate, race } of batch) {
    const section = (path: string) => "## 02｜" + read(`${input}/${path}`).toString()
      .split("## 02｜")[1].split("## 03｜")[0].trim();
    const final = section(candidate.finalDocument);
    equal(digest(final), candidate.guideSha256);
    equal(final, section(candidate.researchDocument));
    const guide = getRaceEditorialContent(race.eventId)!;
    const lines = final.slice(final.indexOf("### A｜")).split(/\n### (?![BCD]｜)/)[0].split("\n")
      .map(l => l.trim()).filter(l => l && !l.startsWith(">"));
    const text = (ps: { text: string }[]) => ps.map(p => p.text);
    deepEqual([
      "### A｜" + guide.impression.title, ...text(guide.impression.paragraphs),
      "### B｜" + guide.viewpoint.title, ...text(guide.viewpoint.paragraphs),
      "### C｜" + guide.evidence.title, ...guide.evidence.sections.flatMap(s =>
        ["**" + s.number + "｜" + s.title + "**", ...s.paragraphs]),
      "### D｜" + guide.suitability.title, ...guide.suitability.items.map(item =>
        (item.title ? "**" + item.title + "** " : "- ") + text(item.paragraphs).join("")),
      guide.transition,
    ], lines);
    equal(race.raceGuide?.closing, guide.transition);
  }
});

test("Weihai route tables retain independent segments, official codes, day offsets and changes of kit", () => {
  type Station = { stationCode: string; nameOriginal: string; segmentKm: number; segmentGainM: number;
    segmentLossM: number; cutoffOriginal: string; cutoffLocal2027: string | null };
  const { groups }: { groups: { points: Station[] }[] } = JSON.parse(read(`${input}/weihai/coursepoints_research.json`).toString());
  const { race } = batch[5];
  const vm = createRaceDetailViewModel(race);
  equal(groups.flatMap(g => g.points).length, 80);
  for (const [i, c] of race.categories.entries()) {
    const [start, ...rows] = groups[i].points;
    equal(start.stationCode, "START");
    equal(c.startLocation, "至海港湾");
    equal(c.finishLocation, "至海港湾");
    equal(c.coursePointDataStatus, "partial");
    equal(c.coursePoints!.length, rows.length);
    const section = selectRaceCategory(vm, c.categoryId).selectedCategory!.coursePointSection!;
    equal(section.points.length, rows.length);
    let km = 0, gain = 0, loss = 0;
    const bags: string[] = [];
    for (const [j, row] of rows.entries()) {
      const point = c.coursePoints![j];
      km += Math.round(row.segmentKm * 10);
      gain += row.segmentGainM;
      loss += row.segmentLossM;
      equal(point.distanceKm, km / 10);
      equal(point.displayOrder, j + 1);
      equal(point.cutoffAt, row.cutoffLocal2027);
      const time = row.cutoffOriginal.match(/^(\d+):(\d+)(?:\(\+(\d)\))?$/);
      if (time) {
        const base = Date.parse(c.startAt!.slice(0, 10) + "T00:00:00+08:00");
        equal(Date.parse(point.cutoffAt!), base + ((Number(time[3] ?? 0) * 24 + Number(time[1])) * 60 + Number(time[2])) * 60000);
      } else {
        equal(row.cutoffOriginal, "/");
        equal(point.cutoffAt, null);
      }
      equal(point.name, (row.stationCode === "FINISH" ? "" : row.stationCode + " ") + row.nameOriginal.replace("（换装）", ""));
      equal(section.points[j].name, point.name);
      if (point.services) { deepEqual(point.services, ["drop_bag"]); bags.push(row.stationCode); }
    }
    deepEqual(bags, i === 0 ? ["CP6", "CP10"] : i === 1 ? ["CP10"] : []);
    equal(gain, c.elevationGain);
    equal(km / 10, [156.2, 98.6, 58.5, 56.3, 45.6, 35.5, 35.5, 19.5][i]);
    equal(loss, [6126, 4436, 1690, 2900, 1248, 1516, 1516, 754][i]);
    equal(Date.parse(c.coursePoints!.at(-1)!.cutoffAt!) - Date.parse(c.startAt!), c.cutoffTimeHours! * 3600000);
  }
});

test("39 opaque Ctrip actions and only the cleared hotel cards use the original navigation payload", () => {
  const previous = Reflect.get(globalThis, "wx");
  const calls: Array<{ appId: string; path: string; envVersion: string }> = [];
  Reflect.set(globalThis, "wx", { navigateToMiniProgram(options: typeof calls[number] & {success(): void}) {
    const { appId, path, envVersion } = options;
    calls.push({ appId, path, envVersion });
    options.success();
  } });
  try {
    equal(batch20261215Hotels.length, 39);
    equal(candidateRecommendations20261215.length, 39);
    for (const { candidate, race } of batch) {
      const cleared = candidate.hotels.filter(h => h.gateStatus === "READY_FOR_GATE_REVIEW"
        && !["5247103", "1003980"].includes(h.hotelId));
      const cards = race.accommodationRecommendations;
      deepEqual(cards.map(c => c.hotelName), cleared.map(h => h.hotelName));
      for (const h of candidate.hotels) {
        const hotel = batch20261215Hotels.find(v => v.hotelId === "ctrip-" + h.hotelId);
        if (!h.action) {
          equal(h.hotelId, "1607339");
          equal(hotel, undefined);
          continue;
        }
        equal(h.action.appId, "wx0e6ed4f51db9d078");
        ok(h.action.path.startsWith("/pages/hotel/detail/index?id=" + h.hotelId + "&inday=2026-12-17&outday=2026-12-18&"));
        const action = { type: "mini_program", ...h.action } as const;
        deepEqual(hotel!.actions.wechat, action);
        const rec = candidateRecommendations20261215.find(v => v.hotelId === hotel!.hotelId)!;
        deepEqual([rec.recommendationTitle, rec.recommendationReason, rec.displayOrder],
          [h.recommendationTitle, h.reason, h.rankOriginal]);
        const index = cleared.indexOf(h);
        if (index < 0) continue;
        deepEqual(cards[index].actions.wechat, action);
        openHotelMiniProgram(cards[index].actions.wechat!, { success() {}, fail() { throw new Error("navigation failed"); } });
        deepEqual(calls.at(-1), { ...h.action, envVersion: "release" });
      }
    }
    equal(calls.length, 18);
  } finally {
    if (previous === undefined) Reflect.deleteProperty(globalThis, "wx");
    else Reflect.set(globalThis, "wx", previous);
  }
});
test("asset originals match the Manifest and compiled view models use the three safe derivatives", async () => {
  for (const { candidate: approved, race } of batch) {
    const prefix = `/races/${race.eventId}/2027`;
    const original = read(`public${prefix}/original.webp`);
    const source = await sharp(original).metadata();
    equal(original.length, approved.image.bytes);
    equal(createHash("sha256").update(original).digest("hex"), approved.image.sha256);
    deepEqual([source.width, source.height], [approved.image.width, approved.image.height]);
    const view = createRaceDetailViewModel(race);
    equal(view.coverImage, `${prefix}/cover-display-20261215.jpg`);
    equal(view.heroImage, `${prefix}/hero-display-20261215.jpg`);
    equal(view.heroMode, "aspectFill");
    const share = createRaceShareConfig(view);
    const derivatives = await Promise.all([
      view.coverImage!, view.heroImage!, share.appMessage.imageUrl!,
    ].map(async path => sharp(read(`public${path}`)).metadata()));
    const [cover, hero, shareImage] = derivatives;
    equal(cover.width * 9, cover.height * 16);
    equal(hero.width, hero.height * 2);
    deepEqual([shareImage.width, shareImage.height], [750, 600]);
    ok(derivatives.every(({ format }) => format === "jpeg"));
    equal(share.timeline.imageUrl, share.appMessage.imageUrl);
    equal(share.appMessage.path, `/pages/races/detail/index?editionId=${race.editionId}&source=share`);
    equal(share.timeline.query, `editionId=${race.editionId}&source=share`);
  }
});
