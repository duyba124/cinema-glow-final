import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import * as signalR from "@microsoft/signalr";
import { BASE_URL } from "@/lib/apiClient";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import { fetchSeats } from "@/services/bookingService";
import { fetchMovieById } from "@/services/movieService";
import { fetchCinemaById } from "@/services/cinemaService";
import type { Movie } from "@/data/movies";
import type { ApiCinema } from "@/services/cinemaService";
import type { SeatInfo } from "@/services/bookingService";
import "../styles/seatselection.css";
import "../styles/globals.css";

type SeatStatus = "available" | "selected" | "booked" | "vip" | "locked";

interface Seat {
  id: string;        // seatCode e.g. "A1"
  seatId: number;    // numeric DB id for booking payload
  row: string;
  col: number;
  status: SeatStatus;
  price: number;
}

const ROWS = ["A", "B", "C", "D", "E", "F", "G", "H"];
const STANDARD_PRICE = 85000;
const VIP_PRICE = 120000;
const VIP_ROWS = ["F", "G"];

/** Map SeatInfo (from API) → internal Seat shape */
const mapApiSeat = (s: SeatInfo): Seat => ({
  id:     s.seatCode,
  seatId: s.id,
  row:    s.rowLetter,
  col:    s.seatNumber,
  status: s.isBooked
    ? "booked"
    : s.seatType === "VIP" || s.seatType === "Couple"
      ? "vip"
      : "available",
  price: s.price,
});

const CheckIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);

