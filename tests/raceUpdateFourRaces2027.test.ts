import { deepEqual, equal, ok } from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { getRaceEditorialContent } from "../data/race-guides/index.ts";
import { getRaceAccommodationRecommendations } from "../data/accommodations/index.ts";
import input from "../docs/project/inputs/four-20261230/manifest.json" with { type: "json" };
import media from "../docs/project/inputs/four-20261230/media.json" with { type: "json" };
import { registrationDisplay } from "../lib/registrationDisplay.ts";
import { evaluatePrePublishFactGate } from "../lib/prePublishFactGate.ts";
import { createPublicRaceDetailResult, createPublicRaceListResult } from "../lib/raceGraphPublic.ts";
import { openHotelMiniProgram } from "../miniprogram/services/accommodation.ts";
import { loadRaceSourceRegistry } from "../scripts/race-update/sourceRegistry.ts";
import type { RaceGraphSnapshot } from "../types/raceUpdate.ts";

const root = "docs/project/inputs/four-20261230/";
const read = (file: string) => readFileSync(new URL("../" + file, import.meta.url));
const hash = (file: string) => createHash("sha256").update(read(file)).digest("hex");
const graph: RaceGraphSnapshot = JSON.parse(read("data/canonical/race-graph-v1.json").toString());
const records = input.races.map(r => graph.records.find(x => x.edition.editionName === r.name)!);
const registry = await loadRaceSourceRegistry();
const now = Date.parse("2026-12-30T17:10:00+08:00");

function detail(index: number, clock = now) {
  const id = records[index].edition.editionId;
  const res = createPublicRaceDetailResult(graph, id, clock);
  const list = createPublicRaceListResult(graph, clock);
  ok(res.status === 200 && list.status === 200);
  const race = res.body.race;
  equal(list.body.races.find(item => item.editionId === id)?.registrationStatus, race.registrationStatus);
  return race;
}

test("December four: original evidence and source-bound facts match their Edition and Category", () => {
  for (const record of records) {
    const id = record.edition.editionId;
    const entry = registry.editions.find(x => x.editionId === id);
    ok(entry);
    deepEqual(evaluatePrePublishFactGate(record, entry).issues, []);
    for (const owner of [record.event, record.edition, ...record.categories]) {
      for (const [field, binding] of Object.entries(owner.governance.fieldSources)) {
        const source = owner.governance.sources.find(x => x.sourceName === binding.sourceName)!;
        equal(source.sourceType, binding.sourceType);
        const raw = source.rawData!;
        equal(raw.editionId, id);
        if ("categoryId" in owner) equal(raw.categoryId, owner.categoryId);
        deepEqual(raw[field], Reflect.get(owner, field));
        if (source.sourceUrl) equal(entry.sources.find(x => x.sourceId === source.sourceRecordId)?.url, source.sourceUrl);
        if (raw.originalFile) equal(hash(String(raw.originalFile)), raw.sha256);
      }
    }
  }
});

test("West Lake and TDH-65 show verified facts without treating a first wave or range as personal times", () => {
  const races = [detail(0), detail(1), detail(2), detail(3)];
  const categories = races.flatMap(r => r.categories);
  deepEqual(categories.map(c => [c.distanceKm, c.elevationGain, c.cutoffTimeHours, c.startTimes?.map(t => t.slice(11,16)) ?? null]), [
    [21.0975, null, 3, ["07:40","08:00"]],
    [21.0975, null, null, null],
    [30, 2079, 6.75, ["07:00","07:10","07:20","07:30"]],
    [30, 2079, 4, ["11:30","12:00"]],
    [65, 3527, 17, null],
    [30, 1434, 6.5, ["07:00","07:20","07:40"]],
    [20, 650, 5, ["07:30","08:00"]],
  ]);
  deepEqual(categories.map(c => c.startTimes?.[0].slice(0,10) ?? null), ["2027-03-28",null,"2027-02-21","2027-02-21",null,"2027-03-14","2027-03-13"]);
  ok(categories.every(c => c.startAt === null && c.elevationLoss === null));
  for (const i of [1,3]) {
    const c = records[i].categories[0];
    equal(c.startTimes, null);
    equal(races[i].categories[0].startTimes, null);
    deepEqual(c.governance.missingFields, ["startTimes"]);
    ok(c.governance.sources.some(source => source.sourceType === "official" && source.rawData?.categoryId === c.categoryId));
    ok(c.startLocation && c.finishLocation);
  }
  ok(races.every(r => !r.raceStrategy));
  ok(races[2].categories.every(c => c.startLocation === "九峰公园西大门广场" && c.finishLocation === c.startLocation && !c.coursePoints));
  deepEqual(races[3].categories.map(c => c.name), ["TDH-65","VDH-30（黄金联赛）","CDH-20"]);
  deepEqual(records[3].categories.map(c => c.coursePoints?.length), [6,4,3]);
  deepEqual(races[3].categories.map(c => c.coursePoints?.map(p => p.distanceKm)), [[12.2,23.6,31.4,43.2,52.7,63.7],[12.2,18.6,26,30],[9.7,17,20]]);
  for (const c of races[3].categories) {
    equal(c.coursePointDataStatus,"partial");
    ok(c.coursePoints!.every(p => !p.cutoffAt && !p.services));
    if (c.distanceKm !== 65) equal(c.coursePoints!.at(-2)!.name, "CP7 朱仁民艺术馆");
  }
  ok(!/"(governance|rawData|fieldSources|internalFlags|pending|evidenceLocator)":/.test(JSON.stringify(races)));
});

