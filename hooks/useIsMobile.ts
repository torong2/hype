'use client';

import { useState, useEffect } from 'react';

export function useIsMobile(breakpoint = 768) {
  // 서버 렌더링 때는 window가 없어서 첫 화면은 항상 false(데스크톱)로 그려지고, 마운트된 뒤 실제 폭으로 바뀜
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < breakpoint);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, [breakpoint]);

  return isMobile;
}
