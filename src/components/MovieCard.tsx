import { useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Movie } from "@/data/movies";
import "../styles/moviecard.css";

interface MovieCardProps {
  movie: Movie;
}

const StarIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
  </svg>
);

export const MovieCard = ({ movie }: MovieCardProps) => {
  const navigate = useNavigate();

  return (
    <div className="movie-card" onClick={() => navigate(`/movie/${movie.id}`)}>
      <div className="movie-poster-wrapper">
        <img src={movie.poster} alt={movie.title} className="movie-poster" loading="lazy" />
        <div className="movie-card-overlay">
          <button
            className="book-ticket-btn"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/movie/${movie.id}`);
            }}
          >
            🎟 Đặt Vé
          </button>
        </div>
        <span className="age-badge">{movie.ageRating}</span>
        {movie.isComingSoon && <span className="coming-soon-badge">Sắp chiếu</span>}
      </div>
      <div className="movie-card-info">
        <h3 className="movie-card-title">{movie.title}</h3>
        <p className="movie-card-genre">{movie.genre.slice(0, 2).join(" · ")}</p>
        <div className="movie-card-rating">
          <StarIcon />
          {movie.rating}
        </div>
      </div>
    </div>
  );
};

interface MovieSectionProps {
  title: string;
  movies: Movie[];
  seeAllPath?: string;
}

export const MovieSection = ({ title, movies, seeAllPath }: MovieSectionProps) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const scroll = (dir: "left" | "right") => {
    if (scrollRef.current) {
      const amount = 440;
      scrollRef.current.scrollBy({ left: dir === "right" ? amount : -amount, behavior: "smooth" });
    }
  };

  if (movies.length === 0) return null;

  return (
    <section className="movie-section">
      <div className="container">
        <div className="section-header">
          <h2 className="section-title">{title}</h2>
          {seeAllPath && (
            <a
              className="section-link"
              href={seeAllPath}
              onClick={(e) => { e.preventDefault(); navigate(seeAllPath); }}
            >
              Xem tất cả →
            </a>
          )}
        </div>

        <div className="movie-scroll-wrapper">
          <button className="scroll-arrow scroll-arrow-prev" onClick={() => scroll("left")} aria-label="Scroll left">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6"/>
            </svg>
          </button>

          <div className="movie-scroll" ref={scrollRef}>
            {movies.map((movie) => (
              <MovieCard key={movie.id} movie={movie} />
            ))}
          </div>

          <button className="scroll-arrow scroll-arrow-next" onClick={() => scroll("right")} aria-label="Scroll right">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 18l6-6-6-6"/>
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
};
