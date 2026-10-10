'use client';
import { createContext, useContext, useState, useEffect } from 'react';

type Brand = 'hype-wedding' | 'hype-snap';

const BrandContext = createContext<{
  brand: Brand;
  setBrand: (b: Brand) => void;
}>({
  brand: 'hype-wedding',
  setBrand: () => {},
});

export function BrandProvider({ children }: { children: React.ReactNode }) {
  const [brand, setBrand] = useState<Brand>('hype-wedding');
  return (
    <BrandContext.Provider value={{ brand, setBrand }}>
      {children}
    </BrandContext.Provider>
  );
}

export function useBrand() {
  return useContext(BrandContext);
}

// 전역(layout.tsx)에서 렌더링되는 컴포넌트(예: FloatingContactButton)가 지금
// 보고 있는 페이지의 브랜드를 알 수 있도록, 브랜드를 이미 알고 있는 각 페이지가
// 이 컴포넌트로 Context에 값을 동기화해줌. 페이지 이동할 때마다 다시 실행되어
// 이전 페이지의 브랜드가 남아있지 않도록 함.
export function SyncBrand({ brand }: { brand: Brand }) {
  const { setBrand } = useBrand();
  useEffect(() => {
    setBrand(brand);
  }, [brand, setBrand]);
  return null;
}
