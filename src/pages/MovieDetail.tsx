import { useState, useEffect } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import type { Movie } from "@/data/movies";
import { cities as localCities, cinemas as localCinemas } from "@/data/movies";
import { fetchMovieById } from "@/services/movieService";
import { fetchCinemas, fetchShowtimes } from "@/services/cinemaService";
import type { ApiCinema, ApiShowtimeSlot } from "@/services/cinemaService";
import { fetchReviewsByMovie, createReview } from "@/services/reviewService";
import type { ApiReview } from "@/services/reviewService";
import { useAuth } from "@/context/AuthContext";
import Navbar from "@/components/Navbar";
import "../styles/moviedetail.css";
import "../styles/globals.css";

const StarIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="star-icon" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
  </svg>
);

const MovieDetail = () => {
  const { id }            = useParams();
  const navigate          = useNavigate();
  const [searchParams]    = useSearchParams();
  const { user, isLoggedIn } = useAuth();
  const [activeTab, setActiveTab]           = useState(searchParams.get("tab") || "showtimes");
  const [movie, setMovie]                   = useState<Movie | null>(null);
  const [allCinemas, setAllCinemas]         = useState<ApiCinema[]>([]);
  const [cinemas, setCinemas]               = useState<ApiCinema[]>([]);
  const [availableCities, setAvailableCities] = useState<string[]>(localCities);
  const [showtimes, setShowtimes]           = useState<ApiShowtimeSlot[]>([]);
  const [loadingMovie, setLoadingMovie]     = useState(true);
  const [selectedCity, setSelectedCity]     = useState("");
  const [selectedDate, setSelectedDate]     = useState("");
  const [selectedShowtime, setSelectedShowtime] = useState("");
  const [reviews, setReviews]               = useState<ApiReview[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [newRating, setNewRating]           = useState(8);
  const [newComment, setNewComment]         = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError]       = useState("");

  // ─── Fetch movie ──────────────────────────────────────────────────
  useEffect(() => {
    window.scrollTo(0, 0);
    setSelectedDate(new Date().toISOString().split("T")[0]);
    if (!id) return;
    setLoadingMovie(true);
    fetchMovieById(Number(id))
      .then(setMovie)
      .catch(() => setMovie(null))
      .finally(() => setLoadingMovie(false));
  }, [id]);

  // ─── Fetch all cinemas once, derive cities ────────────────────────
  useEffect(() => {
    if (!movie) return;
    fetchCinemas()
      .then((all) => {
        setAllCinemas(all);
        // Derive unique cities from backend data
        const cities = [...new Set(all.map((c) => c.city).filter(Boolean))];
        if (cities.length > 0) {
          setAvailableCities(cities);
          if (!selectedCity) setSelectedCity(cities[0]);
        } else {
          setAvailableCities(localCities);
          if (!selectedCity) setSelectedCity(localCities[0]);
        }
      })
      .catch(() => {
        // Fallback: use local cinema data
        const fallback: ApiCinema[] = localCinemas.map((c) => ({ ...c, id: c.id }));
        setAllCinemas(fallback);
        setAvailableCities(localCities);
        if (!selectedCity) setSelectedCity(localCities[0]);
      });
  }, [movie]);

  // ─── Filter cinemas by selected city ──────────────────────────────
  useEffect(() => {
    if (!selectedCity || allCinemas.length === 0) return;
    setCinemas(allCinemas.filter((c) => c.city === selectedCity));
  }, [selectedCity, allCinemas]);

  // ─── Fetch showtimes ──────────────────────────────────────────────
  useEffect(() => {
    if (!movie || !selectedDate) return;
    fetchShowtimes({ movieId: movie.id, date: selectedDate })
      .then((slots) => {
        if (slots.length > 0) {
          setShowtimes(slots);
        } else {
          // Fallback static showtimes matching the selected city's cinemas
          const filteredCinemas = allCinemas.filter((c) => c.city === selectedCity);
          const fallbackData: ApiShowtimeSlot[] = filteredCinemas.length > 0
            ? filteredCinemas.flatMap((c) =>
                ["10:30", "13:45", "16:15", "19:00", "21:30"].map((time, idx) => ({
                  id: c.id * 1000 + idx, // dummy ID for fallback
                  movieId: movie.id,
                  cinemaId: c.id,
                  screenId: 1,
                  startTime: `${selectedDate}T${time}:00`,
                  endTime: `${selectedDate}T${time}:00`,
                  basePrice: 85000,
                  time: time,
                  date: selectedDate,
                }))
              )
            : [];
          setShowtimes(fallbackData);
        }
      })
      .catch(() => setShowtimes([]));
  }, [movie, selectedDate, allCinemas, selectedCity]);

  // ─── Fetch reviews ────────────────────────────────────────────────
  useEffect(() => {
    if (!movie) return;
    setLoadingReviews(true);
    fetchReviewsByMovie(movie.id)
      .then(setReviews)
      .finally(() => setLoadingReviews(false));
  }, [movie]);

  // ─── Submit a new review (requires login) ────────────────────────
  const handleSubmitReview = async () => {
    if (!movie || !user || !newComment.trim()) return;
    setSubmittingReview(true);
    setReviewError("");
    try {
      const result = await createReview({
        movieId: movie.id,
        userId: user.id,
        rating: newRating,
        comment: newComment.trim(),
      });
      // Instantly add to the top of the list
      // Backend doesn't return userName, so we inject it for instant local display
      setReviews((prev) => [{ ...result, userName: user.name }, ...prev]);
      setNewComment("");
      setNewRating(8);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Không thể gửi đánh giá. Vui lòng thử lại.";
      setReviewError(msg);
    } finally {
      setSubmittingReview(false);
    }
  };

  const nextDates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return d.toISOString().split("T")[0];
  });

  const formatDate = (dateStr: string) => {
    const d    = new Date(dateStr);
    const days = ["CN","T2","T3","T4","T5","T6","T7"];
    return { day: days[d.getDay()], date: d.getDate(), month: d.getMonth() + 1 };
  };

  if (loadingMovie) return (
    <div className="movie-detail-page">
      <Navbar />
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "60vh", color: "var(--text-muted)" }}>
        Đang tải thông tin phim…
      </div>
    </div>
  );

  if (!movie) return (
    <div className="page-content" style={{ textAlign: "center", padding: "100px 24px" }}>
      <Navbar />
      <h2 style={{ color: "var(--text-primary)" }}>Phim không tồn tại</h2>
      <button className="btn btn-primary" style={{ marginTop: 20 }} onClick={() => navigate("/")}>
        Về trang chủ
      </button>
    </div>
  );

  const getEmbedUrl = (url: string) => {
    if (!url) return "";
    // Handle standard youtube.com/watch?v=VIDEO_ID
    const watchMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&]+)/);
    if (watchMatch && watchMatch[1]) {
      return `https://www.youtube.com/embed/${watchMatch[1]}`;
    }
    return url;
  };

  return (
    <div className="movie-detail-page">
      <Navbar />

      {/* Backdrop */}
      <div className="movie-detail-backdrop">
        <img src={movie.heroImage || movie.poster} alt={movie.title} className="movie-detail-backdrop-img" />
        <div className="movie-detail-backdrop-gradient" />
      </div>

      {/* Content */}
      <div className="movie-detail-content animate-fade-in">
        <div className="movie-detail-grid">
          {/* Poster Column */}
          <div className="movie-detail-poster-col">
            <img src={movie.poster} alt={movie.title} className="movie-detail-poster" />
            <div className="movie-detail-poster-actions">
              {user?.role === "Admin" ? (
                <button className="btn btn-secondary" style={{ opacity: 0.6, cursor: "not-allowed" }} disabled title="Administrator accounts cannot make purchases">
                  🔒 Admin không thể đặt vé
                </button>
              ) : (
                <button className="btn btn-primary" onClick={() => navigate(`/seats/${movie.id}`)}>
                  🎟 Đặt Vé Ngay
                </button>
              )}
              <button className="btn btn-secondary" onClick={() => setActiveTab("trailer")}>
                ▶ Xem Trailer
              </button>
            </div>
          </div>

          {/* Info Column */}
          <div className="movie-detail-info-col">
            <h1 className="movie-detail-title">{movie.title}</h1>

            <div className="movie-detail-meta-row">
              <div className="detail-meta-item">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                </svg>
                {movie.duration}
              </div>
              <div className="detail-meta-item">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
                </svg>
                {new Date(movie.releaseDate).toLocaleDateString("vi-VN")}
              </div>
              <div className="detail-meta-item">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
                </svg>
                {movie.country}
              </div>
              <span className="badge badge-red">{movie.ageRating}</span>
            </div>

            <div className="movie-detail-genres">
              {movie.genre.map((g) => <span key={g} className="genre-tag">{g}</span>)}
            </div>

            <div className="movie-detail-rating-row">
              <div className="rating-large">
                <StarIcon />
                <span>{movie.rating}</span>
                <small>/ 10</small>
              </div>
            </div>

            <p className="movie-detail-description">{movie.description}</p>

            <p className="cast-title">Diễn Viên</p>
            <div className="cast-list">
              {movie.cast.map((actor) => <span key={actor} className="cast-chip">{actor}</span>)}
            </div>

            {/* Tabs */}
            <div className="movie-tabs-section">
              <div className="tabs">
                {[
                  { key: "showtimes", label: "🗓 Lịch Chiếu" },
                  { key: "trailer",   label: "▶ Trailer" },
                  { key: "reviews",   label: "⭐ Đánh Giá" },
                ].map((t) => (
                  <button key={t.key} className={`tab-btn${activeTab === t.key ? " active" : ""}`} onClick={() => setActiveTab(t.key)}>
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Showtimes Tab */}
              {activeTab === "showtimes" && (
                <div className="animate-fade-in">
                  <div className="showtime-filters">
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Thành Phố</label>
                      <select className="form-select" value={selectedCity} onChange={(e) => setSelectedCity(e.target.value)}>
                        {availableCities.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Ngày Chiếu</label>
                      <select className="form-select" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)}>
                        {nextDates.map((d) => {
                          const { day, date, month } = formatDate(d);
                          return <option key={d} value={d}>{day} {date}/{month}</option>;
                        })}
                      </select>
                    </div>
                  </div>

                  {cinemas.length > 0 ? (
                    cinemas.map((cinema) => {
                      // Filter showtimes for this specific cinema
                      const cinemaShowtimes = showtimes.filter((sh) => sh.cinemaId === cinema.id);
                      if (cinemaShowtimes.length === 0) return null;

                      return (
                        <div key={cinema.id} className="cinema-group">
                          <h3 className="cinema-name">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>
                            </svg>
                            {cinema.name}
                          </h3>
                          <div className="showtime-grid">
                            {cinemaShowtimes.map((sh) => (
                              <button
                                key={sh.id}
                                className={`showtime-btn${selectedShowtime === `${cinema.id}-${sh.id}` ? " selected" : ""}`}
                                onClick={() => {
                                  setSelectedShowtime(`${cinema.id}-${sh.id}`);
                                  navigate(`/seats/${movie.id}?cinema=${cinema.id}&time=${sh.time}&date=${selectedDate}&showtimeId=${sh.id}`);
                                }}
                              >
                                {sh.time}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div style={{ color: "var(--text-muted)", textAlign: "center", padding: "40px 0" }}>
                      Không có rạp chiếu trong thành phố này
                    </div>
                  )}
                </div>
              )}

              {/* Trailer Tab */}
              {activeTab === "trailer" && (
                <div className="animate-fade-in">
                  {movie.trailerUrl ? (
                    <div className="trailer-wrapper">
                      <iframe
                        src={getEmbedUrl(movie.trailerUrl)}
                        title={`${movie.title} Trailer`}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  ) : (
                    <div style={{ color: "var(--text-muted)", textAlign: "center", padding: "60px 0" }}>Chưa có trailer</div>
                  )}
                </div>
              )}

              {/* Reviews Tab */}
              {activeTab === "reviews" && (
                <div className="animate-fade-in">
                  {/* ── Comment Form ── */}
                  <div style={{ background: "var(--bg-card)", border: "1px solid var(--border-color)", borderRadius: "var(--radius-md)", padding: "20px", marginBottom: 24 }}>
                    <h3 style={{ fontSize: 16, fontWeight: 700, color: "var(--text-primary)", marginBottom: 16 }}>✍️ Viết Đánh Giá</h3>

                    {!isLoggedIn ? (
                      /* ── Login prompt ── */
                      <div style={{ textAlign: "center", padding: "16px 0" }}>
                        <p style={{ color: "var(--text-muted)", fontSize: 14, marginBottom: 12 }}>
                          Bạn cần đăng nhập để viết đánh giá
                        </p>
                        <button className="btn btn-primary" onClick={() => navigate("/login")}>
                          Đăng Nhập
                        </button>
                      </div>
                    ) : (
                      /* ── Review form (logged in) ── */
                      <>
                        {/* Logged-in user info */}
                        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
                          <div style={{ width: 36, height: 36, background: "var(--color-red)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 14, color: "#fff" }}>
                            {user.name[0]}
                          </div>
                          <p style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)" }}>{user.name}</p>
                        </div>

                        {/* Star Rating */}
                        <div style={{ marginBottom: 14 }}>
                          <label style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 6, display: "block" }}>Đánh giá: {newRating}/10</label>
                          <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                            {Array.from({ length: 10 }, (_, i) => i + 1).map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() => setNewRating(star)}
                                style={{
                                  background: "none", border: "none", cursor: "pointer", padding: 2,
                                  fontSize: 22, lineHeight: 1,
                                  color: star <= newRating ? "var(--color-gold, #f5c518)" : "var(--text-muted)",
                                  transition: "transform 0.15s, color 0.15s",
                                  transform: star <= newRating ? "scale(1.15)" : "scale(1)",
                                }}
                                onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.3)")}
                                onMouseLeave={(e) => (e.currentTarget.style.transform = star <= newRating ? "scale(1.15)" : "scale(1)")}
                              >
                                ★
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Comment */}
                        <div style={{ marginBottom: 14 }}>
                          <label style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 6, display: "block" }}>Nhận xét</label>
                          <textarea
                            value={newComment}
                            onChange={(e) => setNewComment(e.target.value)}
                            placeholder="Chia sẻ cảm nhận của bạn về phim..."
                            rows={3}
                            style={{
                              width: "100%", padding: "10px 14px", borderRadius: "var(--radius-sm)",
                              border: "1px solid var(--border-color)", background: "var(--bg-primary)",
                              color: "var(--text-primary)", fontSize: 14, outline: "none",
                              resize: "vertical", fontFamily: "inherit",
                              boxSizing: "border-box",
                            }}
                          />
                        </div>

                        {/* Error message */}
                        {reviewError && (
                          <p style={{ color: "#ef4444", fontSize: 13, marginBottom: 10 }}>{reviewError}</p>
                        )}

                        {/* Submit */}
                        <button
                          className="btn btn-primary"
                          disabled={submittingReview || !newComment.trim()}
                          onClick={handleSubmitReview}
                          style={{ opacity: submittingReview || !newComment.trim() ? 0.6 : 1 }}
                        >
                          {submittingReview ? "Đang gửi..." : "Gửi Đánh Giá"}
                        </button>
                      </>
                    )}
                  </div>

                  {/* ── Review List ── */}
                  {loadingReviews ? (
                    <div style={{ color: "var(--text-muted)", textAlign: "center", padding: "40px 0" }}>
                      Đang tải đánh giá…
                    </div>
                  ) : reviews.length === 0 ? (
                    <div style={{ color: "var(--text-muted)", textAlign: "center", padding: "40px 0" }}>
                      Chưa có đánh giá. Hãy là người đầu tiên!
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                      {reviews.map((review) => (
                        <div key={review.id} style={{ background: "var(--bg-card)", border: "1px solid var(--border-color)", borderRadius: "var(--radius-md)", padding: "18px", animation: "fadeIn 0.3s ease" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                              <div style={{ width: 36, height: 36, background: "var(--color-red)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 14, color: "#fff" }}>
                                {(review.userName || "Người dùng")[0].toUpperCase()}
                              </div>
                              <div>
                                <p style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)" }}>{review.userName || "Người dùng"}</p>
                                <p style={{ fontSize: 11, color: "var(--text-muted)" }}>{new Date(review.createdAt).toLocaleDateString("vi-VN")}</p>
                              </div>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: 4, color: "var(--color-gold, #f5c518)", fontWeight: 700, fontSize: 14 }}>
                              ⭐ {review.rating}/10
                            </div>
                          </div>
                          <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.6 }}>{review.comment}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MovieDetail;
