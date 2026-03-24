import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { fetchCinemas, fetchCities, fetchShowtimes } from "@/services/cinemaService";
import { fetchNowShowing } from "@/services/movieService";
import type { ApiCinema, ApiShowtimeSlot } from "@/services/cinemaService";
import type { Movie } from "@/data/movies";
import "../styles/globals.css";
import "../styles/showtimes.css";

const getDates = () => {
  const days   = ["CN","T2","T3","T4","T5","T6","T7"];
  const months = ["Th1","Th2","Th3","Th4","Th5","Th6","Th7","Th8","Th9","Th10","Th11","Th12"];
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return { key: d.toISOString().split("T")[0], day: days[d.getDay()], date: d.getDate(), month: months[d.getMonth()], isToday: i === 0 };
  });
};

const DATES = getDates();

const StarIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" width="12" height="12">
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
  </svg>
);

// Map: key = `${movieId}-${cinemaId}` → ApiShowtimeSlot[]
type ShowtimeMap = Record<string, ApiShowtimeSlot[]>;

const ShowtimesPage = () => {
  const navigate = useNavigate();
  const [cities, setCities]                     = useState<string[]>([]);
  const [cinemas, setCinemas]                   = useState<ApiCinema[]>([]);
  const [movies, setMovies]                     = useState<Movie[]>([]);
  const [showtimeMap, setShowtimeMap]           = useState<ShowtimeMap>({});
  const [loading, setLoading]                   = useState(true);
  const [showtimesLoading, setShowtimesLoading] = useState(false);
  const [error, setError]                       = useState<string | null>(null);
  const [selectedCity, setSelectedCity]         = useState("");
  const [selectedDate, setSelectedDate]         = useState(DATES[0].key);
  const [selectedCinema, setSelectedCinema]     = useState<number | "all">("all");
  const [expandedMovie, setExpandedMovie]       = useState<number | null>(null);

  // Initial load: cities, cinemas, movies
  useEffect(() => {
    Promise.all([fetchCities(), fetchCinemas(), fetchNowShowing()])
      .then(([c, cin, m]) => {
        setCities(c);
        setCinemas(cin);
        setMovies(m);
        if (c.length > 0) setSelectedCity(c[0]);
      })
      .catch((e) => { console.error(e); setError("Không thể tải dữ liệu."); })
      .finally(() => setLoading(false));
  }, []);

  // Reload showtimes when date / city / cinema changes
  useEffect(() => {
    if (!selectedDate || cinemas.length === 0 || movies.length === 0) return;
    setShowtimesLoading(true);
    const cityCinemas = cinemas.filter((c) => c.city === selectedCity);
    const targets = selectedCinema === "all" ? cityCinemas : cityCinemas.filter((c) => c.id === selectedCinema);

    Promise.all(
      movies.flatMap((movie) =>
        targets.map((cinema) =>
          fetchShowtimes({ movieId: movie.id, cinemaId: cinema.id, date: selectedDate })
            .then((slots) => ({ key: `${movie.id}-${cinema.id}`, times: slots }))
            .catch(() => ({ key: `${movie.id}-${cinema.id}`, times: [] as ApiShowtimeSlot[] }))
        )
      )
    )
      .then((results) => {
        const map: ShowtimeMap = {};
        results.forEach(({ key, times }) => { map[key] = times; });
        setShowtimeMap(map);
      })
      .finally(() => setShowtimesLoading(false));
  }, [selectedDate, selectedCity, selectedCinema, cinemas, movies]);

  const cityCinemas    = cinemas.filter((c) => c.city === selectedCity);
  const displayCinemas = selectedCinema === "all" ? cityCinemas : cityCinemas.filter((c) => c.id === selectedCinema);

  return (
    <div className="showtimes-page">
      <Navbar />

      <div className="showtimes-hero">
        <div className="showtimes-hero-bg" />
        <div className="showtimes-hero-content">
          <p className="showtimes-hero-sub">Xem ngay</p>
          <h1 className="showtimes-hero-title">Lịch Chiếu Phim</h1>
          <p className="showtimes-hero-desc">Chọn ngày, thành phố và suất chiếu phù hợp với bạn.</p>
        </div>
      </div>

      <div className="container">
        {loading && <p style={{ color: "var(--text-muted)", textAlign: "center", padding: "60px 0" }}>Đang tải dữ liệu…</p>}
        {error   && <p style={{ color: "var(--color-red)", textAlign: "center", padding: "60px 0" }}>{error}</p>}

        {!loading && !error && (
          <>
            {/* Controls */}
            <div className="showtimes-controls">
              {/* City */}
              <div className="showtimes-control-group">
                <label className="showtimes-label">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" />
                  </svg>
                  Thành Phố
                </label>
                <div className="city-select-chips">
                  {cities.map((c) => (
                    <button key={c} className={`city-chip${selectedCity === c ? " city-chip--active" : ""}`}
                      onClick={() => { setSelectedCity(c); setSelectedCinema("all"); }}>{c}</button>
                  ))}
                </div>
              </div>

              {/* Date */}
              <div className="showtimes-control-group">
                <label className="showtimes-label">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect width="18" height="18" x="3" y="4" rx="2" ry="2" /><line x1="16" x2="16" y1="2" y2="6" /><line x1="8" x2="8" y1="2" y2="6" /><line x1="3" x2="21" y1="10" y2="10" />
                  </svg>
                  Ngày Chiếu
                </label>
                <div className="date-chips">
                  {DATES.map((d) => (
                    <button key={d.key} className={`date-chip${selectedDate === d.key ? " date-chip--active" : ""}`} onClick={() => setSelectedDate(d.key)}>
                      <span className="date-chip__day">{d.isToday ? "Hôm nay" : d.day}</span>
                      <span className="date-chip__num">{d.date}</span>
                      <span className="date-chip__month">{d.month}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Cinema filter */}
              {cityCinemas.length > 0 && (
                <div className="showtimes-control-group">
                  <label className="showtimes-label">Rạp Chiếu</label>
                  <div className="cinema-filter-chips">
                    <button className={`cinema-filter-chip${selectedCinema === "all" ? " cinema-filter-chip--active" : ""}`} onClick={() => setSelectedCinema("all")}>Tất cả rạp</button>
                    {cityCinemas.map((c) => (
                      <button key={c.id} className={`cinema-filter-chip${selectedCinema === c.id ? " cinema-filter-chip--active" : ""}`} onClick={() => setSelectedCinema(c.id)}>
                        {c.name.replace(/CGV |Lotte Cinema |Galaxy Cinema |BHD Star Cineplex /, "")}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {showtimesLoading && <p style={{ color: "var(--text-muted)", textAlign: "center", padding: "20px 0" }}>Đang tải lịch chiếu…</p>}

            {/* Results */}
            {displayCinemas.length === 0 ? (
              <div className="showtimes-empty"><p>Chưa có rạp chiếu tại {selectedCity}.</p></div>
            ) : (
              <div className="showtimes-list">
                {movies.map((movie) => (
                  <div key={movie.id} className="showtime-movie-row">
                    <div
                      className={`showtime-movie-header${expandedMovie === movie.id ? " showtime-movie-header--open" : ""}`}
                      onClick={() => setExpandedMovie(expandedMovie === movie.id ? null : movie.id)}
                    >
                      <img src={movie.poster} alt={movie.title} className="showtime-movie-poster" />
                      <div className="showtime-movie-info">
                        <h3 className="showtime-movie-title">{movie.title}</h3>
                        <div className="showtime-movie-meta">
                          <span>{movie.genre.slice(0, 2).join(" · ")}</span>
                          <span>⏱ {movie.duration}</span>
                          <span className="showtime-rating"><StarIcon /> {movie.rating}</span>
                          <span className="showtime-age">{movie.ageRating}</span>
                        </div>
                      </div>
                      <button className="showtime-movie-toggle">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                          style={{ transform: expandedMovie === movie.id ? "rotate(180deg)" : "rotate(0)", transition: "transform 0.3s" }}>
                          <path d="m6 9 6 6 6-6" />
                        </svg>
                      </button>
                    </div>

                    {expandedMovie === movie.id && (
                      <div className="showtime-cinemas">
                        {displayCinemas.map((cinema) => {
                          const times = showtimeMap[`${movie.id}-${cinema.id}`] ?? [];
                          return (
                            <div key={cinema.id} className="showtime-cinema-row">
                              <div className="showtime-cinema-name">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <rect width="20" height="20" x="2" y="2" rx="2" /><path d="M7 2v20M17 2v20M2 12h20" />
                                </svg>
                                {cinema.name}
                              </div>
                              {times.length === 0 ? (
                                <span style={{ color: "var(--text-muted)", fontSize: 13 }}>Không có suất chiếu</span>
                              ) : (
                                <div className="showtime-slots">
                                  {times.map((t) => (
                                    <button key={t.id} className="showtime-slot"
                                      onClick={() => navigate(`/seats/${movie.id}?cinema=${cinema.id}&time=${t.time}&date=${selectedDate}&showtimeId=${t.id}`)}>
                                      {t.time}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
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

export default ShowtimesPage;
