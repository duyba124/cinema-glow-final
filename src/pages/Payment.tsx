import { useState, useEffect } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import VietQRModal from "@/components/VietQRModal";
import { fetchMovieById } from "@/services/movieService";
import { fetchCinemaById } from "@/services/cinemaService";
import { createBooking, createVNPayUrl, fetchSeats } from "@/services/bookingService";
import { useAuth } from "@/context/AuthContext";
import type { Movie } from "@/data/movies";
import type { ApiCinema } from "@/services/cinemaService";
import "../styles/payment.css";
import "../styles/globals.css";

// Simple QR code SVG (decorative)
const QRCode = () => (
  <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <rect width="100" height="100" fill="white"/>
    <rect x="10" y="10" width="25" height="25" fill="black"/>
    <rect x="13" y="13" width="19" height="19" fill="white"/>
    <rect x="16" y="16" width="13" height="13" fill="black"/>
    <rect x="65" y="10" width="25" height="25" fill="black"/>
    <rect x="68" y="13" width="19" height="19" fill="white"/>
    <rect x="71" y="16" width="13" height="13" fill="black"/>
    <rect x="10" y="65" width="25" height="25" fill="black"/>
    <rect x="13" y="68" width="19" height="19" fill="white"/>
    <rect x="16" y="71" width="13" height="13" fill="black"/>
    <rect x="40" y="10" width="5" height="5" fill="black"/>
    <rect x="50" y="10" width="5" height="5" fill="black"/>
    <rect x="55" y="15" width="5" height="5" fill="black"/>
    <rect x="40" y="20" width="5" height="5" fill="black"/>
    <rect x="10" y="40" width="5" height="5" fill="black"/>
    <rect x="20" y="40" width="5" height="5" fill="black"/>
    <rect x="15" y="50" width="5" height="5" fill="black"/>
    <rect x="35" y="35" width="30" height="30" fill="black"/>
    <rect x="38" y="38" width="24" height="24" fill="white"/>
    <rect x="41" y="41" width="18" height="18" fill="black"/>
    <rect x="44" y="44" width="12" height="12" fill="white"/>
    <rect x="47" y="47" width="6" height="6" fill="black"/>
    <rect x="65" y="40" width="5" height="5" fill="black"/>
    <rect x="75" y="45" width="5" height="5" fill="black"/>
    <rect x="40" y="65" width="5" height="5" fill="black"/>
    <rect x="50" y="70" width="5" height="5" fill="black"/>
    <rect x="60" y="65" width="5" height="5" fill="black"/>
    <rect x="70" y="75" width="5" height="5" fill="black"/>
    <rect x="75" y="65" width="5" height="5" fill="black"/>
    <rect x="80" y="70" width="5" height="5" fill="black"/>
  </svg>
);

const CheckCircleIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
  </svg>
);

