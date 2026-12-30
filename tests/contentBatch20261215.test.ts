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
  const result = createPublicRaceDetailResult(graph, editionId, Date.parse("2026-12-16T08:00:00Z"));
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
    ["07:00"], ["05:00/05:30", "06:00/06:30/07:00", "06:30/07:00/07:30/08:00"],
    ["20:00", "06:00", "07:00", "06:00/06:30", "07:30/08:00", "09:00"],
    ["20:00", "21:00", "06:00", "21:00", "05:00", "00:00", "06:00", "05:00"],
    ["07:30/07:40", "08:00"], ["07:00/07:10", "08:00", "08:00"],
  ]);
  const groups = batch.map(b => b.race.categories);
  equal(groups[1][5].startTimes![0], "2027-04-18T00:00:00+08:00");
  equal(groups[1][7].elevationLoss, null);
  equal(groups[2][0].finishLocation, null);
  equal(groups[2][0].elevationGain, null);
  deepEqual(groups[3].map(c => [c.distanceKm, c.startTimes?.[0].slice(0, 10), c.elevationGain, c.elevationLoss, c.cutoffTimeHours]), [
    [60, "2027-03-20", 3330, 3330, 15],
    [40, "2027-03-21", 1683, 1683, 10],
    [25, "2027-03-20", 1026, 1026, 6],
  ]);
  const wenling = createRaceDetailViewModel(batch[3].race);
  for (const [i, c] of groups[3].entries()) {
    const data = batch[3].record.categories[i].governance.sources.find(s => s.rawData?.segmentLossM)?.rawData;
    equal(data?.routeDistanceKm, [62, 40.5, 25.5][i]);
    for (const [key, expected] of [["segmentGainM", c.elevationGain], ["segmentLossM", c.elevationLoss]] as const) {
      const segments: unknown = data?.[key];
      ok(Array.isArray(segments));
      equal(segments.length, [8, 5, 3][i]);
      equal(segments.reduce((sum, m) => sum + m, 0), expected);
    }
    const selected = selectRaceCategory(wenling, c.categoryId).selectedCategory!;
    deepEqual(selected.coreFacts.map(f => f.label), ["距离", "爬升", "下降", "关门时间"]);
  }
  equal(groups[5][0].name, "鲲·168K");
  equal(batch[5].record.edition.primaryCategoryName, groups[5][0].name);
  equal(batch[1].record.edition.registrationCloseDate, "2026-12-18");
  equal(batch[2].race.registrationStatus, "unknown");
  equal(batch[2].race.registrationUrl, null);
  equal(batch[3].race.registrationStatus, "upcoming");
  equal(batch[3].race.registrationUrl, null);
  equal(groups[4][5].distanceKm, 15);
  equal(groups[4][4].elevationLoss, null);
  deepEqual(groups[6].map(c => c.finishLocation), ["青山江滩", "书卷路"]);
  deepEqual(groups[7].map(c => c.startLocation), ["双林村", "双林村", "星海小学"]);
});

