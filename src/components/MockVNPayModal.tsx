import { useState, useEffect } from "react";
import "../styles/payment.css";

interface MockVNPayModalProps {
  bookingId: number;
  amount: number;
  onSuccess: () => void;
  onCancel: () => void;
}

const MockVNPayModal = ({ bookingId, amount, onSuccess, onCancel }: MockVNPayModalProps) => {

  useEffect(() => {
    // 100% Realistic Webhook Polling System
    // Constantly asks the backend every 3 seconds if the payment has actually been processed.
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`http://localhost:5025/api/bookings/${bookingId}`);
        if (res.ok) {
          const data = await res.json();
          // EWallet bookings start as 'Pending' and become 'Confirmed' when the webhook fires.
          if (data && data.status === "Confirmed") {
            clearInterval(interval);
            onSuccess();
          }
        }
      } catch (err) {
        console.error("Polling error:", err);
      }
    }, 3000);

    return () => {
      clearInterval(interval);
    };
  }, [bookingId, onSuccess]);

  const qrUrl = `https://img.vietqr.io/image/sacombank-060707348774-compact2.jpg?amount=${amount}&addInfo=Ve Phim ${bookingId}&accountName=CINEX CINEMA`;

  return (
    <div className="mock-modal-overlay">
      <div className="vnpay-mock-box animate-fade-in">
        <div className="vnpay-header">
          <img src="https://sandbox.vnpayment.vn/paymentv2/images/img/logo-primary.svg" alt="VNPay" height="24" />
          <span style={{color: "white", fontWeight: 600, fontSize: "14px"}}>Cổng Thanh Toán VietQR Chuyên Nghiệp</span>
        </div>
        <div className="vnpay-body">
          <h3 style={{color: "#0055A5", marginTop: 0, fontSize: "18px"}}>Thanh toán qua Ứng dụng Ngân hàng</h3>
          <p style={{fontSize: 14, color: "#666", margin: "4px 0"}}>Nhà cung cấp: <strong>CineX Cinema</strong></p>
          <p style={{fontSize: 14, color: "#666", margin: "4px 0"}}>Số tiền: <strong style={{color: "#d32f2f", fontSize: 18}}>{new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount)}</strong></p>
          
          <div style={{background: "#f0f8ff", border: "1px dashed #0055A5", padding: 15, borderRadius: 8, margin: "20px 0", textAlign: "center"}}>
            <p style={{fontSize: 13, color: "#333", marginBottom: 10, fontWeight: 500}}>
              Vui lòng mở ứng dụng ngân hàng và quét mã QR. Hệ thống đang liên tục đồng bộ với ngân hàng để xác nhận...
            </p>
            <div style={{ background: "white", display: "inline-block", padding: "10px", borderRadius: "8px", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}>
              <img src={qrUrl} alt="Mã QR Thanh Toán" style={{ width: "200px", height: "200px", objectFit: "contain" }} />
            </div>
          </div>

          <p style={{fontSize: 14, color: "#0055a5", textAlign: "center", marginBottom: 20, fontWeight: "bold"}}>
            <i className="fa-solid fa-spinner fa-spin" style={{marginRight: 8}}></i> Đang chờ xác nhận thanh toán thực tế...
          </p>

          <div style={{display: "flex", flexDirection: "column", gap: 10}}>
            <button 
              className="vnpay-btn" 
              style={{ width: "100%", background: "#2ecc71", color: "white" }}
              onClick={async () => {
                // Developer trigger to forcefully mutate the database via the actual webhook
                try {
                  await fetch(`http://localhost:5025/api/payment/vnpay-return?vnp_TxnRef=${bookingId}&vnp_ResponseCode=00&vnp_Amount=${amount * 100}`, { mode: "no-cors" });
                } catch(e) {}
              }}
            >
              [Mô Phỏng Máy Chủ] Gửi Lệnh Chuyển Khoản Mẫu
            </button>

            <button className="vnpay-btn cancel" onClick={onCancel} style={{ width: "100%" }}>
              Trở về / Thanh toán sau
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MockVNPayModal;
