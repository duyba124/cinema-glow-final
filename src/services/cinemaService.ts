import apiClient from "@/lib/apiClient";

// ─── Matches Cinemas table ─────────────────────────────────────────────────────
export interface ApiCinema {
  id: number;
  name: string;
  city: string;
  address?: string;
  phone?: string;
  brand?: string;    // CGV, Lotte, Galaxy, BHD, …
  rating?: number;
  isActive?: boolean;
  screens?: number;       // optional count joined from Screens table
  totalSeats?: number;    // optional sum joined from Screens
}

// ─── Matches Screens table ─────────────────────────────────────────────────────
export interface ApiScreen {
  id: number;
  cinemaId: number;
  screenNumber: number;
  screenType: string;   // 2D | 3D | IMAX | 4DX
  totalSeats: number;
  isActive?: boolean;
}

// ─── Matches Showtimes table (joined with Screen + Cinema info) ───────────────
export interface ApiShowtimeSlot {
  id: number;
  movieId: number;
  screenId: number;
  startTime: string;   // ISO datetime  "2025-03-20T14:30:00"
  endTime: string;
  basePrice: number;   // DECIMAL — Standard seat price
  status?: string;     // Active | Cancelled | Full
  // Joined fields the backend may include
  cinemaId?: number;
  cinemaName?: string;
  screenType?: string;
  screenNumber?: number;
  // Derived helpers used by frontend
  time?: string;       // HH:mm extracted from startTime
  date?: string;       // yyyy-MM-dd extracted from startTime
  availableSeats?: number;
}

/** Extract "HH:mm" from an ISO datetime string */
export const extractTime = (iso: string): string => {
  if (!iso) return "";
  // Handles both "2025-03-20T14:30:00" and "14:30"
  const match = iso.match(/T?(\d{2}:\d{2})/);
  return match ? match[1] : iso;
};

/** Extract "yyyy-MM-dd" from an ISO datetime string */
export const extractDate = (iso: string): string => {
  if (!iso) return "";
  return iso.split("T")[0];
};

// ─── API calls ────────────────────────────────────────────────────────────────

/** GET /api/cinemas */
export const fetchCinemas = async (): Promise<ApiCinema[]> => {
  const { data } = await apiClient.get<ApiCinema[]>("/cinemas");
  return data;
};

/** GET /api/cinemas/:id */
export const fetchCinemaById = async (id: number): Promise<ApiCinema> => {
  const { data } = await apiClient.get<ApiCinema>(`/cinemas/${id}`);
  return data;
};

/** GET /api/cities  — returns unique city list */
export const fetchCities = async (): Promise<string[]> => {
  const { data } = await apiClient.get<string[]>("/cities");
  return data;
};

/**
 * GET /api/showtimes?movieId=&cinemaId=&date=
 * Returns showtime slots. Normalises startTime → time & date helpers.
 */
export const fetchShowtimes = async (params: {
  movieId?: number;
  cinemaId?: number;
  date?: string;
}): Promise<ApiShowtimeSlot[]> => {
  const { data } = await apiClient.get<ApiShowtimeSlot[]>("/showtimes", { params });
  return data.map((s) => ({
    ...s,
    time: s.time ?? extractTime(s.startTime),
    date: s.date ?? extractDate(s.startTime),
  }));
};

/** GET /api/screens?cinemaId= */
export const fetchScreens = async (cinemaId: number): Promise<ApiScreen[]> => {
  const { data } = await apiClient.get<ApiScreen[]>("/screens", { params: { cinemaId } });
  return data;
};

// ─── Cinema Management (Admin/Owner only) ──────────────────────────────────────

/** POST /api/cinemas - Create new cinema */
export const createCinema = async (payload: Partial<ApiCinema>): Promise<ApiCinema> => {
  const { data } = await apiClient.post<ApiCinema>("/cinemas", payload);
  return data;
};

/** PUT /api/cinemas/{id} - Update cinema */
export const updateCinema = async (id: number, payload: Partial<ApiCinema>): Promise<ApiCinema> => {
  const { data } = await apiClient.put<ApiCinema>(`/cinemas/${id}`, payload);
  return data;
};

/** DELETE /api/cinemas/{id} - Delete cinema */
export const deleteCinema = async (id: number): Promise<void> => {
  // Normalize ID to remove any React key suffixes (e.g., "3:1" -> 3)
  const cinemaId = Number(String(id).split(':')[0]);
  console.log("Deleting cinema with ID:", cinemaId, "Type:", typeof cinemaId);
  
  // Try the standard REST DELETE endpoint first
  try {
    console.log("Attempt 1: DELETE /cinemas/" + cinemaId);
    await apiClient.delete(`/cinemas/${cinemaId}`);
    console.log("✓ Cinema deletion successful");
    return;
  } catch (error: any) {
    const status = error.response?.status;
    console.log("✗ DELETE /cinemas failed with status:", status);
  }

  // Fallback: Try admin endpoint
  try {
    console.log("Attempt 2: DELETE /admin/cinema/" + cinemaId);
    await apiClient.delete(`/admin/cinema/${cinemaId}`);
    console.log("✓ Cinema deletion successful via admin endpoint");
    return;
  } catch (error: any) {
    const status = error.response?.status;
    console.log("✗ DELETE /admin/cinema failed with status:", status);
  }

  // If both fail, throw error
  throw new Error("Cinema deletion failed on all endpoints");
};
