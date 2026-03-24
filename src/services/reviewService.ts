import apiClient from "@/lib/apiClient";

// ─── Matches Reviews table ────────────────────────────────────────────────────
export interface ApiReview {
  id: number;
  movieId: number;
  userId?: number;
  userName: string;
  rating: number;        // 1–10
  comment: string;
  createdAt: string;     // ISO date
}

// ─── Fallback sample reviews ──────────────────────────────────────────────────
export const getSampleReviews = (movieId: number): ApiReview[] => [
  { id: 1, movieId, userName: "NguyenA", rating: 9, comment: "Phim quá hay! Hiệu ứng hình ảnh tuyệt vời, câu chuyện hấp dẫn từ đầu đến cuối.", createdAt: "2024-03-15" },
  { id: 2, movieId, userName: "TranB", rating: 8, comment: "Một trải nghiệm điện ảnh đỉnh cao. Diễn xuất của dàn diễn viên rất ấn tượng.", createdAt: "2024-03-12" },
  { id: 3, movieId, userName: "LeC", rating: 10, comment: "Masterpiece! Đây là phim hay nhất mình xem từ đầu năm đến giờ.", createdAt: "2024-03-10" },
];

// ─── API calls ────────────────────────────────────────────────────────────────

/** GET /api/Reviews/movie/{movieId} — returns reviews or falls back to sample */
export const fetchReviewsByMovie = async (movieId: number): Promise<ApiReview[]> => {
  try {
    const { data } = await apiClient.get<ApiReview[]>(`/Reviews/movie/${movieId}`);
    // Verify we got an array back
    if (Array.isArray(data) && data.length > 0) {
      return data;
    }
    return getSampleReviews(movieId);
  } catch {
    // API doesn't exist or failed — use fallback
    return getSampleReviews(movieId);
  }
};

/**
 * POST /api/reviews — requires JWT auth (attached by apiClient interceptor)
 * Saves the review to the database via the backend.
 */
export const createReview = async (payload: {
  movieId: number;
  userId: number;
  rating: number;
  comment: string;
}): Promise<ApiReview> => {
  const { data } = await apiClient.post<ApiReview>("/Reviews", {
    movieId: payload.movieId,
    userId: payload.userId,
    rating: payload.rating,
    comment: payload.comment,
    createdAt: new Date().toISOString()
  });
  return data;
};
