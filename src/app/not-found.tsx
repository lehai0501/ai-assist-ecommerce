import Link from "next/link";
import {ArrowLeft, SearchX} from "lucide-react";

export default function NotFound() {
  return <main className="route-state"><section><span className="route-state-icon"><SearchX size={28} /></span><p className="route-kicker">Shop Premium</p><h1>Không tìm thấy trang</h1><p>Đường dẫn này không tồn tại hoặc sản phẩm đã được gỡ khỏi catalog.</p><Link className="primary-button" href="/"><ArrowLeft size={16} />Về trang chủ</Link></section></main>;
}
