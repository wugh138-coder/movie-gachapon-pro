export interface Movie {
  id: string;
  title: string;
  originalTitle: string;
  rating: number;
  genres: string[];
  review: string;
  year: number;
  coverUrl: string;
}

/** 前端筛选面板支持的类型（与 API 中的 GENRE_MAPPING 对应） */
export const GENRES = [
  "全部",
  "动作",
  "科幻",
  "悬疑",
  "喜剧",
  "动画",
] as const;
