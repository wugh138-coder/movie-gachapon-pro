"use client";

import { useState, useCallback, useEffect } from "react";
import {
  Film,
  Star,
  Sparkles,
  X,
  RotateCcw,
  Clapperboard,
  Loader2,
  AlertCircle,
  Play,
  ExternalLink,
} from "lucide-react";
import { GENRES, Movie } from "./data/movies";

export default function Home() {
  // ── Data states ──
  const [movies, setMovies] = useState<Movie[]>([]);
  const [embyUrl, setEmbyUrl] = useState<string>("");
  const [serverId, setServerId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // ── Filter states ──
  const [selectedGenres, setSelectedGenres] = useState<string[]>(["全部"]);
  const [minRating, setMinRating] = useState<number>(7.0);

  // ── Animation & result states ──
  const [isSpinning, setIsSpinning] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [noResults, setNoResults] = useState(false);
  const [flashNumber, setFlashNumber] = useState(1);

  // ── Fetch Emby data on mount ──
  useEffect(() => {
    let cancelled = false;

    async function fetchEmbyMovies() {
      try {
        setLoading(true);
        setFetchError(null);

        const res = await Promise.race([
          fetch("/api/emby", { next: { revalidate: 0 } }),
          new Promise<Response>((_, reject) =>
            setTimeout(() => reject(new Error("请求超时，请检查网络")), 8000)
          ),
        ]);
        const json = await res.json();

        if (!res.ok) {
          throw new Error(json.error || `服务器错误 (${res.status})`);
        }

        if (!cancelled) {
          setMovies(json.movies || []);
          setEmbyUrl(json.embyUrl || "");
          setServerId(json.serverId || "");
        }
      } catch (err: any) {
        if (!cancelled) {
          setFetchError(err.message || "无法加载电影数据");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchEmbyMovies();
    return () => {
      cancelled = true;
    };
  }, []);

  // ── Genre selection ──
  const toggleGenre = useCallback((genre: string) => {
    setSelectedGenres((prev) => {
      if (genre === "全部") return ["全部"];
      const withoutAll = prev.filter((g) => g !== "全部");
      if (prev.includes(genre)) {
        const updated = withoutAll.filter((g) => g !== genre);
        return updated.length === 0 ? ["全部"] : updated;
      }
      return [...withoutAll, genre];
    });
  }, []);

  // ── Filter logic ──
  const getFilteredMovies = useCallback(() => {
    return movies.filter((movie) => {
      const matchesRating = movie.rating >= minRating;
      const matchesGenre =
        selectedGenres.includes("全部") ||
        movie.genres.some((g) => selectedGenres.includes(g));
      return matchesRating && matchesGenre;
    });
  }, [movies, selectedGenres, minRating]);

  // ── Flashing number during spin ──
  useEffect(() => {
    if (!isSpinning) return;
    const interval = setInterval(() => {
      setFlashNumber(Math.floor(Math.random() * Math.max(movies.length, 1)) + 1);
    }, 80);
    return () => clearInterval(interval);
  }, [isSpinning, movies.length]);

  // ── Spin handler ──
  const handleSpin = useCallback(() => {
    if (isSpinning || movies.length === 0) return;

    setIsSpinning(true);
    setShowResult(false);
    setNoResults(false);
    setSelectedMovie(null);

    setTimeout(() => {
      const filtered = getFilteredMovies();

      if (filtered.length === 0) {
        setNoResults(true);
        setIsSpinning(false);
        setShowResult(true);
        return;
      }

      const randomMovie =
        filtered[Math.floor(Math.random() * filtered.length)];
      setSelectedMovie(randomMovie);
      setIsSpinning(false);
      setShowResult(true);
    }, 1500);
  }, [isSpinning, movies.length, getFilteredMovies]);

  // ── Close result ──
  const handleCloseResult = useCallback(() => {
    setShowResult(false);
    setNoResults(false);
    setSelectedMovie(null);
  }, []);

  // ── Spin again ──
  const handleSpinAgain = useCallback(() => {
    handleCloseResult();
    setTimeout(() => handleSpin(), 300);
  }, [handleCloseResult, handleSpin]);

  // ── Watch now ──
  const handleWatchNow = useCallback(
    (movieId: string) => {
      if (!embyUrl || !serverId) return;
      const url = `${embyUrl}/web/index.html#!/item?id=${movieId}&serverId=${serverId}`;
      window.open(url, "_blank", "noopener,noreferrer");
    },
    [embyUrl, serverId]
  );

  // ── Poster error fallback ──
  const handlePosterError = (
    e: React.SyntheticEvent<HTMLImageElement>,
    title: string
  ) => {
    const target = e.currentTarget;
    target.style.display = "none";
    // show the fallback div sibling
    const fallback = target.nextElementSibling as HTMLElement | null;
    if (fallback) fallback.style.display = "flex";
  };

  return (
    <main className="min-h-screen flex flex-col items-center px-4 py-8 bg-gradient-to-b from-gray-950 via-gray-900 to-gray-950">
      {/* Background decorative elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-purple-900/10 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-blue-900/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-900/5 rounded-full blur-3xl" />
      </div>

      {/* Header */}
      <header className="relative z-10 text-center mb-10 animate-float-up">
        <div className="inline-flex items-center gap-3 mb-4">
          <Clapperboard className="w-10 h-10 text-purple-400" />
          <h1 className="text-4xl md:text-6xl font-black tracking-tight bg-gradient-to-r from-purple-400 via-pink-400 to-blue-400 bg-clip-text text-transparent">
            电影盲盒扭蛋机
          </h1>
          <Clapperboard className="w-10 h-10 text-purple-400" />
        </div>
        <p className="text-gray-400 text-lg md:text-xl max-w-lg mx-auto">
          Movie Gachapon Pro — 不知道看什么？让命运替你决定！
        </p>
      </header>

      {/* Loading State */}
      {loading && (
        <section className="relative z-10 flex flex-col items-center justify-center py-20 animate-float-up">
          <Loader2 className="w-12 h-12 text-purple-400 animate-spin mb-4" />
          <p className="text-gray-400 text-lg">正在连接你的 Emby 媒体库…</p>
        </section>
      )}

      {/* Error State */}
      {fetchError && !loading && (
        <section className="relative z-10 w-full max-w-xl mb-10 animate-float-up">
          <div className="bg-red-900/20 border border-red-800 rounded-2xl p-6 text-center">
            <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-red-300 mb-2">连接 Emby 失败</h3>
            <p className="text-red-400/80 text-sm mb-4">{fetchError}</p>
            <p className="text-gray-500 text-xs mb-4">
              请检查 .env.local 中的 EMBY_URL 和 EMBY_API_KEY 是否正确配置，并确保 Emby 服务器可访问。
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-2 rounded-full bg-red-600/20 text-red-300 font-medium hover:bg-red-600/30 transition-colors"
            >
              重试
            </button>
          </div>
        </section>
      )}

      {/* Empty library state */}
      {!loading && !fetchError && movies.length === 0 && (
        <section className="relative z-10 flex flex-col items-center py-16 animate-float-up">
          <Film className="w-16 h-16 text-gray-600 mb-4" />
          <p className="text-gray-400 text-lg">你的 Emby 媒体库里暂时没有电影~</p>
        </section>
      )}

      {/* Filter Panel */}
      {!loading && !fetchError && movies.length > 0 && (
        <section
          className="relative z-10 w-full max-w-2xl mb-10 animate-float-up"
          style={{ animationDelay: "0.1s" }}
        >
          <div className="bg-gray-900/80 backdrop-blur-sm border border-gray-800 rounded-2xl p-6 md:p-8 shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl font-bold flex items-center gap-2 text-gray-200">
                <Sparkles className="w-5 h-5 text-purple-400" />
                筛选条件
              </h2>
              <span className="text-xs text-gray-500">
                库中共 {movies.length} 部影片
              </span>
            </div>

            {/* Genre Selection */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-400 mb-3">
                电影类型（可多选）
              </label>
              <div className="flex flex-wrap gap-2">
                {GENRES.map((genre) => (
                  <button
                    key={genre}
                    onClick={() => toggleGenre(genre)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 border ${
                      selectedGenres.includes(genre)
                        ? "bg-purple-600/20 border-purple-500 text-purple-300 shadow-[0_0_15px_rgba(139,92,246,0.3)]"
                        : "bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-600 hover:text-gray-300"
                    }`}
                  >
                    {genre}
                  </button>
                ))}
              </div>
            </div>

            {/* Rating Slider */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="block text-sm font-medium text-gray-400">
                  最低评分
                </label>
                <span className="text-2xl font-black text-purple-400 tabular-nums">
                  {minRating.toFixed(1)}
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="10"
                step="0.1"
                value={minRating}
                onChange={(e) => setMinRating(parseFloat(e.target.value))}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-gray-600 mt-1">
                <span>0</span>
                <span>5</span>
                <span>10</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Gachapon Core Area */}
      {!loading && !fetchError && movies.length > 0 && (
        <section
          className="relative z-10 flex flex-col items-center animate-float-up"
          style={{ animationDelay: "0.2s" }}
        >
          {/* Machine visualization */}
          <div
            className={`relative mb-6 transition-transform duration-100 ${
              isSpinning ? "animate-shake" : ""
            }`}
          >
            <div className="w-48 h-48 md:w-56 md:h-56 rounded-3xl bg-gradient-to-br from-gray-800 to-gray-900 border-2 border-gray-700 flex items-center justify-center shadow-2xl animate-glow-pulse">
              <div className="w-36 h-36 md:w-44 md:h-44 rounded-2xl bg-gray-950 border border-gray-800 flex items-center justify-center overflow-hidden">
                {isSpinning ? (
                  <span className="text-5xl md:text-6xl font-black text-purple-400 animate-number-flash tabular-nums">
                    {flashNumber}
                  </span>
                ) : (
                  <Film className="w-16 h-16 text-gray-700" />
                )}
              </div>
            </div>

            {/* Decorative lights */}
            <div className="absolute -top-2 left-4 w-3 h-3 rounded-full bg-purple-500 shadow-[0_0_10px_rgba(139,92,246,0.8)]" />
            <div className="absolute -top-2 right-4 w-3 h-3 rounded-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.8)]" />
            <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-pink-500 shadow-[0_0_10px_rgba(236,72,153,0.8)]" />
          </div>

          {/* Spin Button */}
          <button
            onClick={handleSpin}
            disabled={isSpinning}
            className={`group relative px-10 py-4 rounded-full text-xl font-black tracking-wide transition-all duration-300 ${
              isSpinning
                ? "bg-gray-800 text-gray-500 cursor-not-allowed scale-95"
                : "bg-gradient-to-r from-purple-600 via-pink-600 to-blue-600 text-white shadow-[0_0_30px_rgba(139,92,246,0.4)] hover:shadow-[0_0_50px_rgba(139,92,246,0.6)] hover:scale-105 active:scale-95"
            }`}
          >
            <span className="flex items-center gap-3">
              <Sparkles
                className={`w-6 h-6 ${
                  isSpinning ? "" : "group-hover:rotate-12 transition-transform"
                }`}
              />
              {isSpinning ? "扭蛋运转中..." : "扭一下 (Insert Coin)"}
              <Sparkles
                className={`w-6 h-6 ${
                  isSpinning ? "" : "group-hover:-rotate-12 transition-transform"
                }`}
              />
            </span>
          </button>

          <p className="text-gray-500 text-sm mt-3">
            当前候选池：{getFilteredMovies().length} 部电影
          </p>
        </section>
      )}

      {/* Result Modal */}
      {showResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 animate-scale-in">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={handleCloseResult}
          />

          {/* Modal Content */}
          <div className="relative z-10 w-full max-w-md bg-gray-900/95 backdrop-blur-md border border-gray-700 rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-800">
              <h3 className="text-lg font-bold text-gray-200 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-yellow-400" />
                {noResults ? "哎呀..." : "恭喜抽中！"}
              </h3>
              <button
                onClick={handleCloseResult}
                className="p-1 rounded-lg hover:bg-gray-800 transition-colors"
              >
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            {/* No Results State */}
            {noResults ? (
              <div className="p-8 text-center">
                <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-gray-800 flex items-center justify-center">
                  <Film className="w-10 h-10 text-gray-600" />
                </div>
                <p className="text-gray-300 text-lg font-medium mb-2">
                  没有找到符合条件的电影
                </p>
                <p className="text-gray-500 text-sm">
                  调低评分或多选几个类型再试试吧！
                </p>
                <button
                  onClick={handleCloseResult}
                  className="mt-6 px-6 py-2 rounded-full bg-gray-800 text-gray-300 font-medium hover:bg-gray-700 transition-colors"
                >
                  返回调整筛选
                </button>
              </div>
            ) : selectedMovie ? (
              /* Movie Card */
              <div className="p-6">
                {/* Poster */}
                <div className="relative w-full aspect-[2/3] max-h-72 rounded-xl overflow-hidden bg-gray-800 mb-5 shadow-lg">
                  <img
                    src={selectedMovie.coverUrl}
                    alt={selectedMovie.title}
                    className="w-full h-full object-cover"
                    onError={(e) => handlePosterError(e, selectedMovie.title)}
                    loading="eager"
                  />
                  {/* Fallback placeholder (hidden by default, shown on error) */}
                  <div
                    className="absolute inset-0 hidden flex-col items-center justify-center bg-gradient-to-br from-gray-800 to-gray-900"
                    style={{ display: "none" }}
                  >
                    <Film className="w-12 h-12 text-gray-600 mb-2" />
                    <span className="text-gray-500 text-sm font-medium px-4 text-center">
                      {selectedMovie.title}
                    </span>
                  </div>
                </div>

                {/* Movie Info */}
                <div className="mb-4">
                  <h4 className="text-2xl font-black text-white mb-1">
                    {selectedMovie.title}
                  </h4>
                  {selectedMovie.originalTitle &&
                    selectedMovie.originalTitle !== selectedMovie.title && (
                      <p className="text-gray-500 text-sm mb-3">
                        {selectedMovie.originalTitle}
                        {selectedMovie.year > 0 && ` · ${selectedMovie.year}`}
                      </p>
                    )}
                  {(!selectedMovie.originalTitle ||
                    selectedMovie.originalTitle === selectedMovie.title) &&
                    selectedMovie.year > 0 && (
                      <p className="text-gray-500 text-sm mb-3">
                        {selectedMovie.year}
                      </p>
                    )}

                  {/* Rating & Genres */}
                  <div className="flex items-center gap-3 mb-4 flex-wrap">
                    <div className="flex items-center gap-1 bg-yellow-500/10 border border-yellow-500/20 px-3 py-1 rounded-full">
                      <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                      <span className="text-yellow-400 font-bold">
                        {selectedMovie.rating > 0
                          ? selectedMovie.rating.toFixed(1)
                          : "暂无评分"}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {selectedMovie.genres.map((g) => (
                        <span
                          key={g}
                          className="px-2 py-1 text-xs font-medium bg-purple-500/10 text-purple-300 rounded-md border border-purple-500/20"
                        >
                          {g}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Review / Overview */}
                  <div className="bg-gray-800/50 border-l-4 border-purple-500 rounded-r-lg p-4">
                    <p className="text-gray-300 text-sm leading-relaxed">
                      {selectedMovie.review}
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col gap-3">
                  {/* 立即观看 - 彩蛋功能 */}
                  <button
                    onClick={() => handleWatchNow(selectedMovie.id)}
                    className="w-full px-4 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold text-sm hover:shadow-[0_0_25px_rgba(16,185,129,0.4)] transition-all active:scale-95 flex items-center justify-center gap-2"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    立即观看
                    <ExternalLink className="w-3.5 h-3.5 opacity-70" />
                  </button>

                  <div className="flex gap-3">
                    <button
                      onClick={handleSpinAgain}
                      className="flex-1 px-4 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold text-sm hover:shadow-[0_0_20px_rgba(139,92,246,0.4)] transition-all active:scale-95 flex items-center justify-center gap-2"
                    >
                      <RotateCcw className="w-4 h-4" />
                      再扭一次
                    </button>
                    <button
                      onClick={handleCloseResult}
                      className="px-4 py-3 rounded-xl bg-gray-800 text-gray-300 font-bold text-sm hover:bg-gray-700 transition-colors"
                    >
                      关闭
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="relative z-10 mt-auto pt-12 pb-6 text-center text-gray-600 text-sm">
        <p> Movie Gachapon Pro · 已接入你的 Emby 媒体库</p>
      </footer>
    </main>
  );
}
