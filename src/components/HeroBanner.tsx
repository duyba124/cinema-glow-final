import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Movie } from "@/data/movies";
import "../styles/hero.css";

interface HeroBannerProps {
  movies: Movie[];
}

const StarIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
  </svg>
);

const ClockIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
  </svg>
);

const ChevronLeft = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 18l-6-6 6-6"/>
  </svg>
);

const ChevronRight = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 18l6-6-6-6"/>
  </svg>
);

const PlayIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
    <polygon points="5 3 19 12 5 21 5 3"/>
  </svg>
);

const TicketIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 5v2M15 11v2M15 17v2M5 5h14a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4V7a2 2 0 0 1 2-2z"/>
  </svg>
);

const AUTO_PLAY_INTERVAL = 5000;

const HeroBanner = ({ movies }: HeroBannerProps) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const progressRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const navigate = useNavigate();

  const goTo = useCallback((index: number) => {
    setActiveIndex((index + movies.length) % movies.length);
    setProgress(0);
  }, [movies.length]);

  const resetTimers = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (progressRef.current) clearInterval(progressRef.current);

    setProgress(0);

    progressRef.current = setInterval(() => {
      setProgress((p) => Math.min(p + (100 / (AUTO_PLAY_INTERVAL / 100)), 100));
    }, 100);

    timerRef.current = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % movies.length);
      setProgress(0);
    }, AUTO_PLAY_INTERVAL);
  }, [movies.length]);

  useEffect(() => {
    resetTimers();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (progressRef.current) clearInterval(progressRef.current);
    };
  }, [resetTimers]);

  const handleNav = (dir: number) => {
    goTo(activeIndex + dir);
    resetTimers();
  };

  const handleDot = (i: number) => {
    goTo(i);
    resetTimers();
  };

  const currentMovie = movies[activeIndex];

  return (
    <section className="hero-section">
      <div className="hero-slides">
        {movies.map((movie, i) => (
          <div key={movie.id} className={`hero-slide${i === activeIndex ? " active" : ""}`}>
            <img src={movie.heroImage || movie.poster} alt={movie.title} className="hero-bg" />
            <div className="hero-gradient" />
            <div className="hero-gradient-bottom" />
          </div>
        ))}
      </div>

      {/* Content */}
      <div className="hero-content">
        <div className="hero-info" key={currentMovie.id}>
          <div className="hero-badges">
            {currentMovie.isNowShowing && (
              <span className="badge badge-red">● Đang Chiếu</span>
            )}
            {currentMovie.isVietnamese && (
              <span className="badge badge-gold">🇻🇳 Phim Việt</span>
            )}
            <span className="badge badge-blue">{currentMovie.ageRating}</span>
          </div>

          <h1 className="hero-title">{currentMovie.title}</h1>

          <div className="hero-meta">
            <div className="hero-rating">
              <StarIcon />
              {currentMovie.rating}/10
            </div>
            <div className="hero-meta-item">
              <ClockIcon />
              {currentMovie.duration}
            </div>
            <div className="hero-meta-item">
              {currentMovie.genre.slice(0, 2).join(" · ")}
            </div>
            <div className="hero-meta-item">
              {currentMovie.country}
            </div>
          </div>

          <p className="hero-description">{currentMovie.description}</p>

          <div className="hero-actions">
            <button
              className="btn btn-primary btn-lg"
              onClick={() => navigate(`/movie/${currentMovie.id}`)}
            >
              <TicketIcon />
              Đặt Vé Ngay
            </button>
            <button
              className="btn btn-secondary btn-lg"
              onClick={() => navigate(`/movie/${currentMovie.id}?tab=trailer`)}
            >
              <PlayIcon />
              Xem Trailer
            </button>
          </div>
        </div>
      </div>

      {/* Thumbnails strip */}
      <div className="hero-thumbnails">
        {movies.map((movie, i) => (
          <button
            key={movie.id}
            className={`hero-thumb${i === activeIndex ? " active" : ""}`}
            onClick={() => handleDot(i)}
            aria-label={movie.title}
          >
            <img src={movie.poster} alt={movie.title} />
          </button>
        ))}
      </div>

      {/* Arrows */}
      <button className="hero-arrow hero-arrow-prev" onClick={() => handleNav(-1)} aria-label="Previous">
        <ChevronLeft />
      </button>
      <button className="hero-arrow hero-arrow-next" onClick={() => handleNav(1)} aria-label="Next">
        <ChevronRight />
      </button>

      {/* Dots */}
      <div className="hero-controls">
        {movies.map((_, i) => (
          <button
            key={i}
            className={`hero-dot${i === activeIndex ? " active" : ""}`}
            onClick={() => handleDot(i)}
            aria-label={`Slide ${i + 1}`}
          />
        ))}
      </div>

      {/* Progress bar */}
      <div className="hero-progress" style={{ width: `${progress}%` }} />
    </section>
  );
};

export default HeroBanner;
