import { NextResponse } from "next/server";

const EMBY_URL = process.env.EMBY_URL?.replace(/\/$/, "");
const EMBY_API_KEY = process.env.EMBY_API_KEY;

function fetchWithTimeout(url: string, init: RequestInit, timeoutMs = 8000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  return fetch(url, { ...init, signal: ctrl.signal }).finally(() =>
    clearTimeout(timer)
  );
}

/** Emby 英文类型 → 中文映射（匹配前端筛选按钮） */
const GENRE_MAPPING: Record<string, string> = {
  Action: "动作",
  Adventure: "动作",
  "Science Fiction": "科幻",
  "Sci-Fi": "科幻",
  Fantasy: "科幻",
  Mystery: "悬疑",
  Thriller: "悬疑",
  Crime: "悬疑",
  Comedy: "喜剧",
  Animation: "动画",
  Animated: "动画",
};

export async function GET() {
  if (!EMBY_URL || !EMBY_API_KEY) {
    return NextResponse.json(
      {
        error: "缺少环境变量 EMBY_URL 或 EMBY_API_KEY，请在 .env.local 中配置",
      },
      { status: 500 }
    );
  }

  try {
    // 1. 并行获取 ServerId 和电影列表（减少等待时间）
    const infoPromise = fetchWithTimeout(
      `${EMBY_URL}/emby/System/Info`,
      {
        headers: {
          "X-Emby-Token": EMBY_API_KEY,
          Accept: "application/json",
        },
        cache: "no-store",
      }
    );

    const itemsUrl = new URL("/emby/Items", EMBY_URL);
    itemsUrl.searchParams.set("IncludeItemTypes", "Movie");
    itemsUrl.searchParams.set("Recursive", "true");
    itemsUrl.searchParams.set("Fields", "Genres,CommunityRating,Overview,ProductionYear");
    itemsUrl.searchParams.set("format", "json");

    const itemsPromise = fetchWithTimeout(itemsUrl.toString(), {
      headers: {
        "X-Emby-Token": EMBY_API_KEY,
        Accept: "application/json",
      },
      cache: "no-store",
    });

    const [infoRes, itemsRes] = await Promise.all([infoPromise, itemsPromise]);

    if (!itemsRes.ok) {
      const text = await itemsRes.text().catch(() => "");
      throw new Error(
        `Emby API 返回错误: ${itemsRes.status} ${itemsRes.statusText}${text ? ` - ${text}` : ""}`
      );
    }

    const infoData = infoRes.ok ? await infoRes.json() : {};
    const serverId = infoData.Id || "";

    const data = await itemsRes.json();

    const items = data.Items || [];

    const movies = items.map((item: any) => {
      // 映射 genres，保留未映射的原始值
      const rawGenres: string[] = item.Genres || [];
      const mappedGenres = rawGenres
        .map((g) => GENRE_MAPPING[g] || g)
        .filter((g, i, arr) => arr.indexOf(g) === i); // 去重

      return {
        id: String(item.Id),
        title: item.Name || "未知片名",
        originalTitle: item.OriginalTitle || item.Name || "",
        rating: typeof item.CommunityRating === "number" ? item.CommunityRating : 0,
        genres: mappedGenres,
        review: item.Overview || "暂无简介",
        year: item.ProductionYear || 0,
        coverUrl: `${EMBY_URL}/emby/Items/${item.Id}/Images/Primary?api_key=${EMBY_API_KEY}`,
      };
    });

    return NextResponse.json({
      movies,
      embyUrl: EMBY_URL,
      serverId,
      total: movies.length,
    });
  } catch (err: any) {
    console.error("[API /emby] 拉取 Emby 数据失败:", err);
    return NextResponse.json(
      { error: err.message || "无法连接到 Emby 服务器" },
      { status: 500 }
    );
  }
}
