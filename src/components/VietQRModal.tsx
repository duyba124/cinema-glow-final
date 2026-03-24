import { useEffect, useRef, useState } from "react";
import axios from "axios";

interface VietQRModalProps {
  bookingId: string;
  numericId: number;
  amount: number;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function VietQRModal({ bookingId, numericId, amount, onSuccess, onCancel }: VietQRModalProps) {
  const [seconds, setSeconds] = useState(600); // 10 minutes timeout
  const timedOut = useRef(false);
  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;

  // Generate strictly authentic VietQR String
  const BANK_ID = "mbbank";
  const ACCOUNT_NO = "0707348774";
  const ACCOUNT_NAME = "DANG BA DUY";
  const transferCode = `CX${numericId}`;
  const qrUrl = `https://img.vietqr.io/image/${BANK_ID}-${ACCOUNT_NO}-print.png?amount=${amount}&addInfo=${transferCode}&accountName=${encodeURIComponent(ACCOUNT_NAME)}`;

  // Countdown timer - purely cosmetic
  useEffect(() => {
    const timer = setInterval(() => {
      setSeconds(prev => {
        if (prev <= 1) { timedOut.current = true; return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // SePay polling - stable interval, NOT dependent on seconds
  useEffect(() => {
    const poller = setInterval(async () => {
      if (timedOut.current) { clearInterval(poller); return; }
      try {
        const res = await axios.get(`http://localhost:5025/api/payment/sepay-check/${numericId}`);
        console.log("[SePay Poll]", res.data);
        if (res.data.isConfirmed) {
          clearInterval(poller);
          onSuccessRef.current();
        }
      } catch (e: any) {
        console.error("[SePay Poll Error]", e?.response?.data ?? e);
      }
    }, 5000);

    return () => clearInterval(poller);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [numericId]); // Only restart if bookingId changes

  // Format MM:SS
  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const rs = s % 60;
    return `${m}:${rs.toString().padStart(2, "0")}`;
  };

  return (
    <div style={{
      position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
      background: "rgba(0,0,0,0.8)", zIndex: 9999,
      display: "flex", alignItems: "center", justifyContent: "center",
      backdropFilter: "blur(6px)"
    }}>
      <div style={{
        background: "#ffffff",
        width: 440,
        borderRadius: 20,
        overflow: "hidden",
        boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)",
        fontFamily: "'Inter', sans-serif",
        position: "relative"
      }}>
        {/* Header */}
        <div style={{ background: "#0051a3", padding: "20px", display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ 
            width: 40, height: 40, background: "white", borderRadius: 8, 
            display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "bold", color: "#0051a3"
          }}>
            QR
          </div>
          <div style={{ flex: 1 }}>
            <h3 style={{ margin: 0, color: "white", fontSize: 18, fontWeight: 600 }}>Thanh Toán Quét Mã</h3>
            <p style={{ margin: "2px 0 0", color: "rgba(255,255,255,0.8)", fontSize: 13 }}>Hỗ trợ tất cả ứng dụng Ngân hàng</p>
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: 30 }}>
          <div style={{ textAlign: "center", marginBottom: 20 }}>
            <p style={{ margin: "0 0 5px", color: "#64748b", fontSize: 14, fontWeight: 500 }}>SỐ TIỀN THANH TOÁN</p>
            <p style={{ margin: 0, color: "#0f172a", fontSize: 32, fontWeight: 800 }}>
              {new Intl.NumberFormat("vi-VN").format(amount)} VNĐ
            </p>
          </div>

          <div style={{ 
            background: "#f8fafc", padding: 20, borderRadius: 16, 
            display: "flex", flexDirection: "column", alignItems: "center" 
          }}>
            <img 
              src={qrUrl} 
              alt="VietQR" 
              style={{ width: 240, height: "auto", borderRadius: 8, mixBlendMode: "multiply" }} 
            />
            
            <p style={{ marginTop: 20, color: "#334155", fontSize: 14, fontWeight: 500 }}>
              Nội dung chuyển khoản ghi: <strong style={{ color: "#2563eb", letterSpacing: 1 }}>{transferCode}</strong>
            </p>
          </div>

          {/* Status Tracker */}
          <div style={{ 
            marginTop: 20, padding: 15, borderRadius: 12, 
            background: "rgba(37,99,235,0.05)", border: "1px solid rgba(37,99,235,0.2)",
            display: "flex", alignItems: "center", gap: 12 
          }}>
            <div style={{ width: 20, height: 20, animation: "spin 1.5s linear infinite", borderRadius: "50%", border: "3px solid #cbd5e1", borderTopColor: "#2563eb" }} />
            <div style={{ flex: 1 }}>
              <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: "#1e293b" }}>Đang chờ nhận tiền...</p>
              <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>Giao dịch sẽ tự động xác nhận sau khi chuyển</p>
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#2563eb" }}>{formatTime(seconds)}</div>
          </div>

          {/* Fallback Cancel */}
          <button 
            onClick={onCancel}
            style={{ 
              width: "100%", marginTop: 24, padding: 14, background: "transparent", 
              border: "1px solid #cbd5e1", borderRadius: 12, color: "#64748b", fontWeight: 600,
              cursor: "pointer", transition: "all 0.2s"
            }}
            onMouseOver={e => { e.currentTarget.style.background = "#f1f5f9"; e.currentTarget.style.color = "#0f172a"; }}
            onMouseOut={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "#64748b"; }}
          >
            Hủy Giao Dịch
          </button>
        </div>
      </div>
    </div>
  );
}
