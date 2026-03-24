import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import { fetchBookingHistory } from "@/services/bookingService";
import type { BookingHistory } from "@/services/bookingService";
import "../styles/profile.css";
import "../styles/globals.css";

const UserProfile = () => {
  const { user, logout, isLoggedIn } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("info");
  const [bookings,  setBookings]  = useState<BookingHistory[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingsError,   setBookingsError]   = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [form, setForm] = useState({
    fullName: user?.name  || "",
    email:    user?.email || "",
    phone:    "",
    gender:   "male",
    dob:      "",
  });

  const [passwordForm, setPasswordForm] = useState({
    current: "",
    newPass: "",
    confirm: "",
  });

  // Sync form when user changes
  useEffect(() => {
    if (user) setForm((f) => ({ ...f, fullName: user.name, email: user.email }));
  }, [user]);

  // Load booking history when tab = history
  useEffect(() => {
    if (activeTab !== "history" || !isLoggedIn) return;
    setBookingsLoading(true);
    setBookingsError(null);
    fetchBookingHistory()
      .then(setBookings)
      .catch(() => setBookingsError("Không thể tải lịch sử đặt vé."))
      .finally(() => setBookingsLoading(false));
  }, [activeTab, isLoggedIn]);

  const formatPrice = (p: number) =>
    new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(p);

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });

  const initials = user?.name
    ? user.name.split(" ").map((w) => w[0]).slice(-2).join("").toUpperCase()
    : "?";

  const tabs = [
    { key: "info",     label: "Thông Tin Cá Nhân" },
    { key: "history",  label: "Lịch Sử Đặt Vé"   },
    { key: "password", label: "Đổi Mật Khẩu"      },
  ];

  if (!isLoggedIn) {
    return (
      <div className="profile-page">
        <Navbar />
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "60vh", gap: 16 }}>
          <p style={{ color: "var(--text-muted)", fontSize: 15 }}>Vui lòng đăng nhập để xem hồ sơ.</p>
          <button className="btn btn-primary" onClick={() => navigate("/login")}>Đăng Nhập</button>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <Navbar />

      {/* Cover */}
      <div className="profile-cover" />

      {/* Profile Header */}
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 24px" }}>
        <div className="profile-header">
          <div className="profile-avatar-wrap">{initials}</div>
          <div className="profile-header-info">
            <h2>{user?.name}</h2>
            <p>{user?.email}</p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="profile-content animate-fade-in">
        {/* Tabs */}
        <div className="tabs" style={{ marginBottom: 28 }}>
          {tabs.map((tab) => (
            <button
              key={tab.key}
              className={`tab-btn${activeTab === tab.key ? " active" : ""}`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Personal Info */}
        {activeTab === "info" && (
          <div className="profile-form-card animate-fade-in">
            <h3>Thông Tin Cá Nhân</h3>

            <div className="profile-avatar-section">
              <div className="profile-avatar-large">{initials}</div>
              <div className="profile-avatar-change">
                <p>Ảnh đại diện</p>
                <small>JPG, PNG tối đa 5MB</small>
                <div style={{ marginTop: 10 }}>
                  <button className="btn btn-ghost btn-sm">Tải Ảnh Lên</button>
                </div>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Họ và Tên</label>
                <input className="form-input" type="text" value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Số Điện Thoại</label>
                <input className="form-input" type="tel" value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-input" type="email" value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Giới Tính</label>
                <select className="form-select" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                  <option value="male">Nam</option>
                  <option value="female">Nữ</option>
                  <option value="other">Khác</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Ngày Sinh</label>
                <input className="form-input" type="date" value={form.dob}
                  onChange={(e) => setForm({ ...form, dob: e.target.value })} />
              </div>
            </div>

            {saveSuccess && (
              <p style={{ color: "#10B981", fontSize: 13, marginBottom: 8 }}>✅ Đã lưu thay đổi!</p>
            )}

            <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
              <button className="btn btn-ghost" onClick={() => {
                if (user) setForm((f) => ({ ...f, fullName: user.name, email: user.email }));
              }}>Hủy</button>
              <button className="btn btn-primary" onClick={() => {
                setSaveSuccess(true);
                setTimeout(() => setSaveSuccess(false), 2500);
              }}>Lưu Thay Đổi</button>
            </div>
          </div>
        )}

        {/* Booking History */}
        {activeTab === "history" && (
          <div className="animate-fade-in">
            {bookingsLoading && (
              <p style={{ color: "var(--text-muted)", textAlign: "center", padding: "40px 0" }}>Đang tải lịch sử…</p>
            )}
            {bookingsError && (
              <p style={{ color: "var(--color-red)", textAlign: "center", padding: "40px 0" }}>{bookingsError}</p>
            )}
            {!bookingsLoading && !bookingsError && bookings.length === 0 && (
              <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-muted)" }}>
                <p style={{ fontSize: 40, marginBottom: 12 }}>🎟</p>
                <p>Bạn chưa có lịch sử đặt vé</p>
                <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => navigate("/")}>
                  Đặt Vé Ngay
                </button>
              </div>
            )}
            {!bookingsLoading && bookings.map((booking) => {
              // Seats come as STRING_AGG "A1, A2, A3" → split for chips
              const seatList = booking.seats
                ? booking.seats.split(",").map((s) => s.trim()).filter(Boolean)
                : [];
              const startDate = formatDate(booking.startTime);
              const startTime = booking.startTime
                ? new Date(booking.startTime).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
                : "";
              const statusKey = booking.status?.toLowerCase();
              return (
                <div key={booking.bookingCode} className="booking-history-card">
                  <div className="booking-history-info">
                    <h4>{booking.movieName}</h4>
                    <div className="booking-meta">
                      <span className="booking-meta-item">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
                        </svg>
                        {startDate}
                      </span>
                      <span className="booking-meta-item">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                        </svg>
                        {startTime}
                      </span>
                      <span className="booking-meta-item">🏪 {booking.cinemaName}</span>
                    </div>
                    <div className="booking-seats-row">
                      <span style={{ fontSize: 12, color: "var(--text-muted)", marginRight: 6 }}>Ghế:</span>
                      {seatList.map((seat) => (
                        <span key={seat} className="booking-seat-chip">{seat}</span>
                      ))}
                    </div>
                  </div>
                  <div className="booking-status-col">
                    <span className={`status-${statusKey}`}>
                      {statusKey === "confirmed" ? "✅ Đã Xác Nhận" :
                       statusKey === "pending"   ? "⏳ Chờ Xử Lý"   :
                       statusKey === "completed" ? "🎬 Hoàn Thành"  : "❌ Đã Hủy"}
                    </span>
                    <p className="booking-price">{formatPrice(booking.finalAmount)}</p>
                    <p style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>#{booking.bookingCode}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Change Password */}
        {activeTab === "password" && (
          <div className="profile-form-card animate-fade-in" style={{ maxWidth: 520 }}>
            <h3>Đổi Mật Khẩu</h3>
            <div className="form-group">
              <label className="form-label">Mật Khẩu Hiện Tại</label>
              <input className="form-input" type="password" placeholder="••••••••"
                value={passwordForm.current}
                onChange={(e) => setPasswordForm({ ...passwordForm, current: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Mật Khẩu Mới</label>
              <input className="form-input" type="password" placeholder="••••••••"
                value={passwordForm.newPass}
                onChange={(e) => setPasswordForm({ ...passwordForm, newPass: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Xác Nhận Mật Khẩu Mới</label>
              <input className="form-input" type="password" placeholder="••••••••"
                value={passwordForm.confirm}
                onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })} />
              {passwordForm.confirm && passwordForm.newPass !== passwordForm.confirm && (
                <p style={{ fontSize: 12, color: "var(--color-red)", marginTop: 4 }}>Mật khẩu không khớp</p>
              )}
            </div>
            <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
              <button className="btn btn-ghost" onClick={() => setPasswordForm({ current: "", newPass: "", confirm: "" })}>
                Hủy
              </button>
              <button className="btn btn-primary"
                disabled={!passwordForm.current || !passwordForm.newPass || passwordForm.newPass !== passwordForm.confirm}>
                Đổi Mật Khẩu
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default UserProfile;
