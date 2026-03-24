import apiClient from "@/lib/apiClient";
import type { Movie } from "@/data/movies";

// ─── Matches Movies table + Genres (via MovieGenres join) ─────────────────────
export interface ApiMovie {
  id: number;
  title: string;
  duration: number;            // INT minutes in DB  e.g. 166
  rating: number;              // FLOAT
  country: string;
  cast: string;                // NVARCHAR(MAX), comma-separated or joined
  director?: string;
  description: string;
  poster: string;              // full URL
  heroImage?: string;
  trailerUrl?: string;
  releaseDate: string;         // DATE → ISO string
  endDate?: string;
  ageRating: string;
  isNowShowing: boolean;       // computed column in DB
  isComingSoon: boolean;       // computed column in DB
  isVietnamese?: boolean;
  status?: string;             // 'Upcoming' | 'NowShowing' | etc.
  // Genres may come as array of strings or a single joined string
  genres?: string[] | string;
  genre?: string[] | string;
}

/** Normalize raw API response → frontend Movie shape */
export const normalizeMovie = (m: ApiMovie): Movie => {
  // Resolve genres — backend may return 'genres' or 'genre', array or comma-string
  const rawGenres = m.genres ?? m.genre ?? "";
  const genreArr: string[] = Array.isArray(rawGenres)
    ? rawGenres
    : String(rawGenres)
        .split(",")
        .map((g) => g.trim())
        .filter(Boolean);

  // Backend returns duration as INT (minutes); frontend uses string like "166 phút"
  const durationStr =
    typeof m.duration === "number"
      ? `${m.duration} phút`
      : String(m.duration || "");

  // Cast: may be comma-separated string or array
  const castArr: string[] = Array.isArray(m.cast)
    ? (m.cast as unknown as string[])
    : String(m.cast || "")
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean);

  return {
    id:           m.id,
    title:        m.title,
    genre:        genreArr,
    duration:     durationStr,
    rating:       m.rating ?? 0,
    country:      m.country ?? "",
    cast:         castArr,
    description:  m.description ?? "",
    poster:       m.poster ?? "",
    heroImage:    m.heroImage || m.poster || "",
    trailerUrl:   m.trailerUrl,
    isNowShowing: Boolean(m.isNowShowing),
    isComingSoon: Boolean(m.isComingSoon),
    isVietnamese: Boolean(m.isVietnamese),
    releaseDate:  m.releaseDate ?? "",
    ageRating:    m.ageRating ?? "",
  };
};

// ─── API calls ────────────────────────────────────────────────────────────────

/** GET /api/movies */
export const fetchMovies = async (): Promise<Movie[]> => {
  const { data } = await apiClient.get<ApiMovie[]>("/movies");
  return data.map(normalizeMovie);
};

/** GET /api/movies/now-showing */
export const fetchNowShowing = async (): Promise<Movie[]> => {
  const { data } = await apiClient.get<ApiMovie[]>("/movies/now-showing");
  return data.map(normalizeMovie);
};

/** GET /api/movies/coming-soon */
export const fetchComingSoon = async (): Promise<Movie[]> => {
  const { data } = await apiClient.get<ApiMovie[]>("/movies/coming-soon");
  return data.map(normalizeMovie);
};

/** GET /api/movies/:id */
export const fetchMovieById = async (id: number): Promise<Movie> => {
  const { data } = await apiClient.get<ApiMovie>(`/movies/${id}`);
  return normalizeMovie(data);
};

/** GET /api/movies/search?q=... */
export const searchMovies = async (query: string): Promise<Movie[]> => {
  const { data } = await apiClient.get<ApiMovie[]>(`/movies/search?q=${encodeURIComponent(query)}`);
  return data.map(normalizeMovie);
};

// --- ADMIN endpoints ---

export const createMovie = async (movieData: Partial<Movie>): Promise<Movie> => {
  const { data } = await apiClient.post<ApiMovie>("/admin/movie", movieData);
  return normalizeMovie(data);
};

export const deleteMovie = async (id: number): Promise<void> => {
  await apiClient.delete(`/admin/movie/${id}`);
};
