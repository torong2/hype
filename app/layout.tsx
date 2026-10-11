import type { Metadata } from 'next';
import './globals.css';
import { Geist } from 'next/font/google';
import localFont from 'next/font/local';
import { GoogleAnalytics } from '@next/third-parties/google';
import { cn } from '@/lib/utils';
import NextSessionProvider from '@/components/session-provider';
import FloatingContactButton from '@/components/floating-contact-button';
import { BrandProvider } from '@/components/brand-context';
const geist = Geist({ subsets: ['latin'], variable: '--font-sans' });
// CDN @import로 굵기별 폰트 파일을 따로 받던 걸 가변 폰트 파일 하나로 직접 서빙하도록 바꿈 (07-24)
const pretendard = localFont({
    src: '../node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2',
    display: 'swap',
    weight: '45 920',
    variable: '--font-pretendard',
});
export const metadata: Metadata = {
    // 없으면 og:image 같은 절대 주소가 localhost로 만들어져서 카카오톡, 슬랙 등에서 미리보기 이미지를 못 가져옴
    metadataBase: new URL('https://hypewedding.kr'),
    title: 'HYPE WEDDING',
    description: 'Find your perfect wedding photographer in Korea. HYPE WEDDING connects couples around the world with top studios in Jeju and Seoul.',
};
export default function RootLayout({ children, }: Readonly<{
    children: React.ReactNode;
}>) {
    return (<html lang="en" className={cn('h-full', 'font-sans', geist.variable, pretendard.variable)}>
      <head>
        {/* 상품 이미지가 서빙되는 R2 호스트에 미리 연결해둬서, 실제 이미지
            요청 시점에 DNS/TLS 핸드셰이크를 새로 기다리지 않도록 함 */}
        <link rel="preconnect" href="https://photo.hypewedding.kr"/>
        <link rel="preconnect" href="https://pub-ba784eb2bec14ac984de128566a0665e.r2.dev"/>
      </head>
      <body className="min-h-full flex flex-col">
        <BrandProvider>
          <NextSessionProvider>{children}</NextSessionProvider>
          <FloatingContactButton />
        </BrandProvider>
      </body>
      <GoogleAnalytics gaId="G-42MJ74SYP4"/>
    </html>);
}
