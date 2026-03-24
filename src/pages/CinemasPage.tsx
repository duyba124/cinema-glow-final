import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { fetchCinemas, fetchCities } from "@/services/cinemaService";
import type { ApiCinema } from "@/services/cinemaService";
import "../styles/globals.css";
import "../styles/cinemas.css";

const CINEMA_FACILITIES = ["Ghế VIP", "IMAX", "4DX", "Bắp rang", "Bãi đỗ xe", "Wifi miễn phí"];

const BRAND_COLORS: Record<string, string> = {
  CGV: "#E50914",
  Lotte: "#E8001C",
  Galaxy: "#0047AB",
  "BHD Star": "#9B1C1C",
};

const CinemasPage = () => {
  const navigate = useNavigate();
  const [cinemas, setCinemas]             = useState<ApiCinema[]>([]);
  const [cities, setCities]               = useState<string[]>([]);
  const [loading, setLoading]             = useState(true);
  const [error, setError]                 = useState<string | null>(null);
  const [selectedCity, setSelectedCity]   = useState("Tất Cả");
  const [search, setSearch]               = useState("");

  useEffect(() => {
    Promise.all([fetchCinemas(), fetchCities()])
      .then(([cinemasData, citiesData]) => {
        setCinemas(cinemasData);
        setCities(citiesData);
      })
      .catch((e) => { console.error(e); setError("Không thể tải dữ liệu rạp chiếu."); })
      .finally(() => setLoading(false));
  }, []);

  const allCities = ["Tất Cả", ...cities];

  const filtered = cinemas.filter((c) => {
    const matchCity   = selectedCity === "Tất Cả" || c.city === selectedCity;
    const matchSearch = c.name.toLowerCase().includes(search.toLowerCase());
    return matchCity && matchSearch;
  });

  return (
    <div className="cinemas-page">
      <Navbar />

      <div className="cinemas-hero">
        <div className="cinemas-hero-bg" />
        <div className="cinemas-hero-content">
          <p className="cinemas-hero-sub">Hệ thống</p>
          <h1 className="cinemas-hero-title">Rạp Chiếu Phim</h1>
          <p className="cinemas-hero-desc">{cinemas.length} rạp chiếu phim trên toàn quốc — tìm rạp gần bạn nhất.</p>
        </div>
      </div>

      <div className="container">
        <div className="cinemas-filters">
          <div className="cinemas-search">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
            </svg>
            <input className="cinemas-search-input" placeholder="Tìm rạp chiếu..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="city-chips">
            {allCities.map((city) => (
              <button key={city} className={`city-chip${selectedCity === city ? " city-chip--active" : ""}`} onClick={() => setSelectedCity(city)}>{city}</button>
            ))}
          </div>
        </div>

        {loading && <p style={{ color: "var(--text-muted)", textAlign: "center", padding: "60px 0" }}>Đang tải rạp chiếu…</p>}
        {error   && <p style={{ color: "var(--color-red)", textAlign: "center", padding: "60px 0" }}>{error}</p>}

        {!loading && !error && (
          <>
            <p className="cinemas-count">{filtered.length} rạp chiếu</p>
            <div className="cinemas-grid">
              {filtered.map((cinema, i) => {
                const brand      = cinema.brand ?? "CGV";
                const brandColor = BRAND_COLORS[brand] ?? "#E50914";
                return (
                  <div key={cinema.id} className="cinema-card" style={{ animationDelay: `${i * 0.06}s` }}>
                    <div className="cinema-card__top" style={{ borderTopColor: brandColor }}>
                      <div className="cinema-card__brand" style={{ background: brandColor }}>{brand}</div>
                      <div className="cinema-card__header">
                        <h3 className="cinema-card__name">{cinema.name}</h3>
                        <span className="cinema-card__city">📍 {cinema.city}</span>
                      </div>
                    </div>

                    {cinema.address && (
                      <p className="cinema-card__address">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" />
                        </svg>
                        {cinema.address}
                      </p>
                    )}

                    <div className="cinema-card__stats">
                      <div className="cinema-stat">
                        <span className="cinema-stat__value">{cinema.screens ?? "—"}</span>
                        <span className="cinema-stat__label">Phòng chiếu</span>
                      </div>
                      <div className="cinema-stat">
                        <span className="cinema-stat__value">{cinema.totalSeats?.toLocaleString() ?? "—"}</span>
                        <span className="cinema-stat__label">Ghế ngồi</span>
                      </div>
                      <div className="cinema-stat">
                        <span className="cinema-stat__value" style={{ color: "var(--color-gold)" }}>⭐ {cinema.rating ?? "4.5"}</span>
                        <span className="cinema-stat__label">Đánh giá</span>
                      </div>
                    </div>

                    <div className="cinema-card__facilities">
                      {CINEMA_FACILITIES.slice(0, 4).map((f) => <span key={f} className="facility-tag">{f}</span>)}
                    </div>

                    <div className="cinema-card__actions">
                      <button className="btn btn-primary btn-sm cinema-card__book-btn" onClick={() => navigate(`/showtimes?cinema=${cinema.id}`)}>
                        Xem Lịch Chiếu
                      </button>
                      {cinema.phone && <span className="cinema-card__phone">📞 {cinema.phone}</span>}
                    </div>
                  </div>
                );
              })}
            </div>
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

export default CinemasPage;
