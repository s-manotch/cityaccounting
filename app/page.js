"use client";
import { useEffect, useMemo, useState } from "react";

const sellers = [
  { key: "soml", name: "สอมล", defaultPrice: 12 },
  { key: "jiw", name: "จิ๋ว", defaultPrice: 12 },
  { key: "jok", name: "โจ๊ก", defaultPrice: 16 },
  { key: "khanom", name: "ขนม", defaultPrice: 16 },
  { key: "roll", name: "โรล", defaultPrice: 50 },
  { key: "salad", name: "สลัด", defaultPrice: 50 },
];

const initialValues = sellers.map((seller) => ({
  key: seller.key,
  delivered: "",
  remaining: "",
  price: String(seller.defaultPrice),
}));

export default function Home() {
  const [authenticated, setAuthenticated] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [date, setDate] = useState("");
  const [formRows, setFormRows] = useState(initialValues);
  const [activeKeys, setActiveKeys] = useState(sellers.map((seller) => seller.key));
  const [priceEditing, setPriceEditing] = useState({});
  const [paymentInputs, setPaymentInputs] = useState({});
  const [paidAmounts, setPaidAmounts] = useState({});
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [entries, setEntries] = useState([]);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch("/api/auth/me");
        const data = await response.json();
        setAuthenticated(data.authenticated === true);
      } catch (error) {
        setAuthenticated(false);
      } finally {
        setAuthChecked(true);
      }
    };

    checkAuth();
  }, []);

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoginError("");

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username: loginUsername, password: loginPassword }),
      });

      const data = await response.json();
      if (response.ok && data.success) {
        setAuthenticated(true);
        setLoginError("");
      } else {
        setLoginError(data.message || "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง");
      }
    } catch (error) {
      setLoginError("เกิดข้อผิดพลาดในการเข้าสู่ระบบ โปรดลองใหม่อีกครั้ง");
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
      });
    } catch (error) {
      // ignore logout errors
    }
    setAuthenticated(false);
    setLoginUsername("");
    setLoginPassword("");
  };

  const sellerDetails = useMemo(() => {
    return sellers.map((seller) => {
      const rows = entries
        .filter((item) => item.key === seller.key && item.status === "saved")
        .sort((a, b) => a.date.localeCompare(b.date));
      const sold = rows.reduce((sum, item) => sum + item.sold, 0);
      const total = rows.reduce((sum, item) => sum + item.revenue, 0);
      const paid = paidAmounts[seller.key] || 0;
      const remaining = Math.max(0, total - paid);
      const billCount = paymentHistory.filter((item) => item.key === seller.key).length;
      return {
        ...seller,
        rows,
        sold,
        total,
        paid,
        remaining,
        billCount,
      };
    });
  }, [entries, paidAmounts, paymentHistory]);

  const overallUnpaid = useMemo(
    () => sellerDetails.reduce((sum, row) => sum + row.remaining, 0),
    [sellerDetails]
  );

  const handleInputChange = (key, field, value) => {
    setFormRows((current) =>
      current.map((row) =>
        row.key === key
          ? {
              ...row,
              [field]: value,
            }
          : row
      )
    );
  };

  const handlePaymentInput = (key, value) => {
    setPaymentInputs((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const handlePaySeller = (key) => {
    const amount = parseFloat(paymentInputs[key] || "0");
    if (!amount || amount <= 0) {
      alert("กรุณาใส่จำนวนเงินที่ต้องการจ่าย");
      return;
    }

    const sellerSummary = sellerDetails.find((row) => row.key === key);
    if (!sellerSummary || sellerSummary.remaining <= 0) {
      alert("ไม่มียอดค้างจ่ายสำหรับผู้ส่งคนนี้");
      return;
    }

    const paid = paidAmounts[key] || 0;
    const paymentValue = Math.min(amount, sellerSummary.remaining);
    if (paymentValue <= 0) {
      alert("ยอดที่ต้องจ่ายเหลือไม่พอหรือป้อนจำนวนไม่ถูกต้อง");
      return;
    }
    const nextPaid = paid + paymentValue;
    const payDate = new Date().toISOString().slice(0, 10);
    const paymentEntry = {
      id: `payment-${key}-${Date.now()}`,
      date: payDate,
      key,
      name: sellerSummary.name,
      amount: paymentValue,
    };

    setPaidAmounts((current) => ({
      ...current,
      [key]: nextPaid,
    }));
    setPaymentHistory((current) => [paymentEntry, ...current]);
    setPaymentInputs((current) => ({
      ...current,
      [key]: "",
    }));
  };

  const handleSaveSeller = (key) => {
    if (!date) {
      alert("กรุณาเลือกวันที่ก่อนบันทึก");
      return;
    }

    const row = formRows.find((item) => item.key === key);
    const delivered = Number(row.delivered || 0);
    const remaining = Number(row.remaining || 0);
    const price = Number(row.price || 0);
    const sold = Math.max(0, delivered - remaining);
    const sellerInfo = sellers.find((seller) => seller.key === key);

    const entry = {
      id: `${date}-${key}-${Math.random().toString(36).slice(2)}`,
      date,
      key,
      name: sellerInfo.name,
      delivered,
      remaining,
      sold,
      price,
      revenue: sold * price,
      paid: false,
      status: "saved",
    };

    setEntries((current) => [entry, ...current]);
    setActiveKeys((current) => current.filter((itemKey) => itemKey !== key));
    setFormRows((current) =>
      current.map((item) =>
        item.key === key
          ? {
              ...item,
              delivered: "",
              remaining: "",
              price: String(sellerInfo.defaultPrice),
            }
          : item
      )
    );
  };

  const handleSkipSeller = (key) => {
    if (!date) {
      alert("กรุณาเลือกวันที่ก่อนบันทึก");
      return;
    }

    const sellerInfo = sellers.find((seller) => seller.key === key);
    const entry = {
      id: `${date}-${key}-skip-${Math.random().toString(36).slice(2)}`,
      date,
      key,
      name: sellerInfo.name,
      delivered: 0,
      remaining: 0,
      sold: 0,
      price: 0,
      revenue: 0,
      paid: true,
      status: "skipped",
    };

    setEntries((current) => [entry, ...current]);
    setActiveKeys((current) => current.filter((itemKey) => itemKey !== key));
    setFormRows((current) =>
      current.map((item) =>
        item.key === key
          ? {
              ...item,
              delivered: "",
              remaining: "",
              price: String(sellerInfo.defaultPrice),
            }
          : item
      )
    );
  };

  const togglePaid = (id) => {
    setEntries((current) =>
      current.map((entry) =>
        entry.id === id ? { ...entry, paid: !entry.paid } : entry
      )
    );
  };

  if (!authChecked) {
    return (
      <main className="page-shell login-shell">
        <section className="card login-card">
          <div className="login-header">
            <h1>กำลังตรวจสอบสิทธิ์...</h1>
          </div>
        </section>
      </main>
    );
  }

  if (!authenticated) {
    return (
      <main className="page-shell login-shell">
        <section className="card login-card">
          <div className="login-header">
            <h1>เข้าสู่ระบบผู้ดูแล</h1>
            <p>กรุณาเข้าสู่ระบบก่อนใช้งานระบบบัญชีขนมตลาดซิตี้</p>
          </div>
          <form className="login-form" onSubmit={handleLogin}>
            <label>
              ชื่อผู้ใช้
              <input
                type="text"
                value={loginUsername}
                onChange={(event) => setLoginUsername(event.target.value)}
                autoComplete="username"
              />
            </label>
            <label>
              รหัสผ่าน
              <input
                type="password"
                value={loginPassword}
                onChange={(event) => setLoginPassword(event.target.value)}
                autoComplete="current-password"
              />
            </label>
            {loginError && <p className="login-error">{loginError}</p>}
            <button type="submit" className="primary-button">
              เข้าสู่ระบบ
            </button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="page-shell">
      <section className="hero-card">
        <div>
          <h1>รายการขนมตลาดซิตี้</h1>
        </div>
        <button type="button" className="secondary-button logout-button" onClick={handleLogout}>
          ออกจากระบบ
        </button>
      </section>

      <section className="card">
        <div className="form-grid">
          <div className="field-group date-field">
            <label htmlFor="date">วันที่</label>
            <input
              id="date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              required
            />
          </div>

          <div className="field-group full-width">
            <p className="section-title">กรอกข้อมูลผู้ส่งทีละคน</p>
          </div>

          <div className="seller-grid">
            {formRows
              .filter((row) => activeKeys.includes(row.key))
              .map((row) => {
                const seller = sellers.find((item) => item.key === row.key);
                return (
                  <div key={row.key} className="seller-card">
                  <div className="seller-header">
                    <div>
                      <h2>{seller.name}</h2>
                      <p className="seller-meta">ราคาเริ่มต้น ฿{seller.defaultPrice}</p>
                    </div>
                  </div>

                  <label>
                    ส่ง
                    <input
                      type="number"
                      min="0"
                      value={row.delivered}
                      onChange={(event) =>
                        handleInputChange(row.key, "delivered", event.target.value)
                      }
                    />
                  </label>

                  <label>
                    เหลือ
                    <input
                      type="number"
                      min="0"
                      value={row.remaining}
                      onChange={(event) =>
                        handleInputChange(row.key, "remaining", event.target.value)
                      }
                    />
                  </label>

                  <div className="price-row">
                    <span className="price-label">ราคา/ชิ้น: ฿{row.price}</span>
                    <button
                      type="button"
                      className="tertiary-button"
                      onClick={() =>
                        setPriceEditing((current) => ({
                          ...current,
                          [row.key]: !current[row.key],
                        }))
                      }
                    >
                      {priceEditing[row.key] ? "ยกเลิก" : "ปรับราคา"}
                    </button>
                  </div>
                  {priceEditing[row.key] && (
                    <label>
                      ปรับราคา/ชิ้น
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={row.price}
                        onChange={(event) =>
                          handleInputChange(row.key, "price", event.target.value)
                        }
                      />
                    </label>
                  )}

                  <div className="seller-actions">
                    <button
                      type="button"
                      className="primary-button"
                      onClick={() => handleSaveSeller(row.key)}
                    >
                      บันทึก
                    </button>
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => handleSkipSeller(row.key)}
                    >
                      หยุดวันนี้
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          {activeKeys.length === 0 && (
            <div className="empty-state-card">
              <p>บันทึกครบทุกคนสำหรับวันนี้แล้ว</p>
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  setActiveKeys(sellers.map((seller) => seller.key));
                  setFormRows(initialValues);
                }}
              >
                เริ่มบันทึกใหม่
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="card summary-card">
        <div className="section-head">
          <div>
            <p className="eyebrow">สรุปยอดตามผู้ส่ง</p>
            <h2>ยอดขายและค้างจ่าย</h2>
          </div>
          <div className="summary-pill">ค้างจ่ายรวม ฿{overallUnpaid.toFixed(2)}</div>
        </div>

        <div className="seller-detail-grid">
          {sellerDetails.map((seller) => (
            <div key={seller.key} className="seller-detail-card">
              <div className="seller-detail-header">
                <div>
                  <h2>{seller.name}</h2>
                  <p className="seller-detail-subtitle">บิลจ่าย {seller.billCount} บิล</p>
                </div>
                <div className="seller-detail-summary">
                  <div>เงินรวม ฿{seller.total.toFixed(2)}</div>
                  <div>จ่ายแล้ว ฿{seller.paid.toFixed(2)}</div>
                  <div className={seller.remaining === 0 ? "paid-label" : "debt-label"}>
                    ค้างจ่าย ฿{seller.remaining.toFixed(2)}
                  </div>
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>วันที่</th>
                      <th>ส่ง</th>
                      <th>เหลือ</th>
                      <th>เป็นเงิน</th>
                    </tr>
                  </thead>
                  <tbody>
                    {seller.rows.length > 0 ? (
                      seller.rows.map((entry) => (
                        <tr key={entry.id}>
                          <td>{entry.date}</td>
                          <td>{entry.delivered}</td>
                          <td>{entry.remaining}</td>
                          <td>฿{entry.revenue.toFixed(2)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="4" className="empty-row">
                          ยังไม่มีรายการวันนี้
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="payment-row">
                <div className="payment-input-group">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="จำนวนเงิน"
                    value={paymentInputs[seller.key] || ""}
                    onChange={(event) =>
                      handlePaymentInput(seller.key, event.target.value)
                    }
                  />
                  <button
                    type="button"
                    className="primary-button small-button"
                    onClick={() => handlePaySeller(seller.key)}
                  >
                    จ่ายเพิ่ม
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card history-card">
        <div className="section-head">
          <div>
            <p className="eyebrow">ประวัติการจ่าย</p>
            <h2>บิลเงินที่จ่าย</h2>
          </div>
          <div className="summary-pill">จำนวนบิลทั้งหมด {paymentHistory.length} บิล</div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>วันที่จ่าย</th>
                <th>ชื่อ</th>
                <th>จำนวนเงิน</th>
              </tr>
            </thead>
            <tbody>
              {paymentHistory.map((bill) => (
                <tr key={bill.id}>
                  <td>{bill.date}</td>
                  <td>{bill.name}</td>
                  <td>฿{bill.amount.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
