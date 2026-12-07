"use client";

import {useEffect, useRef, useState, type FormEvent} from "react";
import Link from "next/link";
import {ArrowRight, FileText, Plus, RotateCw, Save, Sparkles} from "lucide-react";
import {validateGeneratedDraftFacts} from "@/lib/content-studio";
import type {Product} from "@/lib/types";
import type {ProductResearch} from "@/lib/product-research-types";

type ProductForm = {
  name: string; category: string; price: string; stock: string;
  availability: Product["availability"]; duration: string; warranty: string;
  description: string; policy: string;
};
const emptyForm: ProductForm = {name: "", category: "", price: "", stock: "", availability: "available", duration: "", warranty: "", description: "", policy: ""};
const availabilityLabels = {available: "Còn hàng", low_stock: "Sắp hết", out_of_stock: "Hết hàng"};

export function AdminProductCreator({products}: {products: Product[]}) {
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [keywords, setKeywords] = useState("");
  const [tone, setTone] = useState("than-thien");
  const [length, setLength] = useState("trung-binh");
  const [draft, setDraft] = useState<{id: string; product: Product} | null>(null);
  const [description, setDescription] = useState("");
  const [details, setDetails] = useState("");
  const [provider, setProvider] = useState("");
  const [busy, setBusy] = useState<"generate" | "save" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [published, setPublished] = useState<Product | null>(null);
  const [questions, setQuestions] = useState<Array<{field: string; question: string}>>([]);
  const [research, setResearch] = useState<ProductResearch | null>(null);
  const [citations, setCitations] = useState<Array<{sourceId: string; quote: string}>>([]);
  const questionRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLElement>(null);
  useEffect(() => { if (questions.length) questionRef.current?.focus(); }, [questions]);
  useEffect(() => { if (draft) previewRef.current?.focus(); }, [draft]);
  const categories = [...new Set(products.map((product) => product.category))];
  const validation = draft ? validateGeneratedDraftFacts(draft.product, {description, details}) : null;

  function invalidateDraft() {
    if (draft) setNotice("Thông tin đã thay đổi. Hãy tạo lại mô tả để dùng dữ kiện mới.");
    setDraft(null);
    setError("");
  }

  function edit<K extends keyof ProductForm>(key: K, value: ProductForm[K]) {
    invalidateDraft();
    setForm((current) => ({...current, [key]: value, ...(key === "stock" && value === "0" ? {availability: "out_of_stock" as const} : {})}));
  }

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy("generate");
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/products/draft", {
        method: "POST", headers: {"Content-Type": "application/json"},
        body: JSON.stringify({product: {...form, price: form.price === "" ? null : Number(form.price), stock: form.stock === "" ? null : Number(form.stock)}, keywords, tone, length}),
        signal: AbortSignal.timeout(150_000),
      });
      const payload = await response.json();
      if (response.status === 422 && payload.errorCode === "PRODUCT_INFO_REQUIRED") {
        setQuestions(payload.questions);
        setResearch(payload.research || null);
        setDraft(null);
        return;
      }
      if (!response.ok || !payload.success) throw new Error(payload.error || "Không tạo được mô tả. Vui lòng thử lại.");
      setQuestions([]);
      setResearch(payload.research);
      setCitations(payload.citations || []);
      setDraft({id: payload.draft.id, product: payload.draft.product});
      setDescription(payload.draft.description);
      setDetails(payload.draft.details);
      setProvider(payload.provider);
      setNotice("Đã tạo mô tả. Kiểm tra nguồn tham khảo, chỉnh sửa rồi duyệt và đăng bán.");
    } catch (reason) {
      setError(reason instanceof Error && reason.name === "TimeoutError" ? "Tạo mô tả mất quá lâu. Thông tin bạn nhập vẫn được giữ, hãy thử lại." : reason instanceof Error ? reason.message : "Không kết nối được. Vui lòng thử lại.");
    } finally {
      setBusy(null);
    }
  }

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || published) return;
    setBusy("save");
    setError("");
    try {
      const response = await fetch("/api/admin/products", {
        method: "POST", headers: {"Content-Type": "application/json"},
        body: JSON.stringify({draftId: draft.id, description, details}), signal: AbortSignal.timeout(12_000),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || "Không lưu được sản phẩm. Vui lòng thử lại.");
      setPublished(payload.product);
      setNotice("Đã lưu sản phẩm và hiển thị trong cửa hàng.");
    } catch (reason) {
      setError(reason instanceof Error && reason.name === "TimeoutError" ? "Chưa nhận được xác nhận lưu. Bấm Lưu sản phẩm để kiểm tra lại; sản phẩm sẽ không bị tạo trùng." : reason instanceof Error ? reason.message : "Không lưu được sản phẩm. Vui lòng thử lại.");
    } finally {
      setBusy(null);
    }
  }

  function reset() {
    setForm(emptyForm); setKeywords(""); setDraft(null); setDescription(""); setDetails("");
    setPublished(null); setError(""); setNotice(""); setProvider(""); setQuestions([]); setResearch(null); setCitations([]);
  }

  return <section className="admin-product-creation" aria-labelledby="create-product-title">
    <div className="admin-creation-heading"><h2 id="create-product-title">Tạo sản phẩm mới</h2><p>AI tìm thông tin trên mạng, tham khảo cách viết của shop và hỏi thêm khi thiếu dữ kiện. Bạn duyệt mô tả trước khi đăng bán.</p></div>
    <div className="admin-studio-grid">
      <form className="admin-generator" onSubmit={generate} aria-busy={busy === "generate"} noValidate>
        <h3>Thông tin sản phẩm</h3>
        {questions.length ? <div ref={questionRef} tabIndex={-1} className="admin-questions" role="status"><h4>Cần bạn bổ sung để viết tiếp</h4><ul>{questions.map((item, index) => <li key={`${item.field}-${index}`}><label htmlFor={`product-${item.field}`}>{item.question}</label></li>)}</ul><p>Điền vào các ô tương ứng bên dưới, rồi bấm Tiếp tục tạo mô tả.</p></div> : null}
        <fieldset className="admin-product-fields" disabled={Boolean(busy || published)}>
          <label><span>Tên sản phẩm</span><input id="product-name" required maxLength={160} value={form.name} onChange={(event) => edit("name", event.target.value)} placeholder="Ví dụ: Canva Pro Team 1 tháng" /></label>
          <label><span>Danh mục</span><input id="product-category" required list="product-categories" maxLength={80} value={form.category} onChange={(event) => edit("category", event.target.value)} placeholder="Chọn hoặc nhập danh mục" /><datalist id="product-categories">{categories.map((category) => <option key={category} value={category} />)}</datalist></label>
          <div className="admin-product-row"><label><span>Giá bán (VND)</span><input id="product-price" required type="number" min={1} max={1_000_000_000} step={1} value={form.price} onChange={(event) => edit("price", event.target.value)} /></label><label><span>Tồn kho</span><input id="product-stock" required type="number" min={0} max={1_000_000} step={1} value={form.stock} onChange={(event) => edit("stock", event.target.value)} /></label></div>
          <label><span>Tình trạng</span><select id="product-availability" value={form.availability} onChange={(event) => edit("availability", event.target.value as Product["availability"])}>{Object.entries(availabilityLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <div className="admin-product-row"><label><span>Thời hạn sử dụng</span><input id="product-duration" required maxLength={120} value={form.duration} onChange={(event) => edit("duration", event.target.value)} placeholder="Ví dụ: 30 ngày" /></label><label><span>Bảo hành</span><input id="product-warranty" required maxLength={200} value={form.warranty} onChange={(event) => edit("warranty", event.target.value)} placeholder="Ví dụ: 30 ngày, lỗi đăng nhập" /></label></div>
          <label><span>Thông tin bổ sung (tùy chọn)</span><textarea id="product-description" maxLength={4000} value={form.description} onChange={(event) => edit("description", event.target.value)} placeholder="Phiên bản, quyền lợi đã xác nhận, hình thức giao hàng hoặc trả lời câu hỏi của AI..." /><small>AI tìm tính năng trên mạng. Những điều kiện riêng của gói bán cần được bạn xác nhận.</small></label>
          <label><span>Điều kiện sử dụng (tùy chọn)</span><textarea rows={3} maxLength={2000} value={form.policy} onChange={(event) => edit("policy", event.target.value)} placeholder="Điều kiện kích hoạt, giới hạn thiết bị, phạm vi bảo hành..." /></label>
          <h3>Mô tả bằng AI</h3>
          <label><span>Từ khóa (tùy chọn)</span><input maxLength={500} value={keywords} onChange={(event) => {invalidateDraft(); setKeywords(event.target.value);}} placeholder="Ví dụ: thiết kế, sinh viên, làm nội dung" /></label>
          <div className="admin-product-row"><label><span>Giọng văn</span><select value={tone} onChange={(event) => {invalidateDraft(); setTone(event.target.value);}}><option value="than-thien">Thân thiện</option><option value="tre-trung">Trẻ trung</option><option value="chuyen-nghiep">Chuyên nghiệp</option></select></label><label><span>Độ dài</span><select value={length} onChange={(event) => {invalidateDraft(); setLength(event.target.value);}}><option value="ngan">Ngắn</option><option value="trung-binh">Trung bình</option><option value="dai">Dài</option></select></label></div>
          <button className="admin-primary" type="submit">{busy === "generate" ? <RotateCw size={17} /> : <Sparkles size={17} />}{busy === "generate" ? "Đang tìm thông tin và viết mô tả..." : questions.length ? "Tiếp tục tạo mô tả" : draft ? "Tạo lại mô tả" : "Tạo mô tả bằng AI"}</button>
          <small>Sản phẩm chỉ xuất hiện trong cửa hàng sau khi bạn bấm Duyệt và đăng bán.</small>
        </fieldset>
      </form>
      <section ref={previewRef} tabIndex={-1} className="admin-output" aria-labelledby="product-preview-title" aria-busy={busy === "generate"}>
        <div className="admin-output-head"><span><FileText size={20} /></span><h3 id="product-preview-title">{published ? "Sản phẩm đã đăng bán" : "Duyệt sản phẩm mới"}</h3></div>
        {draft ? <>
          <div className="admin-product-summary"><h3>{draft.product.name}</h3><dl><div><dt>Giá bán</dt><dd>{draft.product.price.toLocaleString("vi-VN")}đ</dd></div><div><dt>Tồn kho</dt><dd>{draft.product.stock}</dd></div><div><dt>Thời hạn</dt><dd>{draft.product.duration}</dd></div><div><dt>Bảo hành</dt><dd>{draft.product.warranty}</dd></div><div><dt>Tình trạng</dt><dd>{availabilityLabels[draft.product.availability]}</dd></div><div><dt>Danh mục</dt><dd>{draft.product.category}</dd></div></dl>{draft.product.policy ? <p>Điều kiện: {draft.product.policy}</p> : null}</div>
          {provider === "mock" ? <p className="admin-product-source">Mô tả được tạo bằng mẫu cục bộ. Bạn có thể chỉnh sửa trước khi lưu.</p> : null}
          <form className="admin-product-editor" onSubmit={publish}>
            <fieldset className="admin-product-fields" disabled={Boolean(busy || published)}>
              <label><span>Mô tả ngắn</span><textarea required maxLength={2000} rows={4} value={description} onChange={(event) => {setDescription(event.target.value); setError("");}} /></label>
              <label><span>Mô tả chi tiết</span><textarea required maxLength={12000} rows={12} value={details} onChange={(event) => {setDetails(event.target.value); setError("");}} /></label>
              {!validation?.passed ? <div className="admin-error" role="alert"><p>Nội dung đang khác thông tin sản phẩm. Sửa mô tả trước khi lưu.</p><ul>{validation?.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul></div> : <p className="admin-product-source">Bạn có thể sửa lời văn. Giá, thời hạn, bảo hành và tồn kho được giữ theo thông tin đã nhập.</p>}
              {!published ? <button className="admin-primary" type="submit" disabled={!validation?.passed || !description.trim() || !details.trim()}>{busy === "save" ? <RotateCw size={17} /> : <Save size={17} />}{busy === "save" ? "Đang đăng bán..." : "Duyệt và đăng bán"}</button> : null}
            </fieldset>
          </form>
        </> : <div className="admin-empty"><FileText size={32} /><p>{busy === "generate" ? "Đang tìm nguồn web và tham khảo cách viết của shop..." : questions.length ? "AI đang chờ bạn bổ sung thông tin. Chưa tạo mô tả hay đăng sản phẩm." : "Nhập thông tin sản phẩm mới và bấm Tạo mô tả bằng AI. Nội dung sẽ hiện tại đây để bạn chỉnh sửa."}</p></div>}
        {research ? <details className="admin-research" open><summary>Nguồn và cách viết tham khảo</summary>{research.warnings.map((warning) => <p key={warning}>{warning}</p>)}{research.sources.length ? <><h4>Thông tin tham khảo trên web</h4><ul>{research.sources.map((source) => <li key={source.id}><a href={source.url} target="_blank" rel="noreferrer">{source.title}</a><small>{new URL(source.url).hostname}{" · Nguồn từ tìm kiếm web của 9router"}</small>{citations.filter((citation) => citation.sourceId === source.id).map((citation, index) => <blockquote key={index}>{citation.quote}</blockquote>)}</li>)}</ul></> : null}{research.examples.length ? <><h4>Tham khảo bố cục trong shop</h4><ul>{research.examples.map((example) => <li key={example.id}><Link href={`/product/${example.id}`} target="_blank">{example.name}</Link></li>)}</ul><p>Chỉ tham khảo cách trình bày; không dùng chính sách hay quyền lợi của sản phẩm khác.</p></> : null}</details> : null}
        {notice ? <p className="admin-success" role="status">{notice}</p> : null}
        {error ? <p className="admin-error" role="alert">{error}</p> : null}
        {published ? <div className="admin-creation-actions"><Link className="admin-primary" href={`/product/${published.id}`}>Xem sản phẩm<ArrowRight size={17} /></Link><button type="button" className="admin-secondary" onClick={reset}><Plus size={17} />Tạo sản phẩm tiếp theo</button></div> : null}
      </section>
    </div>
  </section>;
}