const SeatSelection = () => {
  const { id }           = useParams();
  const navigate         = useNavigate();
  const [searchParams]   = useSearchParams();

  const movieId    = Number(id);
  const cinemaId   = Number(searchParams.get("cinema")) || 0;
  const showtimeId = Number(searchParams.get("showtimeId")) || 0;
  const time       = searchParams.get("time") || "20:00";
  const date       = searchParams.get("date") || new Date().toISOString().split("T")[0];
  const { user }   = useAuth();

  const [movie,          setMovie]          = useState<Movie | null>(null);
  const [cinema,         setCinema]         = useState<ApiCinema | null>(null);
  const [seats,          setSeats]          = useState<Seat[]>([]);
  const [selectedSeats,  setSelectedSeats]  = useState<string[]>([]);  // seatCodes
  const [lockedSeats,    setLockedSeats]    = useState<string[]>([]);  // remote locked seats via SignalR
  const [loadingSeats,   setLoadingSeats]   = useState(true);
  const [loadingInfo,    setLoadingInfo]    = useState(true);

  const connectionRef = useRef<signalR.HubConnection | null>(null);

  useEffect(() => { window.scrollTo(0, 0); }, []);

  // Fetch movie + cinema info
  useEffect(() => {
    if (!movieId) return;
    Promise.all([
      fetchMovieById(movieId).catch(() => null),
      cinemaId ? fetchCinemaById(cinemaId).catch(() => null) : Promise.resolve(null),
    ]).then(([m, c]) => {
      setMovie(m);
      setCinema(c);
      setLoadingInfo(false);
    });
  }, [movieId, cinemaId]);

  // Fetch real seat data from API, fall back to generated seats
  useEffect(() => {
    if (!movieId) return;
    setLoadingSeats(true);
    // Use showtimeId if available, otherwise fallback
    const apiCall = showtimeId
      ? fetchSeats({ showtimeId })
      : Promise.reject(new Error("no showtimeId"));

    apiCall
      .then((apiSeats) => {
        if (apiSeats.length === 0) throw new Error("empty");
        setSeats(apiSeats.map(mapApiSeat));
      })
      .catch(() => {
        setSeats([]); // The backend now provides fallback seats, if this fails, show empty
      })
      .finally(() => setLoadingSeats(false));
  }, [movieId, showtimeId]);

  // ─── Setup SignalR Hub ──────────────────────────────────────────────────
  useEffect(() => {
    if (!showtimeId) return;

    const hubUrl = "/seathub";
    const connection = new signalR.HubConnectionBuilder()
      .withUrl(hubUrl)
      .withAutomaticReconnect()
      .build();

    connectionRef.current = connection;

    connection.on("SeatLocked", (remoteShowtimeId: number, seatNumber: string) => {
      if (remoteShowtimeId === showtimeId) {
        setLockedSeats(prev => [...new Set([...prev, seatNumber])]);
      }
    });

    connection.on("SeatUnlocked", (remoteShowtimeId: number, seatNumber: string) => {
      if (remoteShowtimeId === showtimeId) {
        setLockedSeats(prev => prev.filter(s => s !== seatNumber));
      }
    });

    connection.on("SeatBooked", (remoteShowtimeId: number, seatNumber: string) => {
      if (remoteShowtimeId === showtimeId) {
        setSeats(prev => prev.map(s => s.id === seatNumber ? { ...s, status: "booked" } : s));
      }
    });

    connection.start()
      .then(() => console.log("SeatHub connected!"))
      .catch((err) => console.error("SeatHub connection failed:", err));

    return () => {
      connection.stop();
      connectionRef.current = null;
    };
  }, [showtimeId]);

  const handleSeatClick = (seatCode: string) => {
    const seat = seats.find((s) => s.id === seatCode);
    if (!seat || seat.status === "booked" || lockedSeats.includes(seatCode)) return;

    const isSelecting = !selectedSeats.includes(seatCode);

    if (isSelecting) {
      if (selectedSeats.length >= 8) return;
      setSelectedSeats([...selectedSeats, seatCode]);
      connectionRef.current?.invoke("LockSeat", showtimeId, seatCode).catch(console.error);
    } else {
      setSelectedSeats(prev => prev.filter((s) => s !== seatCode));
      connectionRef.current?.invoke("UnlockSeat", showtimeId, seatCode).catch(console.error);
    }
  };

  const getSeatStatus = (seatCode: string): SeatStatus => {
    if (selectedSeats.includes(seatCode)) return "selected";
    if (lockedSeats.includes(seatCode)) return "locked";
    return seats.find((s) => s.id === seatCode)?.status ?? "available";
  };

  const totalPrice = selectedSeats.reduce((total, seatCode) => {
    const seat = seats.find((s) => s.id === seatCode);
    return total + (seat?.price || STANDARD_PRICE);
  }, 0);

  const formatPrice = (price: number) =>
    new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(price);

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString("vi-VN", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

  const displayRows = seats.length > 0
    ? [...new Set(seats.map((s) => s.row))].sort()
    : ROWS;

  const getColsForRow = (row: string) =>
    seats.filter((s) => s.row === row).sort((a, b) => a.col - b.col);

  const steps = [
    { label: "Chọn Phim",  done: true  },
    { label: "Chọn Suất",  done: true  },
    { label: "Chọn Ghế",   active: true },
    { label: "Thanh Toán", done: false },
  ];

  // Build the seats param: "seatId:seatCode" pairs for payment page
  const seatsParam = selectedSeats
    .map((code) => {
      const seat = seats.find((s) => s.id === code);
      return seat ? `${seat.seatId}:${code}` : code;
    })
    .join(",");

  if (loadingInfo) {
    return (
      <div className="seat-page">
        <Navbar />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "60vh", color: "var(--text-muted)" }}>
          Đang tải thông tin…
        </div>
      </div>
    );
  }

  if (user?.role === "Admin") {
    return (
      <div style={{ padding: "100px 24px", textAlign: "center" }}>
        <Navbar />
        <h2>Admin không thể đặt vé</h2>
        <button className="btn btn-primary" style={{ marginTop: 20 }} onClick={() => navigate("/")}>Về trang chủ</button>
      </div>
    );
  }

  if (!movie) {
    return (
      <div style={{ padding: "100px 24px", textAlign: "center" }}>
        <Navbar />
        <h2>Không tìm thấy phim</h2>
        <button className="btn btn-primary" onClick={() => navigate("/")}>Về trang chủ</button>
      </div>
    );
  }

  return (
    <div className="seat-page">
      <Navbar />

      {/* Step Progress */}
      <div className="step-progress">
        <div className="step-progress-inner">
          {steps.map((step, i) => (
            <div key={step.label} className="step-item">
              <div className="step-bubble">
                <div className={`step-circle${step.done ? " done" : ""}${(step as any).active ? " active" : ""}`}>
                  {step.done ? <CheckIcon /> : i + 1}
                </div>
                <span className={`step-label${step.done ? " done" : ""}${(step as any).active ? " active" : ""}`}>
                  {step.label}
                </span>
              </div>
              {i < steps.length - 1 && (
                <div className={`step-line${step.done ? " done" : ""}`} />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="seat-layout">
        {/* Main Seat Area */}
        <div>
          {/* Screen */}
          <div className="screen-area">
            <p className="screen-label">Màn Hình</p>
            <div className="screen-bar" />
          </div>

          {loadingSeats ? (
            <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-muted)" }}>
              Đang tải sơ đồ ghế…
            </div>
          ) : (
            <>
              {/* Seat Grid */}
              <div className="seat-grid-wrapper">
                <div className="seat-grid">
                  {displayRows.map((row) => {
                    const rowSeats = getColsForRow(row);
                    const midPoint = Math.ceil(rowSeats.length / 2);
                    return (
                      <div key={row} className="seat-row">
                        <span className="row-label">{row}</span>
                        {rowSeats.map((seat, idx) => {
                          const status = getSeatStatus(seat.id);
                          return (
                            <div key={seat.id} style={{ display: "contents" }}>
                              {idx === midPoint && <div key={`gap-${seat.id}`} className="seat-gap" />}
                              <button
                                className={`seat ${status}`}
                                onClick={() => handleSeatClick(seat.id)}
                                title={`Ghế ${seat.id}${seat.status === "vip" ? " (VIP)" : ""}${status === "locked" ? " (Đang có người chọn)" : ""} — ${formatPrice(seat.price)}`}
                                disabled={status === "booked" || status === "locked"}
                              />
                            </div>
                          );
                        })}
                        <span className="row-label">{row}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Legend */}
              <div className="seat-legend">
                <div className="legend-item">
                  <div className="legend-seat legend-available" />
                  Ghế thường ({formatPrice(STANDARD_PRICE)})
                </div>
                <div className="legend-item">
                  <div className="legend-seat legend-vip" />
                  Ghế VIP ({formatPrice(VIP_PRICE)})
                </div>
                <div className="legend-item">
                  <div className="legend-seat legend-selected" />
                  Đang chọn
                </div>
                <div className="legend-item">
                  <div className="legend-seat legend-booked" />
                  Đã đặt
                </div>
                <div className="legend-item">
                  <div className="legend-seat legend-locked" />
                  Đang giữ
                </div>
              </div>
            </>
          )}
        </div>

        {/* Order Summary */}
        <div className="order-summary">
          <div className="order-summary-header">
            <h3>🎟 Thông Tin Đặt Vé</h3>
          </div>
          <div className="order-summary-body">
            {/* Movie Info */}
            <div className="order-movie-info">
              <img src={movie.poster} alt={movie.title} className="order-movie-poster" />
              <div className="order-movie-details">
                <h4>{movie.title}</h4>
                <div className="order-meta-item">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
                  </svg>
                  {formatDate(date)}
                </div>
                <div className="order-meta-item">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                  </svg>
                  {time}
                </div>
                <div className="order-meta-item">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                  </svg>
                  {cinema?.name || "Rạp chưa chọn"}
                </div>
              </div>
            </div>

            {/* Selected Seats */}
            <p className="order-section-title">Ghế Đã Chọn ({selectedSeats.length}/8)</p>
            <div className="selected-seats-list">
              {selectedSeats.length === 0 ? (
                <p style={{ fontSize: 13, color: "var(--text-muted)" }}>Chưa chọn ghế nào</p>
              ) : (
                selectedSeats.map((seatCode) => {
                  const seat = seats.find((s) => s.id === seatCode);
                  const isVip = seat?.status === "vip" || VIP_ROWS.includes(seatCode[0]);
                  return (
                    <span key={seatCode} className={`selected-seat-chip${isVip ? " vip-chip" : ""}`}>
                      {seatCode}{isVip ? " VIP" : ""}
                    </span>
                  );
                })
              )}
            </div>

            {/* Price Breakdown */}
            <div className="order-total">
              {selectedSeats.length > 0 && (
                <>
                  {[
                    { label: "Ghế thường", filter: (code: string) => !VIP_ROWS.includes(code[0]) && !(seats.find(s=>s.id===code)?.status === "vip"), price: STANDARD_PRICE },
                    { label: "Ghế VIP",    filter: (code: string) => VIP_ROWS.includes(code[0]) || seats.find(s=>s.id===code)?.status === "vip",      price: VIP_PRICE },
                  ].map((group) => {
                    const groupSeats = selectedSeats.filter(group.filter);
                    if (groupSeats.length === 0) return null;
                    const groupTotal = groupSeats.reduce((sum, code) => {
                      const s = seats.find((seat) => seat.id === code);
                      return sum + (s?.price || group.price);
                    }, 0);
                    return (
                      <div key={group.label} className="order-line">
                        <span>{group.label} x{groupSeats.length}</span>
                        <span className="price">{formatPrice(groupTotal)}</span>
                      </div>
                    );
                  })}
                  <div className="order-line">
                    <span>Phí dịch vụ</span>
                    <span className="price">{formatPrice(10000 * selectedSeats.length)}</span>
                  </div>
                </>
              )}
              <div className="order-line total">
                <span>Tổng Cộng</span>
                <span className="price">{formatPrice(totalPrice + 10000 * selectedSeats.length)}</span>
              </div>
            </div>

            <button
              className="proceed-btn"
              disabled={selectedSeats.length === 0}
              onClick={() =>
                navigate(
                  `/payment/${movie.id}?seats=${seatsParam}&cinema=${cinemaId}&showtimeId=${showtimeId}&time=${time}&date=${date}`
                )
              }
            >
              {selectedSeats.length === 0 ? "Vui lòng chọn ghế" : "Tiến Hành Thanh Toán →"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SeatSelection;
