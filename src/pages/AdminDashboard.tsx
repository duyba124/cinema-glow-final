import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { Navigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchMovies, deleteMovie, createMovie } from "@/services/movieService";
import { fetchUsers, apiRegister, apiCreateAdmin, apiDeleteUser, apiPurgeInactiveUsers } from "@/services/authService";
import { fetchAllBookings, deleteBooking } from "@/services/bookingService";
import { fetchCinemas, createCinema, deleteCinema } from "@/services/cinemaService";
import apiClient from "@/lib/apiClient";
import "../styles/admin.css";

const AdminDashboard = () => {
  const { user, isLoggedIn } = useAuth();
  const [activeTab, setActiveTab] = useState("dashboard");

  // Identify user role and scope
  const userRole = user?.role?.toUpperCase() || "";
  const adminCinemaId = user?.cinemaId ?? null;
  const isOwner = userRole === "OWNER" || !adminCinemaId;  // Owner = global, or admin without cinemaId
  const isCinemaAdmin = userRole === "ADMIN" && !!adminCinemaId;  // Cinema-scoped admin
  const [showAddMovie, setShowAddMovie] = useState(false);
  const [movieForm, setMovieForm] = useState({
    title: "", poster: "", duration: 120, rating: 8.0, country: "VN",
    cast: "", description: "", trailerUrl: "", releaseDate: new Date().toISOString().split("T")[0], ageRating: "T18"
  });

  const [showAddUser, setShowAddUser] = useState(false);
  const [userForm, setUserForm] = useState({
    fullName: "", email: "", password: "", phoneNumber: "", role: "User"
  });

  const [showAddCinema, setShowAddCinema] = useState(false);
  const [cinemaForm, setCinemaForm] = useState({
    name: "", city: "", address: "", phone: "", brand: "", rating: 0
  });

  const { data: movies = [], isLoading: loadingMovies } = useQuery({
    queryKey: ["adminMovies"],
    queryFn: fetchMovies,
  });

  const { data: users = [], isLoading: loadingUsers } = useQuery({
    queryKey: ["adminUsers"],
    queryFn: fetchUsers,
  });

  const { data: cinemas = [], isLoading: loadingCinemas } = useQuery({
    queryKey: ["adminCinemas"],
    queryFn: fetchCinemas,
  });

  const { data: allBookings = [], isLoading: loadingBookings } = useQuery({
    queryKey: ["adminBookings"],
    queryFn: fetchAllBookings,
  });
  
  // Fetch cinema info for cinema admin to get reliable cinema name for filtering
  const { data: adminCinemaInfo = null } = useQuery({
    queryKey: ["adminCinemaInfo", adminCinemaId],
    queryFn: async () => {
      if (!isCinemaAdmin || !adminCinemaId) return null;
      try {
        const { data } = await apiClient.get(`/cinemas/${adminCinemaId}`);
        return data;
      } catch (e) {
        console.warn("Could not fetch cinema info for admin");
        return null;
      }
    },
    enabled: isCinemaAdmin && !!adminCinemaId,
  });

  // Determine the cinema name to filter by
  const adminCinemaNameForBookings = isCinemaAdmin 
    ? (adminCinemaInfo?.name || adminCinemaInfo?.cinemaName || null)
    : null;
  
  // Cinema-scoped admins ONLY see bookings for their cinema
  // Owners see all bookings
  const bookings = isCinemaAdmin && adminCinemaNameForBookings
    ? allBookings.filter((b: any) => b.cinemaName === adminCinemaNameForBookings)
    : isOwner ? allBookings
    : [];
  
  console.log("Is owner:", isOwner);
  console.log("Is cinema admin:", isCinemaAdmin);
  console.log("Admin cinema name filter:", adminCinemaNameForBookings);
  console.log("Total bookings available:", allBookings.length);
  console.log("Filtered bookings for admin:", bookings.length);

  const { data: allCinemaRevenue = [], isLoading: loadingRevenue } = useQuery({
    queryKey: ["adminCinemaRevenue"],
    queryFn: async () => {
      const { data } = await apiClient.get("/admin/cinema-revenue");
      return data;
    },
  });
  const cinemaRevenue = isCinemaAdmin
    ? allCinemaRevenue.filter((c: any) => c.cinemaId === adminCinemaId)
    : allCinemaRevenue;

  const nowShowingCount = movies.filter((m) => m.isNowShowing).length;

  // Sum finalAmount for all confirmed/paid bookings (actual ticket revenue)
  const totalRevenueNumber = bookings
    .filter((b) => b.status === "Confirmed" || b.status === "Completed" || b.paymentStatus === "Paid")
    .reduce((sum, b) => sum + (b.finalAmount || 0), 0);
  const totalRevenue = totalRevenueNumber > 0 ? `${totalRevenueNumber.toLocaleString()} ₫` : "0 ₫";

  // Calculate total tickets booked in this cinema (count seats from confirmed/paid bookings)
  const totalTicketsBooked = bookings
    .filter((b) => b.status === "Confirmed" || b.status === "Completed" || b.paymentStatus === "Paid")
    .reduce((sum, b) => {
      if (!b.seats) return sum;
      // Split seats string by ", " and count them
      const seatCount = b.seats.split(",").length;
      return sum + seatCount;
    }, 0);

  const queryClient = useQueryClient();

  const handleDeleteMovie = async (id: number) => {
    if (!window.confirm("Bạn có chắc muốn xóa phim này?")) return;
    try {
      await deleteMovie(id);
      queryClient.invalidateQueries({ queryKey: ["adminMovies"] });
      alert("Xóa phim thành công!");
    } catch (e) {
      alert("Xóa phim thất bại.");
    }
  };

  const handleMovieChange = (e: any) => setMovieForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  
  const submitCreateMovie = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createMovie({
        ...movieForm,
        duration: movieForm.duration.toString() as any,
        cast: movieForm.cast as any,
        heroImage: movieForm.poster,
        isNowShowing: true,
        isComingSoon: false,
        releaseDate: new Date(movieForm.releaseDate).toISOString()
      });
      queryClient.invalidateQueries({ queryKey: ["adminMovies"] });
      alert("Thêm phim thành công!");
      setShowAddMovie(false);
      setMovieForm({ title: "", poster: "", duration: 120, rating: 8.0, country: "VN", cast: "", description: "", trailerUrl: "", releaseDate: new Date().toISOString().split("T")[0], ageRating: "T18" });
    } catch(e) {
      alert("Thêm phim thất bại.");
    }
  };

  const handleUserChange = (e: any) => setUserForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  
  const submitCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (userForm.role === "Admin") {
        await apiCreateAdmin({ fullName: userForm.fullName, email: userForm.email, password: userForm.password, phoneNumber: userForm.phoneNumber });
      } else {
        await apiRegister({ fullName: userForm.fullName, email: userForm.email, password: userForm.password, phoneNumber: userForm.phoneNumber });
      }
      queryClient.invalidateQueries({ queryKey: ["adminUsers"] });
      alert("Thêm người dùng thành công!");
      setShowAddUser(false);
      setUserForm({ fullName: "", email: "", password: "", phoneNumber: "", role: "User" });
    } catch(e) {
      alert("Thêm người dùng thất bại. Email có thể đã tồn tại.");
    }
  };

  const handleDeleteUser = async (id: number) => {
    if (!window.confirm("CẢNH BÁO: Xóa người dùng sẽ xóa TẤT CẢ lịch sử đặt vé, thanh toán và đánh giá của họ. Bạn có chắc chắn?")) return;
    try {
      await apiDeleteUser(id);
      queryClient.invalidateQueries({ queryKey: ["adminUsers"] });
      alert("Xóa người dùng thành công!");
    } catch (e) {
      alert("Xóa người dùng thất bại.");
    }
  };

  const handlePurgeInactive = async () => {
    if (!window.confirm("Hệ thống sẽ quét và xóa HIỆN TẠI tất cả các tài khoản (trừ Admin/Owner) không hoạt động (lập >30 ngày và không có giao dịch trong 30 ngày). Tiếp tục?")) return;
    try {
      const res = await apiPurgeInactiveUsers();
      queryClient.invalidateQueries({ queryKey: ["adminUsers"] });
      alert(res.message || "Đã dọn dẹp xong.");
    } catch (e) {
      alert("Dọn dẹp tài khoản thất bại.");
    }
  };

  const handleCinemaChange = (e: any) => setCinemaForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const submitCreateCinema = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createCinema(cinemaForm);
      queryClient.invalidateQueries({ queryKey: ["adminCinemas"] });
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
      await deleteCinema(id);
      queryClient.invalidateQueries({ queryKey: ["adminCinemas"] });
      alert("Xóa rạp chiếu thành công!");
    } catch (e) {
      alert("Xóa rạp chiếu thất bại.");
    }
  };

  const handleDeleteBooking = async (id: number) => {
    if (!window.confirm("Bạn có chắc muốn hủy vé này? (Việc này sẽ ngay lập tức giải phóng ghế trống cho người khác)")) return;
    try {
      await deleteBooking(id);
      queryClient.invalidateQueries({ queryKey: ["adminBookings"] });
      alert("Hủy vé thành công, ghế đã được giải phóng!");
    } catch (e) {
      alert("Hủy vé thất bại.");
    }
  };

  // Protect route - Only Owner and Admin can access
  if (!isLoggedIn || !user || (userRole !== "OWNER" && userRole !== "ADMIN")) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="admin-container">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-header">
          <h2>{isOwner ? "Chủ Sở Hữu Hệ Thống" : isCinemaAdmin ? "Quản Trị Rạp" : "Quản Trị"}</h2>
          {isCinemaAdmin && (
            <p style={{ margin: "4px 0 0", fontSize: 12, color: "rgba(255,255,255,0.6)" }}>
              🏪 Rạp #{adminCinemaId}
            </p>
          )}
        </div>
        <nav className="admin-nav">
          <button
            className={`admin-nav-item ${activeTab === "dashboard" ? "active" : ""}`}
            onClick={() => setActiveTab("dashboard")}
          >
            Tổng quan
          </button>
          {/* Movie management available to ALL admins */}
          <button
            className={`admin-nav-item ${activeTab === "movies" ? "active" : ""}`}
            onClick={() => setActiveTab("movies")}
          >
            Quản lý phim
          </button>
          <button
            className={`admin-nav-item ${activeTab === "bookings" ? "active" : ""}`}
            onClick={() => setActiveTab("bookings")}
          >
            Quản lý vé
          </button>
          <button
            className={`admin-nav-item ${activeTab === "revenue" ? "active" : ""}`}
            onClick={() => setActiveTab("revenue")}
          >
            Doanh thu rạp
          </button>
          {isOwner && (
            <>
              <button
                className={`admin-nav-item ${activeTab === "cinemas" ? "active" : ""}`}
                onClick={() => setActiveTab("cinemas")}
              >
                Quản lý rạp chiếu
              </button>
              <button
                className={`admin-nav-item ${activeTab === "users" ? "active" : ""}`}
                onClick={() => setActiveTab("users")}
              >
                Quản lý người dùng
              </button>
            </>
          )}
        </nav>
      </aside>

      <main className="admin-main">
        <div className="admin-header">
          <h1>{activeTab === "dashboard" ? "Tổng quan" : activeTab === "movies" ? "Quản lý phim" : activeTab === "bookings" ? "Quản lý vé" : activeTab === "revenue" ? "Doanh thu rạp" : activeTab === "cinemas" ? "Quản lý rạp chiếu" : "Quản lý người dùng"}</h1>
        </div>

        {activeTab === "dashboard" && (
          <>
            <div className="admin-stats">
              <div className="stat-card">
                <p className="stat-card-title">Tổng Vé</p>
                <p className="stat-card-value">{loadingBookings ? "..." : totalTicketsBooked}</p>
              </div>
              <div className="stat-card">
                <p className="stat-card-title">Phim Đang Chiếu</p>
                <p className="stat-card-value">{loadingMovies ? "..." : nowShowingCount}</p>
              </div>
              <div className="stat-card">
                <p className="stat-card-title">Tổng Doanh Thu</p>
                <p className="stat-card-value" style={{ fontSize: totalRevenueNumber > 999999999 ? "1.5rem" : "2rem" }}>
                  {loadingBookings ? "..." : totalRevenue}
                </p>
              </div>
            </div>

            <div className="admin-content-section">
              <h3>Hoạt động gần đây</h3>
              {loadingBookings ? (
                <div className="admin-empty-state"><p>Đang tải dữ liệu...</p></div>
              ) : bookings.length === 0 ? (
                <div className="admin-empty-state"><p>Chưa có dữ liệu hoạt động gần đây.</p></div>
              ) : (
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Mã Vé</th>
                      <th>Người Dùng</th>
                      <th>Phim</th>
                      {!isCinemaAdmin && <th>Rạp</th>}
                      <th>Doanh Thu</th>
                      <th>Trạng Thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.slice(0, 10).map((b: any, i) => (
                      <tr key={i}>
                        <td>{b.bookingCode}</td>
                        <td>{b.userName || "N/A"}</td>
                        <td>{b.movieName}</td>
                        {!isCinemaAdmin && <td>{b.cinemaName}</td>}
                        <td>{b.finalAmount?.toLocaleString()} ₫</td>
                        <td>
                          <span style={{
                            padding: "4px 8px",
                            borderRadius: "4px",
                            background: b.status === "Confirmed" || b.status === "Completed" ? "rgba(34, 197, 94, 0.2)" : b.status === "Pending" ? "rgba(59, 130, 246, 0.2)" : "rgba(239, 68, 68, 0.2)",
                            color: b.status === "Confirmed" || b.status === "Completed" ? "#22c55e" : b.status === "Pending" ? "#3b82f6" : "#ef4444"
                          }}>
                            {b.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}

        {activeTab === "movies" && (
          <div className="admin-content-section">
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1rem" }}>
              <h3>Danh sách phim</h3>
              <button onClick={() => setShowAddMovie(!showAddMovie)} className="btn-login" style={{ padding: "0.5rem 1rem", height: "auto" }}>
                {showAddMovie ? "Đóng" : "+ Thêm Phim"}
              </button>
            </div>

            {showAddMovie && (
              <form onSubmit={submitCreateMovie} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 15, marginBottom: 20, padding: 20, background: "rgba(0,0,0,0.3)", borderRadius: "var(--radius-md)", border: "1px solid var(--border-color)" }}>
                <input type="text" name="title" value={movieForm.title} onChange={handleMovieChange} required placeholder="Tên Phim" className="form-input" style={{ background: "rgba(0,0,0,0.5)" }} />
                <input type="text" name="poster" value={movieForm.poster} onChange={handleMovieChange} required placeholder="URL Poster Hình Ảnh" className="form-input" style={{ background: "rgba(0,0,0,0.5)" }} />
                <input type="number" name="duration" value={movieForm.duration} onChange={handleMovieChange} required placeholder="Thời Lượng (Phút)" className="form-input" style={{ background: "rgba(0,0,0,0.5)" }} />
                <input type="text" name="country" value={movieForm.country} onChange={handleMovieChange} required placeholder="Quốc Gia" className="form-input" style={{ background: "rgba(0,0,0,0.5)" }} />
                <input type="text" name="trailerUrl" value={movieForm.trailerUrl} onChange={handleMovieChange} placeholder="Trailer URL (YouTube Embed)" className="form-input" style={{ background: "rgba(0,0,0,0.5)" }} />
                <input type="date" name="releaseDate" value={movieForm.releaseDate} onChange={handleMovieChange} required className="form-input" style={{ background: "rgba(0,0,0,0.5)" }} />
                <textarea name="description" value={movieForm.description} onChange={handleMovieChange} required placeholder="Mô tả phim chi tiết..." className="form-input" style={{ background: "rgba(0,0,0,0.5)", gridColumn: "span 2", minHeight: 80, resize: "vertical" }} />
                <button type="submit" className="btn-login" style={{ gridColumn: "span 2" }}>Thêm Phim Vào Cơ Sở Dữ Liệu</button>
              </form>
            )}
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Tên Phim</th>
                  <th>Trạng Thái</th>
                  <th>Hành Động</th>
                </tr>
              </thead>
              <tbody>
                {loadingMovies ? (
                  <tr>
                    <td colSpan={4} className="admin-empty-state">Đang tải dữ liệu phim...</td>
                  </tr>
                ) : movies.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="admin-empty-state">Chưa có phim nào.</td>
                  </tr>
                ) : (
                  movies.map((movie) => (
                    <tr key={movie.id}>
                      <td>{movie.id}</td>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <img src={movie.poster} alt={movie.title} style={{ width: "40px", height: "60px", objectFit: "cover", borderRadius: "4px" }} />
                          <span>{movie.title}</span>
                        </div>
                      </td>
                      <td>{movie.isNowShowing ? "Đang Chiếu" : movie.isComingSoon ? "Sắp Chiếu" : "Khác"}</td>
                      <td>
                        <button 
                          onClick={() => handleDeleteMovie(movie.id)}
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

        {activeTab === "cinemas" && (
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
                ) : cinemas.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="admin-empty-state">Chưa có rạp chiếu nào.</td>
                  </tr>
                ) : (
                  cinemas.map((c: any) => (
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
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1rem", alignItems: "center" }}>
              <h3>Danh sách người dùng</h3>
              <div style={{ display: "flex", gap: "10px" }}>
                {isOwner && (
                  <>
                    <button onClick={handlePurgeInactive} className="btn-login cancel" style={{ padding: "0.5rem 1rem", height: "auto", background: "rgba(229, 9, 20, 0.2)", border: "1px solid rgba(229, 9, 20, 0.5)", color: "var(--color-red)" }}>
                      <i className="fa-solid fa-broom"></i> Dọn dẹp T/K Không Hoạt Động (30 Ngày)
                    </button>
                    <button onClick={() => setShowAddUser(!showAddUser)} className="btn-login" style={{ padding: "0.5rem 1rem", height: "auto" }}>
                      {showAddUser ? "Đóng" : "+ Thêm Người Dùng"}
                    </button>
                  </>
                )}
              </div>
            </div>

            {showAddUser && (
              <form onSubmit={submitCreateUser} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 15, marginBottom: 20, padding: 20, background: "rgba(0,0,0,0.3)", borderRadius: "var(--radius-md)", border: "1px solid var(--border-color)" }}>
                <input type="text" name="fullName" value={userForm.fullName} onChange={handleUserChange} required placeholder="Họ và Tên" className="form-input" style={{ background: "rgba(0,0,0,0.5)" }} />
                <input type="email" name="email" value={userForm.email} onChange={handleUserChange} required placeholder="Email" className="form-input" style={{ background: "rgba(0,0,0,0.5)" }} />
                <input type="password" name="password" value={userForm.password} onChange={handleUserChange} required placeholder="Mật Khẩu" className="form-input" style={{ background: "rgba(0,0,0,0.5)" }} />
                <input type="tel" name="phoneNumber" value={userForm.phoneNumber} onChange={handleUserChange} placeholder="Số Điện Thoại" className="form-input" style={{ background: "rgba(0,0,0,0.5)" }} />
                <select name="role" value={userForm.role} onChange={handleUserChange} className="form-input" style={{ background: "rgba(0,0,0,0.5)", gridColumn: "span 2", height: 45, color: "white" }}>
                  <option value="User">Người Dùng (User)</option>
                  {isOwner && <option value="Admin">Quản Trị Viên (Admin)</option>}
                  {isOwner && <option value="Owner">Chủ Sở Hữu (Owner)</option>}
                </select>
                <button type="submit" className="btn-login" style={{ gridColumn: "span 2" }}>Xác Nhận Đăng Ký Người Dùng</button>
              </form>
            )}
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
                  users.map((u) => (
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
                        <div style={{ display: "flex", gap: "8px" }}>
                          <button style={{ background: "transparent", border: "1px solid var(--border-color)", color: "var(--text-primary)", padding: "4px 8px", borderRadius: "4px", cursor: "pointer" }}>Sửa</button>
                          {u.role?.toUpperCase() !== "OWNER" && (
                            <button 
                              onClick={() => handleDeleteUser(u.id)}
                              style={{ background: "var(--color-red)", border: "none", color: "white", padding: "4px 8px", borderRadius: "4px", cursor: "pointer", fontWeight: 600 }}>
                              Xóa
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "bookings" && (
          <div className="admin-content-section">
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1rem" }}>
              <h3>Danh sách vé</h3>
            </div>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Mã Vé</th>
                  <th>Người Dùng</th>
                  <th>Phim</th>
                  <th>Ghế</th>
                  <th>Tổng Tiền</th>
                  <th>Trạng Thái</th>
                  <th>Hành Động</th>
                </tr>
              </thead>
              <tbody>
                {loadingBookings ? (
                  <tr>
                    <td colSpan={7} className="admin-empty-state">Đang tải dữ liệu vé...</td>
                  </tr>
                ) : bookings.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="admin-empty-state">Chưa có vé nào.</td>
                  </tr>
                ) : (
                  bookings.map((b: any) => (
                    <tr key={b.id}>
                      <td style={{ fontWeight: "bold" }}>{b.bookingCode}</td>
                      <td>{b.userName || "N/A"}</td>
                      <td>{b.movieName}</td>
                      <td>{b.seats}</td>
                      <td style={{ color: "var(--color-primary)", fontWeight: "bold" }}>{b.finalAmount?.toLocaleString()} ₫</td>
                      <td>
                        <span style={{
                          padding: "4px 8px", borderRadius: "12px", fontSize: "0.75rem", fontWeight: 600,
                          background: b.status === "Confirmed" || b.status === "Completed" ? "rgba(46, 204, 113, 0.1)" : "rgba(229, 9, 20, 0.1)",
                          color: b.status === "Confirmed" || b.status === "Completed" ? "#2ecc71" : "var(--color-red)",
                          border: b.status === "Confirmed" || b.status === "Completed" ? "1px solid rgba(46, 204, 113, 0.2)" : "1px solid rgba(229, 9, 20, 0.2)"
                        }}>
                          {b.status}
                        </span>
                      </td>
                      <td>
                        <button 
                          onClick={() => handleDeleteBooking(b.id)}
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

        {activeTab === "revenue" && (
          <div className="admin-content-section">
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1rem" }}>
              <h3>Doanh Thu Theo Rạp (Đối Tác)</h3>
            </div>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Mã Rạp</th>
                  <th>Tên Rạp Chiếu</th>
                  <th>Tổng Doanh Thu</th>
                  <th>Hành Động</th>
                </tr>
              </thead>
              <tbody>
                {loadingRevenue ? (
                  <tr>
                    <td colSpan={4} className="admin-empty-state">Đang tải dữ liệu doanh thu...</td>
                  </tr>
                ) : cinemaRevenue.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="admin-empty-state">Chưa có dữ liệu doanh thu chia sẻ.</td>
                  </tr>
                ) : (
                  cinemaRevenue.map((r: any) => (
                    <tr key={r.cinemaId}>
                      <td style={{ fontWeight: "bold" }}>#{r.cinemaId}</td>
                      <td>{r.cinemaName}</td>
                      <td style={{ color: "var(--color-primary)", fontWeight: "bold", fontSize: "1.1rem" }}>
                        {r.totalRevenue.toLocaleString()} ₫
                      </td>
                      <td>
                        <button 
                          onClick={() => {
                            const cut = (r.totalRevenue * 0.15).toLocaleString();
                            alert(`Thành công! Bạn đã thu ${cut} ₫ (15% hoa hồng) từ rạp ${r.cinemaName}. Tiền đã được tích hợp vào ví hệ thống Admin.`);
                          }}
                          style={{ background: "var(--color-primary)", border: "none", color: "white", padding: "8px 12px", borderRadius: "4px", cursor: "pointer", fontWeight: 600 }}>
                          Thu 15% Hoa Hồng
                        </button>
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

export default AdminDashboard;
