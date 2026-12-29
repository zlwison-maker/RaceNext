import type { Edition, SourceRecord } from "../types/event.ts";
import type { PublicRaceCategory } from "../types/publicRaceGraph.ts";

const id = "huanglong-extreme-endurance-race-2027";

function matchesDistances(actual: unknown, expected: number[]) {
  return Array.isArray(actual) && actual.length === expected.length &&
    expected.every((distance, i) => actual[i] === distance);
}

// WeChat 1.0.1 renders one tab per public category. Stage IDs are display keys
// only. They must never become registration targets or Canonical identities.
export function huanglong2027Display(
  edition: Pick<Edition, "editionId" | "editionYear" | "raceDate" | "endDate"> & {
    governance: { sources: SourceRecord[] };
  },
  categories: PublicRaceCategory[],
): PublicRaceCategory[] {
  if (edition.editionId !== id || edition.editionYear !== 2027 ||
      edition.raceDate !== "2027-06-24" || edition.endDate !== "2027-06-27") return categories;

  const daily = categories.map(c => ({
    ...c, shortName: c.name.replace(/(15|30|50)KM$/, " $1K"),
  }));
  const { sources } = edition.governance;
  const official = (ref: string) => sources.find(s =>
    s.sourceType === "official" && s.sourceRecordId === id + "-official-" + ref
    && s.rawData?.editionId === id && s.rawData.editionYear === 2027,
  )?.rawData;

  const schedule = official("e01e");
  const t2 = official("e01c");
  const t3 = official("e01b");
  const tea = daily.find(c => c.categoryId === id + "-30k");
  const lake = daily.find(c => c.categoryId === id + "-50k");

  // E01e assigns the second wave to BOTH challenges. If the reviewed
  // schedule changes, do not silently substitute a different gun or day.
  if (schedule?.competitionStartDate !== "2027-06-25" ||
      daily.some(c => ![id + "-15k", id + "-30k", id + "-50k"].includes(c.categoryId)) ||
      tea?.distanceKm !== 30 || lake?.distanceKm !== 50 ||
      tea.startTimes?.length !== 2 || lake.startTimes?.length !== 2 ||
      tea.startTimes[1] !== "2027-06-26T08:00:00+08:00" ||
      lake.startTimes[1] !== "2027-06-27T07:30:00+08:00" ||
      !tea.startLocation || !lake.startLocation || !tea.finishLocation ||
      tea.finishLocation !== schedule.venue ||
      tea.finishLocation !== lake.finishLocation ||
      (tea.cutoffTimeHours ?? 0) <= 0 || (lake.cutoffTimeHours ?? 0) <= 0) return daily;

  const options = sources.find(s => s.sourceRecordId === id + "-registration"
    && s.sourceType === "registration_platform" && s.rawData?.editionId === id
    && s.rawData.editionYear === 2027)?.rawData?.options;
  if (!Array.isArray(options)) return daily;

  const rows = [...daily];
  let order = Math.max(...daily.map(c => c.displayOrder));
  function addStage(challenge: "T2" | "T3", day: number, startAt: string,
    course: Pick<PublicRaceCategory, "distanceKm" | "elevationGain" | "elevationLoss" |
      "cutoffTimeHours" | "startLocation" | "finishLocation">) {
    const title = challenge === "T2" ? "黄龙双境 T2" : "黄龙三径 T3";
    const label = `${title}·D${day} ${course.distanceKm}K`;
    rows.push({
      categoryId: `${id}-${challenge.toLowerCase()}-d${day}`,
      name: label, shortName: label, displayOrder: ++order,
      distanceKm: course.distanceKm, elevationGain: course.elevationGain,
      elevationLoss: course.elevationLoss, cutoffTimeHours: course.cutoffTimeHours,
      startLocation: course.startLocation, finishLocation: course.finishLocation,
      startAt, startTimes: [startAt], registrationUrl: null, isPrimaryCategory: false,
      coursePoints: null, coursePointDataStatus: "unknown",
    });
  }

  if (options.includes("T2") && t2?.name === "黄龙双境 T2" &&
      matchesDistances(t2.stageDistancesKm, [30, 50])) {
    addStage("T2", 1, tea.startTimes[1], tea);
    addStage("T2", 2, lake.startTimes[1], lake);
  }
  if (options.includes("T3") && t3?.name === "黄龙三径 T3" &&
      matchesDistances(t3.stageDistancesKm, [22, 30, 50])) {
    // Stage only. E01b/E01e and E02, checked against the approved
    // docs/project/inputs/huanglong-20261225/manifest.json stageOnly entry.
    addStage("T3", 1, "2027-06-25T09:00:00+08:00", {
      distanceKm: 22, elevationGain: 923, elevationLoss: 1279, cutoffTimeHours: 6.5,
      startLocation: "二道海游客中心", finishLocation: tea.finishLocation,
    });
    addStage("T3", 2, tea.startTimes[1], tea);
    addStage("T3", 3, lake.startTimes[1], lake);
  }
  return rows;
}