const Payment = () => {
  const { id }           = useParams();
  const navigate         = useNavigate();
  const [searchParams]   = useSearchParams();
  const { user }         = useAuth();

  const [paymentMethod,  setPaymentMethod]  = useState("card");
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [isProcessing,   setIsProcessing]   = useState(false);
  const [showMockModal,  setShowMockModal]  = useState(false);
  const [currentNumericId, setCurrentNumericId] = useState<number | null>(null);
  const [bookingId,      setBookingId]      = useState(`CX${Date.now().toString().slice(-8)}`);
  const [error,          setError]          = useState<string | null>(null);

  const [movie,  setMovie]  = useState<Movie | null>(null);
  const [cinema, setCinema] = useState<ApiCinema | null>(null);
  const [loading, setLoading] = useState(true);
  const [seatPriceMap, setSeatPriceMap] = useState<Record<number, number>>({});

  const [form, setForm] = useState({
    fullName:   user?.name  || "",
    email:      user?.email || "",
    phone:      "",
    cardNumber: "",
    cardExpiry: "",
    cardCVV:    "",
    cardHolder: "",
  });

  const movieId    = Number(id);
  // seats param holds seatId:seatCode pairs "1:A1,2:A2" or plain codes "A1,A2"
  const seatsStr   = searchParams.get("seats") || "";
  const seatTokens = seatsStr ? seatsStr.split(",") : [];
  // seatIds for API, seatCodes for display
  const seatIds: number[] = seatTokens
    .map((t) => Number(t.split(":")[0]))
    .filter(Boolean);
  const seats: string[] = seatTokens.map((t) => t.split(":")[1] ?? t);
  const cinemaId   = Number(searchParams.get("cinema")) || 0;
  const showtimeId = Number(searchParams.get("showtimeId")) || 0;
  const time       = searchParams.get("time") || "20:00";
  const date       = searchParams.get("date") || new Date().toISOString().split("T")[0];

  // Pre-fill form with logged-in user data
  useEffect(() => {
    if (user) setForm((f) => ({ ...f, fullName: user.name, email: user.email }));
  }, [user]);

  // Load movie + cinema + seat prices from API
  useEffect(() => {
    window.scrollTo(0, 0);
    if (!movieId) return;
    Promise.all([
      fetchMovieById(movieId).catch(() => null),
      cinemaId ? fetchCinemaById(cinemaId).catch(() => null) : Promise.resolve(null),
      showtimeId ? fetchSeats({ showtimeId }).catch(() => []) : Promise.resolve([]),
    ]).then(([m, c, seatList]) => {
      setMovie(m);
      setCinema(c);
      // Build a map of seatId -> price for quick O(1) lookup
      const priceMap: Record<number, number> = {};
      (seatList as any[]).forEach((s: any) => { priceMap[s.id] = Number(s.price) || 0; });
      setSeatPriceMap(priceMap);
      setLoading(false);
    });
  }, [movieId, cinemaId, showtimeId]);

  const SERVICE_FEE = 10000;

  // Sum prices from DB for the selected seats; fall back to 85k if price not yet loaded
  const totalTickets = seatIds.reduce((sum, seatId) => {
    return sum + (seatPriceMap[seatId] ?? 85000);
  }, 0);
  const totalFees  = seats.length * SERVICE_FEE;
  const grandTotal = totalTickets + totalFees;

  const formatPrice = (p: number) =>
    new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(p);

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString("vi-VN", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" });

  const handlePay = async () => {
    setIsProcessing(true);
    setError(null);
    try {
      let activeNumericId = currentNumericId;

      // Only create a new booking if one hasn't been generated in this session yet
      if (!activeNumericId) {
        const result = await createBooking({
          showtimeId:    showtimeId || 1,
          seatIds,
          seatCodes:     seats,
          paymentMethod,
          customerName:  form.fullName,
          customerEmail: form.email,
          customerPhone: form.phone,
        });
        setBookingId(result.bookingId);
        setCurrentNumericId(result.numericId);
        activeNumericId = result.numericId;
      }

      // Display VietQR Gateway (Auto-detecting via SePay.vn)
      if (paymentMethod === "ewallet" && activeNumericId) {
        setShowMockModal(true);
        setIsProcessing(false);
        return;
      }

      setPaymentSuccess(true);
      window.scrollTo(0, 0);
    } catch (err: any) {
      console.error("[Payment] createBooking failed:", err);
      const msg = err.response?.data?.message || "Thanh toán thất bại. Vui lòng thử lại.";
      setError(msg);
      window.scrollTo(0, 0);
    } finally {
      setIsProcessing(false);
    }
  };

  const paymentMethods = [
    { id: "card",    icon: "💳", name: "Thẻ Tín Dụng", desc: "Visa / Mastercard" },
    { id: "ewallet", icon: "📱", name: "Ví Điện Tử",   desc: "MoMo / ZaloPay"   },
    { id: "counter", icon: "🏪", name: "Tại Quầy",      desc: "Thanh toán trực tiếp" },
  ];

  if (loading) {
    return (
      <div className="payment-page">
        <Navbar />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "60vh", color: "var(--text-muted)" }}>
          Đang tải thông tin…
        </div>
      </div>
    );
  }

  if (!movie) {
    return (
      <div style={{ padding: "100px 24px", textAlign: "center" }}>
        <Navbar />
        <h2 style={{ color: "var(--text-primary)" }}>Không tìm thấy phim</h2>
      </div>
    );
  }

  if (paymentSuccess) {
    return (
      <div className="payment-page">
        <Navbar />
        <div className="payment-success animate-fade-in">
          <div className="success-icon"><CheckCircleIcon /></div>
          <h2>Đặt Vé Thành Công! 🎉</h2>
          <p>Vé điện tử đã được gửi đến email của bạn. Chúc bạn xem phim vui vẻ!</p>

          {/* Digital Ticket */}
          <div className="digital-ticket">
            <div className="ticket-header">
              <span className="ticket-logo">CineX</span>
              <div className="ticket-id">Mã đặt vé: <span>{bookingId}</span></div>
            </div>
            <div className="ticket-body">
              <div className="ticket-info">
                <h3 className="ticket-movie-title">{movie.title}</h3>
                <div className="ticket-detail-grid">
                  <div className="ticket-detail-item">
                    <label>Ngày Chiếu</label>
                    <p>{formatDate(date)}</p>
                  </div>
                  <div className="ticket-detail-item">
                    <label>Suất Chiếu</label>
                    <p>{time}</p>
                  </div>
                  <div className="ticket-detail-item">
                    <label>Rạp Chiếu</label>
                    <p style={{ fontSize: 12 }}>{cinema?.name || "—"}</p>
                  </div>
                  <div className="ticket-detail-item">
                    <label>Ghế</label>
                    <p>{seats.join(", ")}</p>
                  </div>
                  <div className="ticket-detail-item">
                    <label>Tổng Tiền</label>
                    <p style={{ color: "var(--color-red)" }}>{formatPrice(grandTotal)}</p>
                  </div>
                  <div className="ticket-detail-item">
                    <label>Thanh Toán</label>
                    <p style={{ color: "#10B981" }}>✅ Thành công</p>
                  </div>
                </div>
              </div>
              <div className="ticket-qr">
                <div className="qr-code-box">
                  <img src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=CineX-Ticket-${bookingId}`} alt="QR" style={{ width: "100%", height: "100%" }} />
                </div>
                <p>Quét tại cửa rạp</p>
              </div>
            </div>
            <div className="ticket-footer">
              <span className="ticket-footer-note">🎭 Có mặt trước 15 phút · Không hoàn vé sau khi đặt</span>
              <div className="ticket-seats-display">
                {seats.map((seat) => (
                  <span key={seat} className="selected-seat-chip" style={{ fontSize: 11, padding: "2px 6px" }}>{seat}</span>
                ))}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 28 }}>
            <button className="btn btn-primary" onClick={() => navigate("/")}>Về Trang Chủ</button>
            <button className="btn btn-ghost" onClick={() => navigate("/profile")}>Xem Lịch Sử Đặt Vé</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="payment-page">
      <Navbar />
      
      {showMockModal && currentNumericId && (
        <VietQRModal
          bookingId={bookingId}
          numericId={currentNumericId}
          amount={grandTotal}
          onSuccess={() => {
            setShowMockModal(false);
            setPaymentSuccess(true);
            window.scrollTo(0, 0);
          }}
          onCancel={() => {
            setShowMockModal(false);
            setError("Giao dịch đã bị huỷ bởi người dùng.");
          }}
        />
      )}

      <div className="payment-layout">
        {/* Main Form */}
        <div className="payment-main animate-fade-in-left">
          <h2>Thanh Toán</h2>

          {/* Payment Methods */}
          <p className="payment-methods-title">Phương Thức Thanh Toán</p>
          <div className="payment-methods-grid">
            {paymentMethods.map((method) => (
              <div
                key={method.id}
                className={`payment-method-card${paymentMethod === method.id ? " selected" : ""}`}
                onClick={() => setPaymentMethod(method.id)}
              >
                <span className="payment-method-icon">{method.icon}</span>
                <span className="payment-method-name">{method.name}</span>
                <span className="payment-method-desc">{method.desc}</span>
              </div>
            ))}
          </div>

          {/* User Info */}
          <div className="payment-form">
            <h3>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
              </svg>
              Thông Tin Khách Hàng
            </h3>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Họ và Tên</label>
                <input className="form-input" type="text" placeholder="Nguyễn Văn A"
                  value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Số Điện Thoại</label>
                <input className="form-input" type="tel" placeholder="0912 345 678"
                  value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-input" type="email" placeholder="your@email.com"
                value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
          </div>

          {/* Card Details */}
          {paymentMethod === "card" && (
            <div className="payment-form animate-fade-in">
              <h3>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/>
                </svg>
                Thông Tin Thẻ
              </h3>
              <div className="form-group">
                <label className="form-label">Số Thẻ</label>
                <div className="card-input-wrapper">
                  <input className="form-input" type="text" placeholder="1234 5678 9012 3456" maxLength={19}
                    value={form.cardNumber}
                    onChange={(e) => {
                      const v = e.target.value.replace(/\D/g, "").slice(0, 16);
                      setForm({ ...form, cardNumber: v.replace(/(.{4})/g, "$1 ").trim() });
                    }}
                    style={{ paddingRight: "80px" }} />
                  <div className="card-icons">💳 🔒</div>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Tên Chủ Thẻ</label>
                <input className="form-input" type="text" placeholder="NGUYEN VAN A"
                  value={form.cardHolder}
                  onChange={(e) => setForm({ ...form, cardHolder: e.target.value.toUpperCase() })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Ngày Hết Hạn</label>
                  <input className="form-input" type="text" placeholder="MM/YY" maxLength={5}
                    value={form.cardExpiry}
                    onChange={(e) => {
                      const v = e.target.value.replace(/\D/g, "").slice(0, 4);
                      setForm({ ...form, cardExpiry: v.length > 2 ? `${v.slice(0, 2)}/${v.slice(2)}` : v });
                    }} />
                </div>
                <div className="form-group">
                  <label className="form-label">CVV</label>
                  <input className="form-input" type="password" placeholder="•••" maxLength={3}
                    value={form.cardCVV}
                    onChange={(e) => setForm({ ...form, cardCVV: e.target.value.replace(/\D/g, "").slice(0, 3) })} />
                </div>
              </div>
            </div>
          )}

          {paymentMethod === "ewallet" && (
            <div className="payment-form animate-fade-in">
              <h3>📱 Ví Điện Tử</h3>
              <p style={{ color: "var(--text-secondary)", fontSize: 14 }}>
                Quét mã QR hoặc nhập số điện thoại đăng ký ví để thanh toán.
              </p>
              <div style={{ textAlign: "center", padding: "20px 0" }}>
                <div style={{ width: 160, height: 160, background: "#fff", borderRadius: 12, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "center", padding: 12 }}>
                  <QRCode />
                </div>
                <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 12 }}>Quét bằng MoMo hoặc ZaloPay</p>
              </div>
            </div>
          )}

          {paymentMethod === "counter" && (
            <div className="payment-form animate-fade-in">
              <h3>🏪 Thanh Toán Tại Quầy</h3>
              <div style={{ background: "rgba(245,197,24,0.08)", border: "1px solid rgba(245,197,24,0.25)", borderRadius: "var(--radius-md)", padding: "16px" }}>
                <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.7 }}>
                  ⚠️ Bạn sẽ nhận mã đặt chỗ để thanh toán tại quầy. Vui lòng đến trước giờ chiếu <strong style={{ color: "var(--color-gold)" }}>30 phút</strong>.
                </p>
              </div>
            </div>
          )}

          {error && (
            <p style={{ color: "var(--color-red)", fontSize: 13, marginTop: 8 }}>{error}</p>
          )}
        </div>

        {/* Booking Summary */}
        <div className="booking-summary-card animate-fade-in-right">
          <div className="booking-summary-header">📋 Tóm Tắt Đặt Vé</div>
          <div className="booking-summary-body">
            <div className="booking-movie-row">
              <img src={movie.poster} alt={movie.title} className="booking-movie-poster" />
              <div className="booking-movie-details">
                <h4>{movie.title}</h4>
                <div className="booking-detail-line">📅 {formatDate(date)}</div>
                <div className="booking-detail-line">🕐 {time}</div>
                <div className="booking-detail-line" style={{ fontSize: 11 }}>🏪 {cinema?.name || "—"}</div>
                <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginTop: 8 }}>
                  {seats.map((seat) => (
                    <span key={seat} style={{ padding: "2px 8px", background: "rgba(229,9,20,0.1)", border: "1px solid rgba(229,9,20,0.2)", borderRadius: 4, fontSize: 11, color: "var(--color-red)", fontWeight: 600 }}>
                      {seat}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="price-breakdown">
              <div className="price-line">
                <span>Vé ({seats.length} ghế)</span>
                <span className="amount">{formatPrice(totalTickets)}</span>
              </div>
              <div className="price-line">
                <span>Phí dịch vụ</span>
                <span className="amount">{formatPrice(totalFees)}</span>
              </div>
              <div className="price-line total">
                <span>Tổng Cộng</span>
                <span className="amount">{formatPrice(grandTotal)}</span>
              </div>
            </div>

            <button className="pay-now-btn" onClick={handlePay} disabled={isProcessing}>
              {isProcessing ? "⏳ Đang xử lý..." : `💳 Thanh Toán ${formatPrice(grandTotal)}`}
            </button>

            <p style={{ fontSize: 11, color: "var(--text-muted)", textAlign: "center", marginTop: 12 }}>
              🔒 Thanh toán được bảo mật bởi SSL 256-bit
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Payment;
