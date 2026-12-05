"use client";

import {useEffect, useState} from "react";
import type {FormEvent} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Boxes,
  BrainCircuit,
  Check,
  FileText,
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

type Draft = {
  title: string;
  marketingCopy: string;
  shortDescription: string;
  keyBenefits: string[];
  callToAction: string;
};

type DraftValidation = {passed: boolean; changedKeys: string[]; warnings: string[]};
type DraftStatus = "draft" | "approved" | "rejected";
type SavedDraft = {
  id: string;
  productId: string;
  productName: string;
  channel: string;
  tone: string;
  length: string;
  keywords: string;
  raw: string;
  draft: Draft;
  lockedFacts: Record<string, string | number | null>;
  validation: DraftValidation;
  status: DraftStatus;
  provider?: string;
  model?: string;
  updatedAt: string;
};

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
  const [productId, setProductId] = useState(products[0]?.id || "");
  const [channel, setChannel] = useState("website");
  const [tone, setTone] = useState("than-thien");
  const [length, setLength] = useState("trung-binh");
  const [keywords, setKeywords] = useState("");
  const [raw, setRaw] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [lockedFacts, setLockedFacts] = useState<Record<string, string | number | null> | null>(null);
  const [draftValidation, setDraftValidation] = useState<DraftValidation | null>(null);
  const [draftStatus, setDraftStatus] = useState<DraftStatus>("draft");
  const [draftId, setDraftId] = useState("");
  const [, setSavedDrafts] = useState<SavedDraft[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState("");
  const [error, setError] = useState("");
  const [advisorSettings, setAdvisorSettings] = useState<AdvisorSettings>(initialAdvisorSettings || DEFAULT_ADVISOR_SETTINGS);
  const [advisorStatus, setAdvisorStatus] = useState<AdvisorStatus | null>(initialAdvisorStatus);
  const [advisorLoading, setAdvisorLoading] = useState(false);
  const [advisorSaving, setAdvisorSaving] = useState(false);
  const [advisorError, setAdvisorError] = useState("");
  const [advisorNotice, setAdvisorNotice] = useState("");

  useEffect(() => {
    if (!authenticated) return;
    let cancelled = false;
    void fetch("/api/admin/content/drafts", {cache: "no-store", signal: AbortSignal.timeout(12_000)})
      .then((response) => response.json().then((payload) => ({response, payload})))
      .then(({response, payload}) => {
        if (cancelled || !response.ok || !payload.success) return;
        const records = Array.isArray(payload.drafts) ? payload.drafts as SavedDraft[] : [];
        setSavedDrafts(records);
        const latest = records[0];
        if (!latest) return;
        setDraftId(latest.id);
        setProductId(latest.productId);
        setChannel(latest.channel);
        setTone(latest.tone);
        setLength(latest.length);
        setKeywords(latest.keywords);
        setRaw(latest.raw);
        setDraft(latest.draft);
        setLockedFacts(latest.lockedFacts);
        setDraftValidation(latest.validation);
        setDraftStatus(latest.status);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [authenticated]);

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
    setDraft(null);
    setDraftValidation(null);
    setDraftStatus("draft");
    setDraftId("");
    setSavedDrafts([]);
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

  async function generate(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setLoadingStep("Đang gửi yêu cầu tới AI…");
    setError("");
    try {
      const response = await fetch("/api/generate-content", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({productId, channel, tone, length, keywords, raw}),
        signal: AbortSignal.timeout(120_000),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.errorCode || "CONTENT_GENERATION_FAILED");
      setLoadingStep("Đang lưu bản nháp và kiểm tra dữ kiện…");
      setDraft(payload.draft);
      setLockedFacts(payload.lockedFacts);
      const validation = payload.validation || payload.factCheck || {passed: true, changedKeys: [], warnings: []};
      setDraftValidation(validation);
      setDraftStatus("draft");
      const saveResponse = await fetch("/api/admin/content/drafts", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({productId, productName: products.find((item) => item.id === productId)?.name || productId, channel, tone, length, keywords, raw, draft: payload.draft, lockedFacts: payload.lockedFacts, validation, provider: payload.provider, model: payload.model}),
        signal: AbortSignal.timeout(12_000),
      });
      const saved = await saveResponse.json();
      if (saveResponse.ok && saved.success) {
        setDraftId(saved.draft.id);
        setSavedDrafts((current) => [saved.draft, ...current.filter((item) => item.id !== saved.draft.id)]);
      }
    } catch (reason) {
      setError(reason instanceof Error && reason.name === "TimeoutError" ? "AI phản hồi lâu hơn dự kiến. Bản nháp chưa được tạo, hãy thử lại." : reason instanceof Error && reason.message === "KEYWORDS_REQUIRED" ? "Nhập ít nhất một từ khóa." : "Không thể tạo bản nháp. Vui lòng thử lại.");
    } finally {
      setLoading(false);
      setLoadingStep("");
    }
  }

  async function changeDraftStatus(status: DraftStatus) {
    if (!draftId) return;
    const response = await fetch("/api/admin/content/drafts", {method: "PUT", headers: {"Content-Type": "application/json"}, body: JSON.stringify({id: draftId, status})});
    const payload = await response.json();
    if (!response.ok || !payload.success) {
      setError("Không lưu được trạng thái bản nháp. Vui lòng thử lại.");
      return;
    }
    setDraftStatus(status);
    setSavedDrafts((current) => current.map((item) => item.id === draftId ? payload.draft : item));
  }

  if (!authenticated) {
    return <main className="admin-login"><section><span className="admin-lock"><LockKeyhole size={24} /></span><p>Shop Premium Admin</p><h1>Đăng nhập quản trị</h1><p>Content Studio và chính sách tư vấn chỉ dành cho người bán, không xuất hiện trên storefront khách hàng.</p><form onSubmit={login}><label><span>Email admin</span><input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label><label><span>Mật khẩu</span><input required type="password" value={password} onChange={(event) => setPassword(event.target.value)} /></label>{loginError ? <small className="admin-error">{loginError}</small> : null}<button type="submit"><ShieldCheck size={17} />Đăng nhập</button></form><small className="admin-demo-hint">Thông tin đăng nhập được cấu hình riêng trên máy chủ demo.</small><Link href="/"><ArrowLeft size={16} />Về cửa hàng</Link></section></main>;
  }

  const coverage = advisorStatus?.economicsCoverage;
  return <main className="admin-studio">
    <header><div><span className="admin-lock"><Sparkles size={22} /></span><div><p>Shop Premium Admin</p><h1>AI Sales Workspace</h1></div></div><nav><Link href="/"><ArrowLeft size={16} />Cửa hàng</Link><button type="button" onClick={() => void logout()}><LogOut size={16} />Đăng xuất</button></nav></header>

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

    <div className="admin-studio-grid"><form className="admin-generator" onSubmit={generate} aria-busy={loading}><div><p className="admin-section-label">Tạo bản nháp</p><h2>Nội dung theo dữ kiện catalog</h2><p>AI chỉ diễn đạt nội dung; tên, giá, thời hạn, bảo hành, tình trạng và tồn kho luôn được khóa từ catalog backend.</p></div><label><span>Sản phẩm</span><select required value={productId} onChange={(event) => setProductId(event.target.value)}>{products.map((product) => <option value={product.id} key={product.id}>{product.name}</option>)}</select></label><div className="admin-form-row"><label><span>Kênh</span><select value={channel} onChange={(event) => setChannel(event.target.value)}><option value="website">Website</option><option value="facebook">Facebook</option><option value="tiktok">TikTok</option><option value="zalo">Zalo</option></select></label><label><span>Giọng văn</span><select value={tone} onChange={(event) => setTone(event.target.value)}><option value="than-thien">Thân thiện</option><option value="tre-trung">Trẻ trung</option><option value="chuyen-nghiep">Chuyên nghiệp</option></select></label><label><span>Độ dài</span><select value={length} onChange={(event) => setLength(event.target.value)}><option value="ngan">Ngắn</option><option value="trung-binh">Trung bình</option><option value="dai">Dài</option></select></label></div><label><span>Từ khóa</span><input required maxLength={500} value={keywords} onChange={(event) => setKeywords(event.target.value)} placeholder="Ví dụ: dựng video, creator, tiết kiệm" /></label><label><span>Mô tả thô (tùy chọn)</span><textarea maxLength={4000} value={raw} onChange={(event) => setRaw(event.target.value)} placeholder="Ý chính người bán muốn bổ sung..." /></label>{loading && loadingStep ? <p className="admin-progress" role="status" aria-live="polite">{loadingStep}</p> : null}{error ? <p className="admin-error" role="alert">{error}</p> : null}<button className="admin-primary" type="submit" disabled={loading || !productId}>{loading ? <RotateCw size={17} /> : <Sparkles size={17} />}{loading ? (loadingStep || "Đang tạo...") : "Tạo bản nháp"}</button></form><section className="admin-output"><div className="admin-output-head"><span><FileText size={20} /></span><div><p className="admin-section-label">Bản nháp {draftStatus === "approved" ? "đã duyệt" : draftStatus === "rejected" ? "bị từ chối" : "chờ duyệt"}</p><h2>{draft?.title || "Chưa có nội dung"}</h2></div></div>{draft ? <><article><p>{draft.marketingCopy}</p><h3>Mô tả ngắn</h3><p>{draft.shortDescription}</p><h3>Quyền lợi chính</h3><ul>{draft.keyBenefits.map((item) => <li key={item}><Check size={15} />{item}</li>)}</ul><strong>{draft.callToAction}</strong></article>{lockedFacts ? <aside><h3><ShieldCheck size={17} />Dữ kiện đã khóa</h3><dl>{Object.entries(lockedFacts).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value === null ? "Đang cập nhật" : String(value)}</dd></div>)}</dl></aside> : null}<aside className={draftValidation?.passed ? "admin-validation valid" : "admin-validation invalid"}><h3><ShieldCheck size={17} />Kiểm tra trước khi duyệt</h3>{draftValidation?.passed ? <p>Không phát hiện dữ kiện khóa bị thay đổi.</p> : <><p>Draft chưa thể duyệt vì có dữ kiện không khớp.</p><ul>{draftValidation?.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul></>}{draftStatus === "draft" ? <div className="admin-draft-actions"><button className="admin-primary" type="button" onClick={() => void changeDraftStatus("approved")} disabled={!draftValidation?.passed}>Duyệt bản nháp</button><button className="admin-secondary" type="button" onClick={() => void changeDraftStatus("rejected")}>Từ chối</button></div> : <p className="admin-success">{draftStatus === "approved" ? "Đã duyệt và lưu vào kho bản nháp." : "Đã từ chối và lưu vào kho bản nháp."}</p>}</aside></> : <div className="admin-empty"><FileText size={32} /><p>Chọn sản phẩm và cấu hình bên trái để tạo nội dung.</p></div>}</section></div>
  </main>;
}


