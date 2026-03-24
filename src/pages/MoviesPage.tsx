import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { fetchMovies } from "@/services/movieService";
import type { Movie } from "@/data/movies";
import "../styles/globals.css";
import "../styles/movies.css";

const GENRES = ["Tất Cả", "Action", "Sci-Fi", "Drama", "Comedy", "Horror", "Animation", "Romance", "Thriller"];
const SORTS  = [
  { value: "rating",  label: "Đánh giá cao nhất" },
  { value: "newest",  label: "Mới nhất" },
  { value: "title",   label: "Tên A–Z" },
];

const StarIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" width="13" height="13">
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
  </svg>
);

const MoviesPage = () => {
  const navigate = useNavigate();
  const [allMovies, setAllMovies]         = useState<Movie[]>([]);
  const [loading, setLoading]             = useState(true);
  const [error, setError]                 = useState<string | null>(null);
  const [activeTab, setActiveTab]         = useState<"showing" | "coming">("showing");
  const [selectedGenre, setSelectedGenre] = useState("Tất Cả");
  const [sortBy, setSortBy]               = useState("rating");
  const [search, setSearch]               = useState("");

  useEffect(() => {
    fetchMovies()
      .then(setAllMovies)
      .catch((e) => { console.error(e); setError("Không thể tải danh sách phim."); })
      .finally(() => setLoading(false));
  }, []);

  const base = allMovies.filter((m) => activeTab === "showing" ? m.isNowShowing : m.isComingSoon);

  const filtered = useMemo(() => {
    let list = base;
    if (selectedGenre !== "Tất Cả") list = list.filter((m) => m.genre.includes(selectedGenre));
    if (search.trim()) list = list.filter((m) => m.title.toLowerCase().includes(search.toLowerCase()));
    if (sortBy === "rating")  list = [...list].sort((a, b) => b.rating - a.rating);
    if (sortBy === "newest")  list = [...list].sort((a, b) => new Date(b.releaseDate).getTime() - new Date(a.releaseDate).getTime());
    if (sortBy === "title")   list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    return list;
  }, [base, selectedGenre, sortBy, search]);

  const nowShowingCount = allMovies.filter((m) => m.isNowShowing).length;
  const comingSoonCount = allMovies.filter((m) => m.isComingSoon).length;

  return (
    <div className="movies-page">
      <Navbar />

      <div className="movies-hero">
        <div className="movies-hero-bg" />
        <div className="movies-hero-content">
          <p className="movies-hero-sub">Khám phá</p>
          <h1 className="movies-hero-title">Tất Cả Phim</h1>
          <p className="movies-hero-desc">Hàng trăm bộ phim hay đang chờ bạn — đặt vé ngay hôm nay.</p>
        </div>
      </div>

      <div className="container">
        {/* Tabs */}
        <div className="movies-tabs">
          {[
            { key: "showing", label: "🎬 Đang Chiếu", count: nowShowingCount },
            { key: "coming",  label: "🔜 Sắp Chiếu",  count: comingSoonCount },
          ].map(({ key, label, count }) => (
            <button
              key={key}
              className={`movies-tab${activeTab === key ? " movies-tab--active" : ""}`}
              onClick={() => setActiveTab(key as "showing" | "coming")}
            >
              {label}
              <span className="movies-tab-count">{count}</span>
            </button>
          ))}
        </div>

        {/* Filters */}
        <div className="movies-filters">
          <div className="movies-search">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
            </svg>
            <input className="movies-search-input" placeholder="Tìm phim..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="genre-chips">
            {GENRES.map((g) => (
              <button key={g} className={`genre-chip${selectedGenre === g ? " genre-chip--active" : ""}`} onClick={() => setSelectedGenre(g)}>{g}</button>
            ))}
          </div>
          <select className="movies-sort form-select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>

        {/* Loading / Error */}
        {loading && <p style={{ color: "var(--text-muted)", textAlign: "center", padding: "60px 0" }}>Đang tải phim…</p>}
        {error   && <p style={{ color: "var(--color-red)", textAlign: "center", padding: "60px 0" }}>{error}</p>}

        {!loading && !error && (
          <>
            <p className="movies-count">{filtered.length} bộ phim</p>
            {filtered.length === 0 ? (
              <div className="movies-empty"><p>Không tìm thấy phim phù hợp</p></div>
            ) : (
              <div className="movies-grid">
                {filtered.map((movie, i) => (
                  <div
                    key={movie.id}
                    className="movie-card-full"
                    style={{ animationDelay: `${i * 0.05}s` }}
                    onClick={() => navigate(`/movie/${movie.id}`)}
                  >
                    <div className="movie-card-full__poster-wrap">
                      <img src={movie.poster} alt={movie.title} className="movie-card-full__poster" loading="lazy" />
                      <div className="movie-card-full__overlay">
                        <button className="movie-card-full__book-btn">{movie.isNowShowing ? "Đặt Vé" : "Chi Tiết"}</button>
                      </div>
                      <span className="movie-card-full__age">{movie.ageRating}</span>
                      {movie.isVietnamese && <span className="movie-card-full__vn">🇻🇳 VN</span>}
                    </div>
                    <div className="movie-card-full__info">
                      <h3 className="movie-card-full__title">{movie.title}</h3>
                      <div className="movie-card-full__meta">
                        <span className="movie-card-full__genre">{movie.genre.slice(0, 2).join(" · ")}</span>
                        <span className="movie-card-full__rating"><StarIcon /> {movie.rating}</span>
                      </div>
                      <span className="movie-card-full__duration">⏱ {movie.duration}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <footer style={{ background: "var(--bg-secondary)", borderTop: "1px solid var(--border-color)", padding: "32px 24px", textAlign: "center", marginTop: 60 }}>
        <div style={{ maxWidth: 1400, margin: "0 auto" }}>
          <p style={{ fontSize: 20, fontWeight: 800, color: "var(--text-primary)", marginBottom: 6 }}>Cine<span style={{ color: "var(--color-red)" }}>X</span></p>
          <p style={{ fontSize: 13, color: "var(--text-muted)" }}>© 2024 CineX. Nền tảng đặt vé xem phim trực tuyến hàng đầu Việt Nam.</p>
        </div>
      </footer>
    </div>
  );
};

export default MoviesPage;
