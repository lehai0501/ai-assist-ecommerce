"use client";

import {useState} from "react";
import type {FormEvent} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Boxes,
  BrainCircuit,
  LockKeyhole,
  LogOut,
  RotateCw,
  Save,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";

import {DEFAULT_ADVISOR_SETTINGS, type AdvisorSettings} from "@/lib/advisor-types";
import type {Product} from "@/lib/types";
import {AdminProductCreator} from "./admin-product-creator";

export type AdvisorStatus = {
  mode: "local" | "core";
  economicsCoverage: {coveredProducts: number; totalProducts: number} | null;
};

type AdminContentStudioProps = {
  products: Product[];
  initialAuthenticated: boolean;
  initialAdvisorSettings: AdvisorSettings;
  initialAdvisorStatus: AdvisorStatus | null;
};

export function AdminContentStudio({products, initialAuthenticated, initialAdvisorSettings, initialAdvisorStatus}: AdminContentStudioProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [advisorSettings, setAdvisorSettings] = useState<AdvisorSettings>(initialAdvisorSettings || DEFAULT_ADVISOR_SETTINGS);
  const [advisorStatus, setAdvisorStatus] = useState<AdvisorStatus | null>(initialAdvisorStatus);
  const [advisorLoading, setAdvisorLoading] = useState(false);
  const [advisorSaving, setAdvisorSaving] = useState(false);
  const [advisorError, setAdvisorError] = useState("");
  const [advisorNotice, setAdvisorNotice] = useState("");

  async function loadAdvisorSettings() {
    setAdvisorLoading(true);
    setAdvisorError("");
    try {
      const response = await fetch("/api/admin/advisor-settings", {cache: "no-store", signal: AbortSignal.timeout(12_000)});
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.errorCode || "ADVISOR_SETTINGS_UNAVAILABLE");
      setAdvisorSettings(payload.settings);
      setAdvisorStatus(payload.status);
    } catch {
      setAdvisorError("Không tải được chính sách tư vấn. Chatbot vẫn dùng cấu hình an toàn mặc định.");
    } finally {
      setAdvisorLoading(false);
    }
  }

  async function login(event: FormEvent) {
    event.preventDefault();
    setLoginError("");
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({email, password}),
    });
    if (!response.ok) return setLoginError("Sai tài khoản hoặc mật khẩu admin.");
    setAuthenticated(true);
    setPassword("");
    await loadAdvisorSettings();
  }

  async function logout() {
    await fetch("/api/admin/logout", {method: "POST"});
    setAuthenticated(false);
  }

  async function saveAdvisor(event: FormEvent) {
    event.preventDefault();
    setAdvisorSaving(true);
    setAdvisorError("");
    setAdvisorNotice("");
    try {
      const response = await fetch("/api/admin/advisor-settings", {
        method: "PUT",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({settings: advisorSettings}),
        signal: AbortSignal.timeout(12_000),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.errorCode || "ADVISOR_SETTINGS_SAVE_FAILED");
      setAdvisorSettings(payload.settings);
      setAdvisorStatus(payload.status);
      setAdvisorNotice("Đã áp dụng cho các cuộc tư vấn mới.");
    } catch {
      setAdvisorError("Không lưu được cấu hình. Vui lòng thử lại.");
    } finally {
      setAdvisorSaving(false);
    }
  }

  if (!authenticated) {
    return <main className="admin-login"><section><span className="admin-lock"><LockKeyhole size={24} /></span><p>Shop Premium Admin</p><h1>Đăng nhập quản trị</h1><p>Content Studio và chính sách tư vấn chỉ dành cho người bán, không xuất hiện trên storefront khách hàng.</p><form onSubmit={login}><label><span>Email admin</span><input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label><label><span>Mật khẩu</span><input required type="password" value={password} onChange={(event) => setPassword(event.target.value)} /></label>{loginError ? <small className="admin-error">{loginError}</small> : null}<button type="submit"><ShieldCheck size={17} />Đăng nhập</button></form><small className="admin-demo-hint">Thông tin đăng nhập được cấu hình riêng trên máy chủ demo.</small><Link href="/"><ArrowLeft size={16} />Về cửa hàng</Link></section></main>;
  }

  const coverage = advisorStatus?.economicsCoverage;
  return <main className="admin-studio">
    <header><div><span className="admin-lock"><Sparkles size={22} /></span><div><p>Shop Premium Admin</p><h1>AI Sales Workspace</h1></div></div><nav><Link href="/"><ArrowLeft size={16} />Cửa hàng</Link><button type="button" onClick={() => void logout()}><LogOut size={16} />Đăng xuất</button></nav></header>

    <AdminProductCreator products={products} />

    <section className="admin-advisor" aria-labelledby="advisor-title">
      <header><span><BrainCircuit size={22} /></span><div><h2 id="advisor-title">Chính sách tư vấn sản phẩm</h2><p>AI luôn lọc theo nhu cầu, ngân sách và tồn kho trước; admin chỉ điều chỉnh cách xếp hạng các lựa chọn hợp lệ.</p></div><em>{advisorStatus?.mode === "core" ? "Core API" : "Cấu hình local"}</em></header>
      <form onSubmit={saveAdvisor}>
        <div className="admin-advisor-grid">
          <label><span>Chiến lược xếp hạng</span><select disabled={advisorLoading} value={advisorSettings.strategy} onChange={(event) => setAdvisorSettings((current) => ({...current, strategy: event.target.value as AdvisorSettings["strategy"]}))}><option value="customer_fit">Phù hợp khách hàng</option><option value="balanced">Cân bằng phù hợp và hiệu quả</option><option value="profit">Ưu tiên lợi nhuận khi đủ dữ liệu</option></select><small>Không dùng lợi nhuận nếu sản phẩm thiếu giá vốn hoặc phí.</small></label>
          <label><span>Ưu tiên tồn kho</span><select disabled={advisorLoading} value={advisorSettings.stockPreference} onChange={(event) => setAdvisorSettings((current) => ({...current, stockPreference: event.target.value as AdvisorSettings["stockPreference"]}))}><option value="neutral">Chỉ cần đủ điều kiện</option><option value="high_stock">Ưu tiên sản phẩm tồn nhiều</option></select><small>Sản phẩm hết hàng luôn bị loại dù chọn chế độ nào.</small></label>
          <label><span>Tồn kho tối thiểu</span><input disabled={advisorLoading} type="number" min={0} max={10_000} value={advisorSettings.minimumStock} onChange={(event) => setAdvisorSettings((current) => ({...current, minimumStock: Number(event.target.value)}))} /><small>Chỉ áp dụng khi backend trả số lượng tồn kho.</small></label>
          <label><span>Mức nâng gói tối đa</span><input disabled={advisorLoading || !advisorSettings.allowUpsell} type="number" min={0} max={100} value={advisorSettings.maxUpsellPercent} onChange={(event) => setAdvisorSettings((current) => ({...current, maxUpsellPercent: Number(event.target.value)}))} /><small>Phần trăm chênh tối đa so với lựa chọn cơ bản.</small></label>
          <label><span>Số gợi ý tối đa</span><select disabled={advisorLoading} value={advisorSettings.maxRecommendations} onChange={(event) => setAdvisorSettings((current) => ({...current, maxRecommendations: Number(event.target.value)}))}><option value={1}>1 sản phẩm</option><option value={2}>2 sản phẩm</option><option value={3}>3 sản phẩm</option></select><small>Giữ danh sách ngắn để khách dễ so sánh.</small></label>
          <div className="admin-advisor-switches">
            <label><input type="checkbox" checked={advisorSettings.requireKnownStock} onChange={(event) => setAdvisorSettings((current) => ({...current, requireKnownStock: event.target.checked}))} /><span><Boxes size={17} /><b>Chỉ tư vấn khi biết tồn kho</b><small>Loại sản phẩm chưa đồng bộ số lượng.</small></span></label>
            <label><input type="checkbox" checked={advisorSettings.allowUpsell} onChange={(event) => setAdvisorSettings((current) => ({...current, allowUpsell: event.target.checked}))} /><span><TrendingUp size={17} /><b>Cho phép đề xuất nâng gói</b><small>Khách luôn thấy phần tiền chênh và quyền lợi thêm.</small></span></label>
          </div>
        </div>
        <footer><p><ShieldCheck size={17} />Giá vốn, phí và lợi nhuận chỉ được xử lý ở backend, không gửi xuống giao diện khách.{coverage ? ` Demo đã có dữ liệu chi phí cho ${coverage.coveredProducts}/${coverage.totalProducts} sản phẩm.` : ""}</p><button className="admin-primary" type="submit" disabled={advisorLoading || advisorSaving}>{advisorSaving ? <RotateCw size={17} /> : <Save size={17} />}{advisorSaving ? "Đang lưu..." : "Lưu chính sách"}</button></footer>
        {advisorError ? <p className="admin-error" role="alert">{advisorError}</p> : null}{advisorNotice ? <p className="admin-success" role="status">{advisorNotice}</p> : null}
      </form>
    </section>

  </main>;
}


