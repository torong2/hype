'use client';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { primaryButtonStyle, secondaryButtonStyle } from '@/lib/button-style';
// 매거진 목록은 ISR(60초)로 캐싱되는 페이지라 서버에서 권한을 보면 캐시된 HTML에 특정 사람의 버튼이 박힘
// 그래서 master 여부는 클라이언트에서 세션을 읽어서 판단
export default function MagazineMasterActions() {
    const { data: session } = useSession();
    if (session?.user?.role !== 'master')
        return null;
    return (<div style={{ display: 'flex', gap: 8, marginBottom: 4 }}>
      <Link href="/editorial/manage" className="cta-hover-invert-dark" style={primaryButtonStyle}>
        Manage
      </Link>
      <Link href="/editorial/write" className="cta-hover-invert-light" style={secondaryButtonStyle}>
        + Write
      </Link>
    </div>);
}
