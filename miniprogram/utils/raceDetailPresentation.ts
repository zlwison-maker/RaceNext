import type {
  PublicCoursePoint,
  PublicRaceCategory,
  PublicRaceDetail,
  PublicRaceGuide,
  PublicRaceStrategy,
  PublicAccommodationRecommendation,
  RaceType,
  RegistrationStatus,
} from "../types/races";
import { formatRaceDate, formatRaceLocation } from "./racePresentation";

export type RaceFactViewModel = {
  key: string;
  label: string;
  value: string;
};

export type CategoryViewModel = {
  categoryId: string;
  label: string;
  name: string;
  isPrimaryCategory: boolean;
  coreFacts: RaceFactViewModel[];
  executionFacts: RaceFactViewModel[];
  coursePointSection: CoursePointSectionViewModel | null;
};

export type CoursePointViewModel = {
  pointId: string;
  type: PublicCoursePoint["type"];
  pointLabel: string;
  name: string;
  factsDisplay: string | null;
  serviceDisplay: string | null;
};

export type CoursePointSectionViewModel = {
  title: "补给与关门";
  points: CoursePointViewModel[];
};

export type RaceGuideSectionViewModel = {
  title: string;
  body: string[];
};

export type RaceGuideNumberedSectionViewModel = RaceGuideSectionViewModel & {
  number: string;
};

export type RaceGuideViewModel = {
  opening: RaceGuideSectionViewModel;
  judgment: RaceGuideSectionViewModel;
  experiences: Array<RaceGuideNumberedSectionViewModel & {
    conclusion: string | null;
  }>;
  runnerFit: {
    title: string;
    introduction: string | null;
    items: RaceGuideNumberedSectionViewModel[];
  } | null;
  closing: string | null;
};

export type RaceStrategyViewModel = PublicRaceStrategy;

export type AccommodationRecommendationViewModel = PublicAccommodationRecommendation & {
  wechatAction: NonNullable<PublicAccommodationRecommendation["actions"]["wechat"]> | null;
};

type RaceDetailPresentationInput = Omit<PublicRaceDetail, "accommodationRecommendations"> & {
  accommodationRecommendations?: PublicAccommodationRecommendation[];
};

export type RaceDetailViewModel = {
  editionId: string;
  raceId: string;
  name: string;
  coverImage: string | null;
  heroImage: string | null;
  heroMode: "aspectFill";
  heroFocalPoint: string;
  heroUsesFocalBackground: boolean;
  dateDisplay: string;
  locationDisplay: string;
  headerLocationDisplay: string;
  headerMetaDisplay: string;
  registrationDisplay: string | null;
  categories: CategoryViewModel[];
  showCategorySelector: boolean;
  selectedCategoryId: string;
  selectedCategory: CategoryViewModel | null;
  raceGuide: RaceGuideViewModel | null;
  raceStrategy: RaceStrategyViewModel | null;
  showRaceStrategy: boolean;
  accommodationRecommendations: AccommodationRecommendationViewModel[];
  hasAccommodation: boolean;
};

const HERO_FOCAL_POINTS: Readonly<Record<string, string>> = {
  "shanghai-marathon-2026": "82% 50%",
  "kailas-gongga-100-2026": "44% 50%",
};

export function createRaceDetailViewModel(race: RaceDetailPresentationInput): RaceDetailViewModel {
  const accommodationRecommendations = race.accommodationRecommendations ?? [];
  const categories = race.categories
    .slice()
    .sort((left, right) => left.displayOrder - right.displayOrder)
    .map((category) => toCategoryViewModel(category, race.raceType, race.categories.length === 1));
  const selectedCategory = categories.find(({ isPrimaryCategory }) => isPrimaryCategory) ?? categories[0] ?? null;
  const showCategorySelector = categories.length > 1;
  const raceStrategy = toRaceStrategyViewModel(race.raceStrategy);
  const dateDisplay = formatRaceDate(race.raceDate, race.endDate);
  const locationDisplay = formatRaceLocation(race, true);
  const headerLocationDisplay = formatRaceLocation(race);
  // The platform has closed, but the organizer has not confirmed a race-wide cutoff.
  const registrationDisplay = race.editionId === "outopia-baofujiao-trail-2027" && race.registrationStatus === "unknown"
    ? null
    : formatRegistrationStatus(race.registrationStatus);
  const headerMetaDisplay = [dateDisplay, headerLocationDisplay, registrationDisplay]
    .filter((value): value is string => Boolean(value))
    .join(" · ");

  return {
    editionId: race.editionId,
    raceId: race.eventId,
    name: formatRaceTitle(race.name),
    coverImage: race.coverImage,
    heroImage: race.heroImage,
    heroMode: "aspectFill",
    heroFocalPoint: HERO_FOCAL_POINTS[race.editionId] ?? "50% 50%",
    heroUsesFocalBackground: race.editionId === "shanghai-marathon-2026",
    dateDisplay,
    locationDisplay,
    headerLocationDisplay,
    headerMetaDisplay,
    registrationDisplay,
    categories,
    showCategorySelector,
    selectedCategoryId: selectedCategory?.categoryId ?? "",
    selectedCategory,
    raceGuide: toRaceGuideViewModel(race.raceGuide),
    raceStrategy,
    showRaceStrategy: raceStrategy?.categoryId === selectedCategory?.categoryId,
    accommodationRecommendations: accommodationRecommendations
      .slice()
      .sort((left, right) => left.displayOrder - right.displayOrder)
      .map((recommendation) => ({
        ...recommendation,
        wechatAction: recommendation.actions.wechat ?? null,
      })),
    hasAccommodation: accommodationRecommendations.length > 0,
  };
}