test("Unpublished waves do not override publication holds or location conflicts", () => {
  for (const index of [1,3]) {
    const record = structuredClone(records[index]);
    const category = record.categories[0];
    for (const flag of ["do_not_publish", "start_location_conflict_needs_review", "finish_location_conflict_needs_review"]) {
      category.governance.internalFlags = [flag];
      const r = createPublicRaceDetailResult({...graph,records:[record]},record.edition.editionId,now);
      if (index === 1) equal(r.status,404);
      else {
        ok(r.status === 200);
        deepEqual(r.body.race.categories.map(c=>c.distanceKm),[30,20]);
      }
    }
  }
});

test("Ordinary applications, elite window and platform-only deadline stay separate", () => {
  const status = (i: number, at: string) => detail(i, Date.parse(at + "+08:00")).registrationStatus;
  equal(detail(0).registrationStatus, "registration_open");
  equal(status(0,"2027-01-06T18:00:00"), "registration_closed");
  equal(detail(1).registrationStatus,"registration_open");
  equal(status(1,"2027-01-07T17:00:00"),"registration_closed");
  equal(detail(2).registrationStatus,"upcoming");
  equal(status(2,"2026-12-31T10:00:00"),"registration_open");
  equal(status(2,"2027-01-05T10:00:00"),"registration_closed");
  equal(status(2,"2027-01-12T10:00:00"),"registration_closed");
  equal(records[3].edition.registrationCloseDate,null);
  equal(detail(3).registrationStatus,"registration_open");
  equal(status(3,"2026-12-30T09:59:59"),"unknown");
  equal(status(3,"2026-12-30T17:07:59"),"unknown");
  equal(status(3,"2026-12-30T17:08:00"),"registration_open");
  equal(status(3,"2027-02-28T23:59:58"),"registration_open");
  equal(status(3,"2027-02-28T23:59:59"),"unknown");
  equal(status(3,"2027-03-01T00:00:00"),"unknown");
  equal(records[3].edition.registrationCloseDate,null);
});

test("Only the reviewed Zhoushan default channel can show open, subject to contrary evidence", () => {
  const edition = records[3].edition;
  const t = Date.parse("2027-01-01T10:00:00+08:00");
  equal(registrationDisplay(edition,t),"registration_open");
  equal(registrationDisplay({...edition,registrationUrl:"https://example.org"},t),"unknown");
  equal(registrationDisplay({...edition,editionId:"another-2027"},t),"unknown");
  for (const registrationStatus of ["cancelled","lottery","waiting_list","registration_closed"] as const) {
    equal(registrationDisplay({...edition,registrationStatus},t),registrationStatus);
  }
  for (const patch of [{channelClose:null},{channelClose:"2027-02-28"},{channelClose:"invalid"},
    {channelScope:"other"},{categoryId:"TDH-65"},{phase:"payment"},{editionYear:2026},
    {registrationAvailability:"sold_out"},{registrationAvailability:"closed"},{soldOutOnChannel:["最酷"]}]) {
    const copy = structuredClone(edition);
    const entry = copy.governance.sources.find(s=>s.sourceUrl===copy.registrationUrl)!;
    Object.assign(entry.rawData!,patch);
    equal(registrationDisplay(copy,t),"unknown");
  }
  const copy = structuredClone(edition);
  copy.governance.sources.push({sourceName:"organizer",sourceType:"official",rawData:{
    editionId:edition.editionId,editionYear:2027,registrationStatus:"registration_closed"
  }});
  equal(registrationDisplay(copy,t),"unknown");
});

