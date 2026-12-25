import type { Hotel, RaceAccommodationRecommendation } from "../../types/accommodation.ts";

export const huanglongHotels: Hotel[] = [
  {
    "hotelId": "ctrip-5381426",
    "hotelName": "松潘县太阳河国际大酒店",
    "actions": {
      "wechat": {
        "type": "mini_program",
        "appId": "wx0e6ed4f51db9d078",
        "path": "/pages/hotel/detail/index?id=5381426&inday=2026-12-27&outday=2026-12-28&biz=1&ouid=link&AllianceID=9729651&sid=327120872&guid=10650054344_share_9729651_1798187762724&sct=open_platform"
      }
    }
  },
  {
    "hotelId": "ctrip-107201136",
    "hotelName": "松潘雲熙客栈（松州古城景区店）",
    "actions": {
      "wechat": {
        "type": "mini_program",
        "appId": "wx0e6ed4f51db9d078",
        "path": "/pages/hotel/detail/index?id=107201136&inday=2026-12-27&outday=2026-12-28&biz=1&ouid=link&AllianceID=9729651&sid=327120872&guid=10650054344_share_9729651_1798187802938&sct=open_platform"
      }
    }
  },
  {
    "hotelId": "ctrip-121946831",
    "hotelName": "松州古城一号院·隐奢民宿",
    "actions": {
      "wechat": {
        "type": "mini_program",
        "appId": "wx0e6ed4f51db9d078",
        "path": "/pages/hotel/detail/index?id=121946831&inday=2026-12-27&outday=2026-12-28&biz=1&ouid=link&AllianceID=9729651&sid=327120872&guid=10650054344_share_9729651_1798187825993&sct=open_platform"
      }
    }
  },
  {
    "hotelId": "ctrip-131766174",
    "hotelName": "朵兰达V酒店（阿坝松潘古城店）",
    "actions": {
      "wechat": {
        "type": "mini_program",
        "appId": "wx0e6ed4f51db9d078",
        "path": "/pages/hotel/detail/index?biz=1&id=131766174&inday=2026-12-25&outday=2026-12-26&ouid=link&AllianceID=9729651&sid=327120872&guid=10650054344_share_9729651_1798187848229&sct=open_platform"
      }
    }
  }
];

export const huanglongRecommendations: RaceAccommodationRecommendation[] = [
  {
    "recommendationId": "huanglong-extreme-endurance-race-2027-ctrip-5381426",
    "editionId": "huanglong-extreme-endurance-race-2027",
    "hotelId": "ctrip-5381426",
    "reasonType": "race_service",
    "recommendationTitle": "主会场旁的常规酒店",
    "recommendationReason": "酒店位于松州古城北门旁，曾被列为2026年多日赛住宿套餐的酒店选项。适合希望把赛前领物、每日完赛后的休息以及多日赛摆渡集合安排在主会场附近的跑者。",
    "evidenceBasis": "mixed",
    "evidenceRefs": [
      "https://hotels.ctrip.com/hotels/5381426.html",
      "https://www.thepaper.cn/newsDetail_forward_32786592"
    ],
    "displayOrder": 1
  },
  {
    "recommendationId": "huanglong-extreme-endurance-race-2027-ctrip-107201136",
    "editionId": "huanglong-extreme-endurance-race-2027",
    "hotelId": "ctrip-107201136",
    "reasonType": "start_proximity",
    "recommendationTitle": "住在古城北门一侧",
    "recommendationReason": "客栈位于古城真武街，适合偏好古城小型客栈、希望将领物和短中距离比赛的日程集中在北门片区的跑者。客栈不提供早餐，比赛早晨请提前安排餐食。",
    "evidenceBasis": "mixed",
    "evidenceRefs": [
      "https://hotels.ctrip.com/hotels/107201136.html"
    ],
    "displayOrder": 2
  },
  {
    "recommendationId": "huanglong-extreme-endurance-race-2027-ctrip-121946831",
    "editionId": "huanglong-extreme-endurance-race-2027",
    "hotelId": "ctrip-121946831",
    "reasonType": "finish_proximity",
    "recommendationTitle": "参赛同时体验古城生活",
    "recommendationReason": "民宿位于松州古城北街文庙后巷，适合陪同家人一起来松潘、希望参赛之外也在古城停留的跑者。完赛回到古城后，无需再跨区返回黄龙景区住宿。",
    "evidenceBasis": "mixed",
    "evidenceRefs": [
      "https://hotels.ctrip.com/hotels/121946831.html"
    ],
    "displayOrder": 3
  },
  {
    "recommendationId": "huanglong-extreme-endurance-race-2027-ctrip-131766174",
    "editionId": "huanglong-extreme-endurance-race-2027",
    "hotelId": "ctrip-131766174",
    "reasonType": "other",
    "recommendationTitle": "适合连续几天比赛的城区住宿",
    "recommendationReason": "酒店位于松潘城区金坑坝，设有洗衣房，适合参加 T2、T3、需要连续几天整理比赛衣物和装备的跑者。酒店不在北门主会场旁，赛晨及夜间完赛后应提前安排往返古城的交通。",
    "evidenceBasis": "mixed",
    "evidenceRefs": [
      "https://hotels.ctrip.com/hotels/131766174.html"
    ],
    "displayOrder": 4
  }
];
