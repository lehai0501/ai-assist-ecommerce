"use client";

import Link from "next/link";
import {AlertTriangle, RotateCw} from "lucide-react";

export default function Error({reset}: {error: Error & {digest?: string}; reset: () => void}) {
  return <main className="route-state"><section><span className="route-state-icon warning"><AlertTriangle size={28} /></span><p className="route-kicker">Shop Premium</p><h1>Có lỗi tạm thời</h1><p>Trang chưa tải được dữ liệu. Bạn có thể thử lại hoặc quay về trang chủ.</p><div className="route-state-actions"><button className="primary-button" type="button" onClick={() => reset()}><RotateCw size={16} />Thử lại</button><Link className="secondary-button" href="/">Về trang chủ</Link></div></section></main>;
}