test("West Lake retains 130 minutes in Canonical and shows its last-wave rule only in the guide", () => {
  const west = records[1].categories[0];
  equal(west.cutoffTimeHours, 130 / 60);
  const race = detail(1);
  equal(race.categories[0].cutoffTimeHours, null);
  equal(JSON.stringify(race.raceGuide).split("2小时10分钟（按最后一枪起算）").length, 2);
  ok(!JSON.stringify(race).includes("2.166666"));
  equal(west.cutoffTimeHours, 130 / 60);
});

test("Four A–E texts match reviewed copy with the West Lake cutoff and Donghai continuation", () => {
  const normalize = (s: string) => s.replace(/\s+/g, "");
  for (const [i,r] of input.races.entries()) {
    const guide = getRaceEditorialContent(records[i].event.eventId)!;
    const final = read(root+r.guide).toString().trim();
    const original = read(root+r.research).toString();
    ok(original.includes(final));
    const full = r.key === "donghai" ? original.slice(original.indexOf(final)).split("## Trail Only")[0] : final;
    const reviewed = r.key === "west-lake"
      ? full.replace("且关门时间相对紧凑。", "关门时间为2小时10分钟（按最后一枪起算）。")
      : full;
    const expected = reviewed.replace(/^##+ E｜.*$/gm,"").replace(/^##+ (?:[A-D]|0[1-3])｜/gm,"").replace(/^- /gm,"").replaceAll("**","");
    const actual = [guide.impression.title,...guide.impression.paragraphs.map(p=>p.text),
      guide.viewpoint.title,...guide.viewpoint.paragraphs.map(p=>p.text),guide.evidence.title,
      ...guide.evidence.sections.flatMap(s=>[s.title,...s.paragraphs]),guide.suitability.title,
      ...guide.suitability.items.flatMap(s=>[s.title,...s.paragraphs.map(p=>p.text)]),guide.transition];
    equal(normalize(actual.join("")),normalize(expected));
  }
});

test("18 supplied actions are opaque. 17 approved jumps stay isolated from Baofujiao", () => {
  const original = read(root+"HOTEL_ACTIONS_ORIGINAL.txt").toString().match(/^\/pages\/hotel\/detail\/index\?[^\n]+/gm)!;
  const actions = input.races.flatMap(r=>r.hotels.flatMap(h=>h.action?[h.action]:[]));
  equal(new Set(original).size,18);
  deepEqual(original,actions.map(a=>a.path));
  ok(actions.every(a=>a.appId==="wx0e6ed4f51db9d078"));
  const previous = Reflect.get(globalThis,"wx");
  const jumps: unknown[] = [];
  Reflect.set(globalThis,"wx",{navigateToMiniProgram(o: {appId:string;path:string;envVersion:string;success():void}) {
    equal(o.envVersion,"release");
    jumps.push({appId:o.appId,path:o.path});
    o.success();
  }});
  try {
    for (const [i,r] of input.races.entries()) {
      const approved = r.hotels.filter(h=>i !== 1 || [2,3,4].includes(h.order));
      equal(approved.length,[5,3,4,5][i]);
      deepEqual(read(root+r.final).toString().match(/^\/pages\/hotel\/detail\/index\?[^\n]+/gm),r.hotels.flatMap(h=>h.action?[h.action.path]:[]));
      const stored = getRaceAccommodationRecommendations(records[i].edition.editionId);
      deepEqual(stored.map(x=>x.hotel.actions.wechat),approved.map(h=>({type:"mini_program",...h.action})));
      const cards=detail(i).accommodationRecommendations;
      deepEqual(cards.map(c=>[c.hotelName,c.recommendationTitle,c.recommendationReason,c.displayOrder]),approved.map(h=>[h.hotelName,h.title,h.description,h.order]));
      for (const c of cards) openHotelMiniProgram(c.actions.wechat!, {success(){},fail(){throw Error("jump");}});
    }
    equal(jumps.length,17);
    deepEqual(jumps,input.races.flatMap((r,i)=>r.hotels.filter(h=>i !== 1 || h.inputStatus==="REVIEW_READY").map(h=>h.action)));
  } finally {
    if (previous===undefined) Reflect.deleteProperty(globalThis,"wx");
    else Reflect.set(globalThis,"wx",previous);
  }
});

test("Four original hashes, twelve actual outputs and 16:9, 2:1, 5:4 ratios", () => {
  equal(media.length,12);
  for(const [i,r] of input.races.entries()){
    equal(hash("public/races/"+records[i].event.eventId+"/2027/original.webp"),r.image.sha256);
    const assets=media.filter(a=>a.editionId===records[i].edition.editionId);
    deepEqual(assets.map(a=>a.width/a.height),[16/9,2,5/4]);
    for(const a of assets) equal(hash("public"+a.path),a.sha256);
  }
});
