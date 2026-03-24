import apiClient from "@/lib/apiClient";

// ─── Matches Seats table (per ScreenId) ───────────────────────────────────────
export interface SeatInfo {
  id: number;           // INT PK from Seats table
  seatCode: string;     // e.g. "A1", "B12"
  rowLetter: string;    // e.g. "A"
  seatNumber: number;   // e.g. 1
  seatType: "Standard" | "VIP" | "Couple" | "Wheelchair";
  price: number;        // resolved from SeatPricing or basePrice
  isBooked: boolean;    // true if a Confirmed/Pending booking exists for this showtime
  isActive?: boolean;
}

export interface BookingPayload {
  showtimeId: number;       // FK → Showtimes.Id
  seatIds: number[];        // FK[] → Seats.Id
  seatCodes?: string[];     // Fallback strings e.g. ["A1", "B2"] for offline map
  promotionCode?: string;   // optional promo code
  paymentMethod?: string;   // Cash | CreditCard | Momo | VNPay | ZaloPay
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
}

// ─── POST /api/bookings response ──────────────────────────────────────────────
export interface BookingResult {
  numericId?: number;       // Numeric ID from DB (added for admin/payment)
  bookingId: string;        // BookingCode e.g. "BOOK001"
  totalAmount: number;
  discountAmount: number;
  finalAmount: number;
  status: string;
  paymentStatus: string;
  expiryTime?: string;
  message?: string;
  qrCode?: string;
}

// ─── GET /api/bookings/history response (sp_GetUserBookingHistory) ─────────────
export interface BookingHistory {
  id: number;               // Booking ID from DB
  bookingCode: string;      // BookingCode
  movieName: string;        // joined Movie.Title
  cinemaName: string;       // joined Cinema.Name
  cinemaId?: number;        // joined Cinema.Id
  screenNumber: number;     // joined Screen.ScreenNumber
  startTime: string;        // joined Showtime.StartTime (ISO)
  endTime: string;
  seats: string;            // STRING_AGG result e.g. "A1, A2, A3"
  finalAmount: number;
  status: string;           // Pending | Confirmed | Cancelled | Completed
  paymentStatus: string;    // Unpaid | Paid | Refunded
  createdAt: string;
  userName?: string;        // joined User.FullName
  paymentMethod?: string;   // Payment method used
}

// ─── API calls ────────────────────────────────────────────────────────────────

/**
 * GET /api/seats?showtimeId=
 * Returns seat map with availability for a given showtime.
 */
export const fetchSeats = async (params: {
  showtimeId: number;
}): Promise<SeatInfo[]> => {
  const { data } = await apiClient.get<SeatInfo[]>("/seats", { params });
  return data;
};

/** POST /api/bookings */
export const createBooking = async (payload: BookingPayload): Promise<BookingResult> => {
  const { data } = await apiClient.post<BookingResult>("/bookings", payload);
  return data;
};

/** GET /api/bookings/history — requires JWT auth */
export const fetchBookingHistory = async (): Promise<BookingHistory[]> => {
  const { data } = await apiClient.get<BookingHistory[]>("/bookings/history");
  return data;
};

/** GET /api/bookings/:code — get single booking by code */
export const fetchBookingByCode = async (code: string): Promise<BookingResult> => {
  const { data } = await apiClient.get<BookingResult>(`/bookings/${code}`);
  return data;
};

/** GET /api/bookings — get all bookings for admin */
export const fetchAllBookings = async (): Promise<BookingHistory[]> => {
  const { data } = await apiClient.get<BookingHistory[]>("/bookings");
  return data;
};

/** POST /api/payment/vnpay/{bookingId} */
export const createVNPayUrl = async (bookingId: number): Promise<{ bookingId: number, paymentUrl: string }> => {
  const { data } = await apiClient.post<{ bookingId: number, paymentUrl: string }>(`/payment/vnpay/${bookingId}`);
  return data;
};

// --- ADMIN endpoints ---

export const deleteBooking = async (id: number): Promise<void> => {
  await apiClient.delete(`/admin/booking/${id}`);
};
