import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { Navigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Navbar from "@/components/Navbar";
import { BASE_URL } from "@/lib/apiClient";
import apiClient from "@/lib/apiClient";
import { fetchAdmins, apiCreateAdmin, fetchUsers, apiDeleteUser } from "@/services/authService";
import type { ApiCinema } from "@/services/cinemaService";
import { fetchCinemas, createCinema, deleteCinema } from "@/services/cinemaService";
import "../styles/admin.css";

const OwnerDashboard = () => {
  const { user, isLoggedIn } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"cinemas" | "manage-cinemas" | "admins" | "users">("cinemas");
  
  const [formData, setFormData] = useState({ name: "", city: "", address: "", phone: "", brand: "" });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">("success");

  // Cinema Management Form
  const [showAddCinema, setShowAddCinema] = useState(false);
  const [cinemaForm, setCinemaForm] = useState({ name: "", city: "", address: "", phone: "", brand: "", rating: 0 });

  // Admin Account Form
  const [adminForm, setAdminForm] = useState({ fullName: "", email: "", password: "", phoneNumber: "", cinemaId: "" });
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminMsg, setAdminMsg] = useState("");

  const { data: adminList = [], isLoading: loadingAdmins } = useQuery({
    queryKey: ["ownerAdmins"],
    queryFn: fetchAdmins,
  });

  const { data: cinemaList = [], isLoading: loadingCinemas } = useQuery<ApiCinema[]>({
    queryKey: ["allCinemas"],
    queryFn: fetchCinemas,
  });

  const { data: users = [], isLoading: loadingUsers } = useQuery({
    queryKey: ["ownerUsers"],
    queryFn: fetchUsers,
  });

  if (!isLoggedIn || !user || !["OWNER"].includes(user.role?.toUpperCase() || "")) {
    return <Navigate to="/" replace />;
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleCinemaChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setCinemaForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };
  
  const handleAdminChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAdminForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleRegisterCinema = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const token = localStorage.getItem("cinex_token");
      const res = await fetch(`${BASE_URL}/cinemas`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...formData, rating: 9.0, isActive: true })
      });
      if (!res.ok) throw new Error("Thất bại khi kết nối API.");

      setMessage("Đăng ký Rạp thành công! Rạp của bạn hiện đã được kết nối với hệ thống.");
      setMessageType("success");
      setFormData({ name: "", city: "", address: "", phone: "", brand: "" });
      queryClient.invalidateQueries({ queryKey: ["allCinemas"] });
    } catch (err: any) {
      setMessage("Không thể đăng ký Rạp. Vui lòng kiểm tra lại kết nối.");
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  };

  const submitCreateCinema = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createCinema(cinemaForm);
      queryClient.invalidateQueries({ queryKey: ["allCinemas"] });
      alert("Thêm rạp chiếu thành công!");
      setShowAddCinema(false);
      setCinemaForm({ name: "", city: "", address: "", phone: "", brand: "", rating: 0 });
    } catch (e) {
      alert("Thêm rạp chiếu thất bại.");
    }
  };

  const handleDeleteCinema = async (id: number) => {
    if (!window.confirm("Bạn có chắc muốn xóa rạp chiếu này? (Mọi phòng chiếu, lịch chiếu sẽ bị xóa)")) return;
    try {
      const cinemaId = Number(id);
      await deleteCinema(cinemaId);
      queryClient.invalidateQueries({ queryKey: ["allCinemas"] });
      alert("Xóa rạp chiếu thành công!");
    } catch (e) {
      console.error("Delete cinema error:", e);
      alert("Xóa rạp chiếu thất bại.");
    }
  };

  const handleDeleteUser = async (id: number) => {
    if (!window.confirm("CẢNH BÁO: Xóa người dùng sẽ xóa TẤT CẢ lịch sử đặt vé, thanh toán và đánh giá của họ. Bạn có chắc chắn?")) return;
    try {
      await apiDeleteUser(id);
      queryClient.invalidateQueries({ queryKey: ["ownerUsers"] });
      alert("Xóa người dùng thành công!");
    } catch (e) {
      alert("Xóa người dùng thất bại.");
    }
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminLoading(true);
    setAdminMsg("");
    try {
      const payload = {
        ...adminForm,
        cinemaId: adminForm.cinemaId ? Number(adminForm.cinemaId) : undefined,
      };
      await apiCreateAdmin(payload);
      setAdminMsg("✅ Cấp quyền Quản Trị Viên thành công!");
      setAdminForm({ fullName: "", email: "", password: "", phoneNumber: "", cinemaId: "" });
      queryClient.invalidateQueries({ queryKey: ["ownerAdmins"] });
    } catch(err: any) {
      const msg = err.response?.data?.message || "Tạo tài khoản Admin thất bại.";
      setAdminMsg(`❌ ${msg}`);
    } finally {
      setAdminLoading(false);
    }
  };

  return (
    <div className="admin-container">
      <Navbar />

      <aside className="admin-sidebar">
        <div className="admin-sidebar-header">
          <h2>Kênh Đối Tác</h2>
        </div>
        <nav className="admin-nav">
          <button className={`admin-nav-item ${activeTab === "cinemas" ? "active" : ""}`} onClick={() => setActiveTab("cinemas")}>
            Đăng Ký Rạp Chiếu
          </button>
          <button className={`admin-nav-item ${activeTab === "manage-cinemas" ? "active" : ""}`} onClick={() => setActiveTab("manage-cinemas")}>
            Quản lý rạp chiếu
          </button>
          <button className={`admin-nav-item ${activeTab === "admins" ? "active" : ""}`} onClick={() => setActiveTab("admins")}>
            Quản Lý Quản Trị Viên (Admin)
          </button>
          <button className={`admin-nav-item ${activeTab === "users" ? "active" : ""}`} onClick={() => setActiveTab("users")}>
            Quản lý người dùng
          </button>
        </nav>
      </aside>

      <main className="admin-main">
        {activeTab === "cinemas" && (
          <div className="admin-content-section animate-fade-in" style={{ maxWidth: 800, margin: "0 auto" }}>
            <h2 style={{ color: "var(--text-primary)", marginBottom: 20 }}>✨ Mở Rộng Kinh Doanh Cùng CineX</h2>
            <form className="login-form" style={{ width: "100%", maxWidth: "none", padding: 0, background: "transparent", border: "none" }} onSubmit={handleRegisterCinema}>
              
              <div style={{ display: "flex", gap: 20, marginBottom: 20 }}>
                <div className="login-field" style={{ flex: 1, marginBottom: 0 }}>
                  <label style={{ color: "var(--text-secondary)" }}>Tên Rạp Chiếu</label>
                  <div className="login-input-wrapper">
                    <input type="text" name="name" value={formData.name} onChange={handleChange} required placeholder="Ví dụ: Lotte Cinema Phú Thọ" style={{ background: "rgba(0,0,0,0.3)", color: "var(--text-primary)" }} />
                  </div>
                </div>

                <div className="login-field" style={{ flex: 1, marginBottom: 0 }}>
                  <label style={{ color: "var(--text-secondary)" }}>Thương Hiệu</label>
                  <div className="login-input-wrapper">
                    <select name="brand" value={formData.brand} onChange={handleChange} required style={{ width: "100%", padding: "12px", background: "#111", color: "white", border: "none", outline: "none" }}>
                      <option value="" disabled>Chọn Thương Hiệu</option>
                      <option value="CGV">CGV Cinemas</option>
                      <option value="Lotte">Lotte Cinema</option>
                      <option value="BHD">BHD Star Cineplex</option>
                      <option value="Galaxy">Galaxy Cinema</option>
                      <option value="CineX">CineX Studio</option>
                      <option value="Khác">Cụm Rạp Độc Lập</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="login-field" style={{ marginBottom: 20 }}>
                <label style={{ color: "var(--text-secondary)" }}>Thành Phố</label>
                <div className="login-input-wrapper">
                  <input type="text" name="city" value={formData.city} onChange={handleChange} required placeholder="Ví dụ: TP. Hồ Chí Minh" style={{ background: "rgba(0,0,0,0.3)", color: "var(--text-primary)" }} />
                </div>
              </div>

              <div className="login-field" style={{ marginBottom: 20 }}>
                <label style={{ color: "var(--text-secondary)" }}>Địa Chỉ Chính Xác</label>
                <div className="login-input-wrapper">
                  <input type="text" name="address" value={formData.address} onChange={handleChange} required placeholder="Ví dụ: Tầng 4..." style={{ background: "rgba(0,0,0,0.3)", color: "var(--text-primary)" }} />
                </div>
              </div>

              <div className="login-field" style={{ marginBottom: 30 }}>
                <label style={{ color: "var(--text-secondary)" }}>Số Điện Thoại Liên Hệ</label>
                <div className="login-input-wrapper">
                  <input type="tel" name="phone" value={formData.phone} onChange={handleChange} required placeholder="Ví dụ: 1900 1530" style={{ background: "rgba(0,0,0,0.3)", color: "var(--text-primary)" }} />
                </div>
              </div>

              {message && (
                <div style={{ marginBottom: 20, padding: 15, borderRadius: "var(--radius-sm)", background: messageType === "success" ? "rgba(46, 204, 113, 0.1)" : "rgba(229, 9, 20, 0.1)", color: messageType === "success" ? "#2ecc71" : "var(--color-red)" }}>
                  {message}
                </div>
              )}

              <button type="submit" className="btn btn-primary" style={{ width: "100%", padding: 16, fontSize: "1.1rem" }} disabled={loading}>
                {loading ? "Đang kết nối API..." : "📡 Liên Kết Website với Rạp Chiếu"}
              </button>
            </form>
          </div>
        )}

        {activeTab === "admins" && (
          <div className="animate-fade-in">
            <div className="admin-content-section" style={{ marginBottom: "2rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1.5rem" }}>
                <h3>🎟 Cấp Quyền Tổ Chức (Tạo Admin)</h3>
              </div>
              <p style={{ color: "var(--text-muted)", marginBottom: 20 }}>Cấp quyền Quản Trị Viên (Admin) để nhân sự của bạn có thể quản lý lịch chiếu, quản lý vé và soát vé trực tiếp.</p>
              
              <form onSubmit={handleCreateAdmin} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
                <input type="text" name="fullName" value={adminForm.fullName} onChange={handleAdminChange} required placeholder="Họ và Tên Nhân Sự" className="form-input" style={{ background: "rgba(0,0,0,0.4)" }} />
                <input type="tel" name="phoneNumber" value={adminForm.phoneNumber} onChange={handleAdminChange} required placeholder="Số điện thoại" className="form-input" style={{ background: "rgba(0,0,0,0.4)" }} />
                <input type="email" name="email" value={adminForm.email} onChange={handleAdminChange} required placeholder="Địa chỉ Email" className="form-input" style={{ background: "rgba(0,0,0,0.4)" }} />
                <input type="password" name="password" value={adminForm.password} onChange={handleAdminChange} required placeholder="Mật khẩu nền tảng" className="form-input" style={{ background: "rgba(0,0,0,0.4)" }} />
                
                {/* Cinema selector - 1 admin per cinema */}
                <select
                  name="cinemaId"
                  value={adminForm.cinemaId}
                  onChange={(e) => setAdminForm(prev => ({ ...prev, cinemaId: e.target.value }))}
                  required
                  style={{ gridColumn: "span 2", padding: "12px", background: "rgba(0,0,0,0.4)", color: "white", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, outline: "none" }}
                >
                  <option value="">🏪 Chọn Rạp Chiếu Quản Lý</option>
                  {cinemaList.map(c => (
                    <option key={c.id} value={c.id}>{c.name} — {c.city}</option>
                  ))}
                </select>
                
                {adminMsg && <div style={{ gridColumn: "span 2", color: adminMsg.includes("✅") ? "#2ecc71" : "var(--color-red)", fontWeight: 600 }}>{adminMsg}</div>}
                
                <button type="submit" className="btn-login" style={{ gridColumn: "span 2", padding: "12px", height: "auto" }} disabled={adminLoading}>
                  {adminLoading ? "Đang xử lý..." : "+ Khởi tạo Cấp Quyền Admin"}
                </button>
              </form>
            </div>

            <div className="admin-content-section">
              <h3>👥 Quản Trị Viên Hệ Thống Rạp</h3>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Tên Quản Trị Viên</th>
                    <th>Email / Tài Khoản</th>
                    <th>Rạp Phụ Trách</th>
                    <th>Trạng Thái</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingAdmins ? (
                    <tr><td colSpan={3} className="admin-empty-state">Đang tải dữ liệu...</td></tr>
                  ) : adminList.length === 0 ? (
                    <tr><td colSpan={3} className="admin-empty-state">Chưa có Admin nào được cấp quyền.</td></tr>
                  ) : (
                    adminList.map((a) => (
                      <tr key={a.id}>
                        <td style={{ fontWeight: "bold" }}>{a.fullName}</td>
                        <td style={{ color: "var(--text-muted)" }}>{a.email}</td>
                        <td style={{ color: "var(--text-secondary)", fontSize: 13 }}>
                          {a.cinemaId ? (cinemaList.find(c => c.id === a.cinemaId)?.name ?? `Rạp #${a.cinemaId}`) : "—"}
                        </td>
                        <td><span style={{ padding: "4px 8px", background: "rgba(229, 9, 20, 0.15)", border: "1px solid rgba(229,9,20,0.3)", color: "var(--color-red)", borderRadius: 4, fontSize: 11, fontWeight: "bold", textTransform: "uppercase" }}>ADMIN</span></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === "manage-cinemas" && (
          <div className="admin-content-section">
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1rem", alignItems: "center" }}>
              <h3>Danh sách rạp chiếu</h3>
              <button onClick={() => setShowAddCinema(!showAddCinema)} className="btn-login" style={{ padding: "0.5rem 1rem", height: "auto" }}>
                {showAddCinema ? "Đóng" : "+ Thêm Rạp"}
              </button>
            </div>

            {showAddCinema && (
              <form onSubmit={submitCreateCinema} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 15, marginBottom: 20, padding: 20, background: "rgba(0,0,0,0.3)", borderRadius: "var(--radius-md)", border: "1px solid var(--border-color)" }}>
                <input type="text" name="name" value={cinemaForm.name} onChange={handleCinemaChange} required placeholder="Tên Rạp Chiếu" className="form-input" style={{ background: "rgba(0,0,0,0.5)" }} />
                <input type="text" name="city" value={cinemaForm.city} onChange={handleCinemaChange} required placeholder="Thành Phố" className="form-input" style={{ background: "rgba(0,0,0,0.5)" }} />
                <input type="text" name="address" value={cinemaForm.address} onChange={handleCinemaChange} placeholder="Địa Chỉ" className="form-input" style={{ background: "rgba(0,0,0,0.5)" }} />
                <input type="tel" name="phone" value={cinemaForm.phone} onChange={handleCinemaChange} placeholder="Số Điện Thoại" className="form-input" style={{ background: "rgba(0,0,0,0.5)" }} />
                <input type="text" name="brand" value={cinemaForm.brand} onChange={handleCinemaChange} placeholder="Thương Hiệu (CGV, Lotte, ...)" className="form-input" style={{ background: "rgba(0,0,0,0.5)" }} />
                <input type="number" name="rating" value={cinemaForm.rating} onChange={handleCinemaChange} placeholder="Đánh Giá (0-10)" min="0" max="10" step="0.1" className="form-input" style={{ background: "rgba(0,0,0,0.5)" }} />
                <button type="submit" className="btn-login" style={{ gridColumn: "span 2" }}>Xác Nhận Thêm Rạp</button>
              </form>
            )}

            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Tên Rạp</th>
                  <th>Thành Phố</th>
                  <th>Thương Hiệu</th>
                  <th>Đánh Giá</th>
                  <th>Hành Động</th>
                </tr>
              </thead>
              <tbody>
                {loadingCinemas ? (
                  <tr>
                    <td colSpan={6} className="admin-empty-state">Đang tải dữ liệu rạp...</td>
                  </tr>
                ) : cinemaList.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="admin-empty-state">Chưa có rạp chiếu nào.</td>
                  </tr>
                ) : (
                  cinemaList.map((c: any) => (
                    <tr key={c.id}>
                      <td>{c.id}</td>
                      <td style={{ fontWeight: "bold" }}>{c.name}</td>
                      <td>{c.city}</td>
                      <td>{c.brand || "N/A"}</td>
                      <td>{c.rating ? c.rating.toFixed(1) : "N/A"}</td>
                      <td>
                        <button 
                          onClick={() => handleDeleteCinema(c.id)}
                          style={{ background: "var(--color-red)", border: "none", color: "white", padding: "4px 8px", borderRadius: "4px", cursor: "pointer", fontWeight: 600 }}>
                          Xóa
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "users" && (
          <div className="admin-content-section">
            <h3>Danh sách người dùng</h3>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Tên</th>
                  <th>Email</th>
                  <th>Vai Trò</th>
                  <th>Hành Động</th>
                </tr>
              </thead>
              <tbody>
                {loadingUsers ? (
                  <tr>
                    <td colSpan={4} className="admin-empty-state">Đang tải dữ liệu người dùng...</td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="admin-empty-state">Chưa có người dùng nào.</td>
                  </tr>
                ) : (
                  users.map((u: any) => (
                    <tr key={u.id}>
                      <td>{u.fullName}</td>
                      <td>{u.email}</td>
                      <td>
                        <span style={{ 
                          padding: "4px 8px", 
                          borderRadius: "12px", 
                          fontSize: "0.75rem", 
                          fontWeight: 600,
                          background: u.role?.toUpperCase() === "ADMIN" ? "rgba(229, 9, 20, 0.1)" : "var(--bg-body)",
                          color: u.role?.toUpperCase() === "ADMIN" ? "var(--color-red)" : "var(--text-primary)",
                          border: u.role?.toUpperCase() === "ADMIN" ? "1px solid rgba(229, 9, 20, 0.2)" : "1px solid var(--border-color)"
                        }}>
                          {u.role || "User"}
                        </span>
                      </td>
                      <td>
                        {u.role?.toUpperCase() !== "OWNER" && (
                          <button 
                            onClick={() => handleDeleteUser(u.id)}
                            style={{ background: "var(--color-red)", border: "none", color: "white", padding: "4px 8px", borderRadius: "4px", cursor: "pointer", fontWeight: 600 }}>
                            Xóa
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
};

export default OwnerDashboard;
