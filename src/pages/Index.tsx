import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import HeroBanner from "@/components/HeroBanner";
import { MovieSection } from "@/components/MovieCard";
import { fetchMovies } from "@/services/movieService";
import type { Movie } from "@/data/movies";
import "@/styles/globals.css";

const Index = () => {
  const navigate = useNavigate();
  const [allMovies, setAllMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState<string | null>(null);

  useEffect(() => {
    fetchMovies()
      .then(setAllMovies)
      .catch((e) => {
        console.error("[Index] fetchMovies failed:", e);
        setError("Không thể tải dữ liệu phim. Vui lòng thử lại sau.");
      })
      .finally(() => setLoading(false));
  }, []);

  const heroMovies       = allMovies.filter((m) => m.isNowShowing);
  const nowShowing       = allMovies.filter((m) => m.isNowShowing);
  const comingSoon       = allMovies.filter((m) => m.isComingSoon);
  const actionMovies     = allMovies.filter((m) => m.genre.includes("Action"));
  const vietnameseMovies = allMovies.filter((m) => m.isVietnamese);

  if (loading) return (
    <div style={{ background: "var(--bg-primary)", minHeight: "100vh" }}>
      <Navbar />
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "60vh", color: "var(--text-muted)", fontSize: 16 }}>
        <span>Đang tải phim…</span>
      </div>
    </div>
  );

  if (error) return (
    <div style={{ background: "var(--bg-primary)", minHeight: "100vh" }}>
      <Navbar />
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "60vh", gap: 16 }}>
        <p style={{ color: "var(--color-red)", fontSize: 15 }}>{error}</p>
        <button className="btn btn-primary" onClick={() => navigate(0)}>Tải lại</button>
      </div>
    </div>
  );

  return (
    <div style={{ background: "var(--bg-primary)", minHeight: "100vh" }}>
      <Navbar />
      <HeroBanner movies={heroMovies} />

      <div style={{ background: "var(--bg-primary)" }}>
        <MovieSection title="🎬 Đang Chiếu"      movies={nowShowing}       seeAllPath="/movies" />
        <MovieSection title="🔜 Sắp Chiếu"       movies={comingSoon}       seeAllPath="/movies" />
        <MovieSection title="💥 Phim Hành Động"  movies={actionMovies}     seeAllPath="/movies" />
        <MovieSection title="🇻🇳 Phim Việt Nam"  movies={vietnameseMovies} seeAllPath="/movies" />
      </div>

      <footer style={{ background: "var(--bg-secondary)", borderTop: "1px solid var(--border-color)", padding: "40px 24px", textAlign: "center" }}>
        <div style={{ maxWidth: 1400, margin: "0 auto" }}>
          <p style={{ fontSize: 22, fontWeight: 800, color: "var(--text-primary)", marginBottom: 8 }}>
            Cine<span style={{ color: "var(--color-red)" }}>X</span>
          </p>
          <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
            © 2024 CineX. Nền tảng đặt vé xem phim trực tuyến hàng đầu Việt Nam.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