test("Gaoligong binds each route to its own 2027 archive and displays both locations", () => {
  const { id, record, race } = batch[4];
  const source = registry.editions.find(e => e.editionId === id)!.sources.find(s => s.sourceId === id + "-official-routes")!;
  equal(source.tier, "primary_official");
  equal(source.url, "https://mgucn.saihuitong.com/m/text?mid=58941");
  const vm = createRaceDetailViewModel(race);
  const bridge = "和顺古镇双虹桥";
  for (const [i, c] of race.categories.entries()) {
    const start = i === 5 ? bridge : "砚湖公园";
    deepEqual([c.startLocation, c.finishLocation], [start, bridge]);
    const facts = selectRaceCategory(vm, c.categoryId).selectedCategory!.executionFacts;
    deepEqual(facts.filter(f => ["start", "finish", "startFinish"].includes(f.key)).map(f => [f.key, f.value]),
      i === 5 ? [["startFinish", bridge]] : [["start", start], ["finish", bridge]]);
    const g = record.categories[i].governance;
    const raw = g.sources.find(s => s.sourceRecordId === source.sourceId)!.rawData!;
    const code = ["MGU168", "RCE120", "SSR80", "THT55", "TCZ35", "GEP15"][i];
    equal(raw.categoryId, c.categoryId);
    equal(raw.originalFile, `${input}/gaoligong/evidence/${code}KM.zip`);
    equal(digest(read(String(raw.originalFile))), raw.sha256);
    for (const field of ["startLocation", "finishLocation"] as const) {
      equal(g.fieldSources[field].sourceName, source.sourceId);
      equal(g.fieldSources[field].sourceType, "official");
      equal(raw[field], c[field]);
      ok(!g.missingFields.includes(field));
    }
  }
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
  const { hotels }: { hotels: Array<{
    id: string; decision: string; recommendationTitle?: string; recommendationReason?: string;
  }> } = JSON.parse(read(`${input}/verification.json`).toString());
  equal(hotels.filter(h => h.decision === "HOLD").length, 3);
  deepEqual(batch.map(({ race }) => race.accommodationRecommendations.length), [5, 4, 5, 4, 5, 5, 5, 4]);
  deepEqual(batch[7].race.accommodationRecommendations.map(h => h.hotelId), ["ctrip-119243016", "ctrip-56449298", "ctrip-1302028", "ctrip-14221815"]);
  ok(batch[4].race.accommodationRecommendations[2].recommendationReason.includes("08:00–23:00"));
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
      const cleared = candidate.hotels.filter(h => hotels.find(x => x.id === h.hotelId)!.decision === "公开");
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
        const review = hotels.find(x => x.id === h.hotelId)!;
        const expected = [review.recommendationTitle ?? h.recommendationTitle, review.recommendationReason ?? h.reason, h.rankOriginal];
        deepEqual([rec.recommendationTitle, rec.recommendationReason, rec.displayOrder], expected);
        const index = cleared.indexOf(h);
        if (index < 0) continue;
        const card = cards[index];
        deepEqual([card.recommendationTitle, card.recommendationReason, card.displayOrder], expected);
        deepEqual(card.actions.wechat, action);
        openHotelMiniProgram(cards[index].actions.wechat!, { success() {}, fail() { throw new Error("navigation failed"); } });
        deepEqual(calls.at(-1), { ...h.action, envVersion: "release" });
      }
    }
    equal(calls.length, 37);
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
    equal(view.heroImage, `${prefix}/hero-display-20261216.jpg`);
    equal(view.heroMode, "aspectFill");
    const share = createRaceShareConfig(view);
    const derivatives = await Promise.all([
      view.coverImage!, view.heroImage!, share.appMessage.imageUrl!,
    ].map(async path => sharp(read(`public${path}`)).metadata()));
    const [cover, hero, shareImage] = derivatives;
    equal(cover.width * 9, cover.height * 16);
    equal(hero.width, hero.height * 2);
    equal(hero.isProgressive, false);
    deepEqual([shareImage.width, shareImage.height], [750, 600]);
    ok(derivatives.every(({ format }) => format === "jpeg"));
    equal(share.timeline.imageUrl, share.appMessage.imageUrl);
    equal(share.appMessage.path, `/pages/races/detail/index?editionId=${race.editionId}&source=share`);
    equal(share.timeline.query, `editionId=${race.editionId}&source=share`);
  }
});

test("only Baofujiao's unresolved status is omitted, without a trailing separator", () => {
  const { race } = batch[2];
  const vm = createRaceDetailViewModel(race);
  equal(vm.registrationDisplay, null);
  equal(vm.headerMetaDisplay, [vm.dateDisplay, vm.headerLocationDisplay].join(" · "));
  equal(createRaceDetailViewModel({ ...race, registrationStatus: "registration_closed" }).registrationDisplay, "报名已结束");
  equal(createRaceDetailViewModel({ ...batch[0].race, registrationStatus: "unknown" }).registrationDisplay, "报名信息待确认");
});

test("detail image errors use the same edition Cover once, keeping share assets and older races intact", async () => {
  const previous = Reflect.get(globalThis, "Page");
  let handleError!: () => void;
  Reflect.set(globalThis, "Page", (page: { handleHeroImageError(): void }) => { handleError = page.handleHeroImageError; });
  try {
    const detailPage = "../miniprogram/pages/races/detail/index.ts";
    await import(detailPage);
    for (const { edition } of graph.records) {
      if (edition.editionId === "west-lake-half-marathon-2027") {
        equal(createPublicRaceDetailResult(graph, edition.editionId).status, 404);
        continue;
      }
      const detail = createRaceDetailViewModel(getRace(edition.editionId));
      const share = createRaceShareConfig(detail);
      const data = { detail, heroImageFailed: false, heroCoverFallback: null as string | null };
      const page = { data, setData(patch: Partial<typeof data>) { Object.assign(data, patch); } };
      handleError.call(page);
      equal(data.heroImageFailed, true);
      equal(data.heroCoverFallback, batch.some(b => b.id === edition.editionId) ? detail.coverImage : null);
      handleError.call(page);
      equal(data.heroCoverFallback, null);
      deepEqual(createRaceShareConfig(data.detail), share);
    }
  } finally {
    if (previous === undefined) Reflect.deleteProperty(globalThis, "Page");
    else Reflect.set(globalThis, "Page", previous);
  }
});