function formatRaceTitle(name: string): string {
  return name.replace(/^(\d{4})(?=\S)/, "$1 ");
}

export function selectRaceCategory(
  detail: RaceDetailViewModel,
  categoryId: string,
): RaceDetailViewModel {
  const selectedCategory = detail.categories.find((category) => category.categoryId === categoryId);
  if (!selectedCategory) return detail;
  return {
    ...detail,
    selectedCategoryId: categoryId,
    selectedCategory,
    showRaceStrategy: detail.raceStrategy?.categoryId === categoryId,
  };
}

function formatSingleCategoryName(name: string): string {
  if (name === "Marathon") return "马拉松";
  if (name === "Half Marathon") return "半程马拉松";
  return name;
}

function toCategoryViewModel(
  category: PublicRaceCategory,
  raceType: RaceType,
  isSingleCategory: boolean,
): CategoryViewModel {
  const coreFacts: RaceFactViewModel[] = [];
  const executionFacts: RaceFactViewModel[] = [];

  if (category.distanceKm !== null) {
    coreFacts.push({ key: "distance", label: "距离", value: `${formatNumber(category.distanceKm)} km` });
  }
  if (category.elevationGain !== null) {
    coreFacts.push({ key: "elevationGain", label: "爬升", value: `${formatNumber(category.elevationGain)} m` });
  }
  if (category.elevationLoss !== null) {
    coreFacts.push({ key: "elevationLoss", label: "下降", value: `${formatNumber(category.elevationLoss)} m` });
  }
  if (category.cutoffTimeHours !== null) {
    coreFacts.push({ key: "cutoff", label: "关门时间", value: `${formatNumber(category.cutoffTimeHours)} h` });
  }
  if (category.startAt) {
    executionFacts.push({ key: "startAt", label: "出发时间", value: formatStartAt(category.startAt) });
  } else if (category.startTimes?.length) {
    executionFacts.push({
      key: "startTimes",
      label: "出发时间",
      value: formatStartTimes(category.startTimes),
    });
  }
  if (category.startLocation && category.startLocation === category.finishLocation) {
    executionFacts.push({ key: "startFinish", label: "起终点", value: category.startLocation });
  } else {
    if (category.startLocation) {
      executionFacts.push({
        key: "start",
        label: "起点",
        value: category.categoryId === "beijing-marathon-2026-marathon"
          && category.startLocation === "Tian'anmen Square"
          ? "天安门广场"
          : category.startLocation,
      });
    }
    if (category.finishLocation) {
      executionFacts.push({
        key: "finish",
        label: "终点",
        value: category.categoryId === "beijing-marathon-2026-marathon"
          && category.finishLocation === "Landscape Avenue, Central Area of Beijing Olympic Park"
          ? "奥林匹克公园中心区景观大道"
          : category.finishLocation,
      });
    }
  }

  return {
    categoryId: category.categoryId,
    label: category.shortName ?? category.name,
    name: isSingleCategory ? formatSingleCategoryName(category.name) : category.name,
    isPrimaryCategory: category.isPrimaryCategory,
    coreFacts,
    executionFacts,
    coursePointSection: toCoursePointSectionViewModel(category, raceType),
  };
}

function toCoursePointSectionViewModel(
  category: PublicRaceCategory,
  raceType: RaceType,
): CoursePointSectionViewModel | null {
  if (!isTrailRaceType(raceType)
    || (category.coursePointDataStatus !== "available" && category.coursePointDataStatus !== "partial")
    || !category.coursePoints?.length) {
    return null;
  }

  let checkpointIndex = 0;
  const points = category.coursePoints
    .slice()
    .sort((left, right) => left.displayOrder - right.displayOrder || left.pointId.localeCompare(right.pointId))
    .map((point) => {
      if (point.type === "checkpoint") checkpointIndex += 1;
      return toCoursePointViewModel(point, category.startAt, checkpointIndex);
    });

  return {
    title: "补给与关门",
    points,
  };
}

function toCoursePointViewModel(
  point: PublicCoursePoint,
  categoryStartAt: string | null,
  checkpointIndex: number,
): CoursePointViewModel {
  const distanceDisplay = point.distanceKm === null ? null : `${formatNumber(point.distanceKm)} km`;
  const cutoffDisplay = formatCoursePointCutoff(point.cutoffAt, categoryStartAt);

  return {
    pointId: point.pointId,
    type: point.type,
    pointLabel: point.type === "finish"
      ? "FINISH"
      : point.type === "water_point"
        ? "WP"
        : formatSequence(checkpointIndex - 1),
    name: point.name,
    factsDisplay: [distanceDisplay, cutoffDisplay].filter((value): value is string => Boolean(value)).join(" · ") || null,
    serviceDisplay: formatCoursePointServices(point.services),
  };
}

function formatCoursePointCutoff(cutoffAt: string | null, categoryStartAt: string | null): string | null {
  if (!cutoffAt) return null;
  const cutoff = parseLocalDateTime(cutoffAt);
  if (!cutoff) return null;

  const startDate = categoryStartAt ? parseLocalDate(categoryStartAt) : null;
  if (!startDate) return `关门 ${cutoff.time}`;

  const dayOffset = calendarDayNumber(cutoff) - calendarDayNumber(startDate);
  if (dayOffset <= 0) return `关门 ${cutoff.time}`;
  if (dayOffset === 1) return `次日 ${cutoff.time}`;
  return `第${dayOffset + 1}日 ${cutoff.time}`;
}

function formatCoursePointServices(services: PublicCoursePoint["services"]): string | null {
  if (!services?.length) return null;
  const labels: Record<NonNullable<PublicCoursePoint["services"]>[number], string> = {
    water: "补水",
    food: "补给",
    hot_food: "热食",
    drop_bag: "换装",
    medical: "医疗",
  };
  return services.map((service) => labels[service]).join(" · ");
}

type LocalDateParts = { year: number; month: number; day: number };

function parseLocalDate(value: string): LocalDateParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return null;
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

function parseLocalDateTime(value: string): (LocalDateParts & { time: string }) | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
  if (!match) return null;
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
    time: `${match[4]}:${match[5]}`,
  };
}

function calendarDayNumber(value: LocalDateParts): number {
  return Math.floor(Date.UTC(value.year, value.month - 1, value.day) / 86_400_000);
}

function toRaceGuideViewModel(guide: PublicRaceGuide | null): RaceGuideViewModel | null {
  if (!guide) return null;

  return {
    opening: guide.opening,
    judgment: guide.judgment,
    experiences: guide.experiences.slice(0, 3).map((experience, index) => ({
      ...experience,
      number: formatSequence(index),
    })),
    runnerFit: guide.runnerFit
      ? {
          ...guide.runnerFit,
          items: guide.runnerFit.items.map((item, index) => ({
            ...item,
            number: formatSequence(index),
          })),
        }
      : null,
    closing: guide.closing,
  };
}

function toRaceStrategyViewModel(strategy: PublicRaceStrategy | null): RaceStrategyViewModel | null {
  if (!strategy) return null;
  return {
    ...strategy,
    items: strategy.items.slice(0, 3).map((item) => ({
      ...item,
      paragraphs: item.paragraphs.map((paragraph) => ({ ...paragraph })),
    })),
  };
}

function formatSequence(index: number): string {
  return String(index + 1).padStart(2, "0");
}

function isTrailRaceType(raceType: RaceType): boolean {
  return raceType === "trail" || raceType === "ultra_trail" || raceType === "utmb";
}

function formatRegistrationStatus(status: RegistrationStatus): string | null {
  const labels: Partial<Record<RegistrationStatus, string>> = {
    upcoming: "报名未开始",
    registration_not_announced: "报名时间待公布",
    registration_open: "报名中",
    lottery: "抽签中",
    waiting_list: "候补中",
    registration_closed: "报名已结束",
    race_finished: "赛事已结束",
    cancelled: "赛事已取消",
    unknown: "报名信息待确认",
  };
  return labels[status] ?? null;
}

function formatStartAt(value: string): string {
  const dateTime = value.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (dateTime) return `${dateTime[1]}.${dateTime[2]}.${dateTime[3]} ${dateTime[4]}:${dateTime[5]}`;
  const dateOnly = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnly) return `${dateOnly[1]}.${dateOnly[2]}.${dateOnly[3]}`;
  return value;
}

function formatStartTimes(values: string[]): string {
  const parsed = values.map(parseStartTime);
  if (parsed.some((value) => value === null)) return `${values.join(" / ")} 分枪`;

  const startTimes = parsed as Array<NonNullable<ReturnType<typeof parseStartTime>>>;
  const dates = new Set(startTimes.map(({ date }) => date));
  if (dates.size === 1) {
    return `${startTimes[0].date} ${startTimes.map(({ time }) => time).join(" / ")} 分枪`;
  }
  const displays = startTimes.map(({ date, time }) => `${date} ${time}`);
  return `${displays.join(" / ")} 分枪`;
}

function parseStartTime(value: string): { date: string; time: string } | null {
  const dateTime = value.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (!dateTime) return null;
  return {
    date: `${dateTime[1]}.${dateTime[2]}.${dateTime[3]}`,
    time: `${dateTime[4]}:${dateTime[5]}`,
  };
}

function formatNumber(value: number): string {
  const [integer, decimal] = String(value).split(".");
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return decimal ? `${grouped}.${decimal}` : grouped;
}
