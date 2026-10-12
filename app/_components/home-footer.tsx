'use client';
import { useRouter } from 'next/navigation';
import { useBrand } from '@/components/brand-context';
import { useState } from 'react';
import PrivacyPolicyModal from '@/components/privacy-policy-modal';
import TermsOfServiceModal from '@/components/terms-of-service-modal';
export default function HomeFooter() {
    const [showPrivacyModal, setShowPrivacyModal] = useState(false);
    const [showTermsModal, setShowTermsModal] = useState(false);
    const router = useRouter();
    // Snap 페이지 푸터에서 들어가면 파트너십 페이지도 Snap으로 보이게 brand를 넘김
    const { brand } = useBrand();
    return (<footer style={{
            borderTop: '1px solid silver',
            padding: '24px 40px',
            backgroundColor: '#fff',
        }}>
      <div>
        <div style={{ display: 'flex', gap: 16, marginBottom: 14 }}>
          <button onClick={() => setShowTermsModal(true)} style={{
            fontSize: 12,
            fontWeight: 700,
            color: '#000',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
        }}>
            Terms of Service
          </button>
          <button onClick={() => setShowPrivacyModal(true)} style={{
            fontSize: 12,
            fontWeight: 700,
            color: '#000',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
        }}>
            Privacy Policy
          </button>
          <button onClick={() => router.push(brand === 'hype-snap' ? '/partnership?brand=hype-snap' : '/partnership')} style={{
            fontSize: 12,
            color: '#000',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
        }}>
            Brand Partnership
          </button>
        </div>

        <div style={{
            fontSize: 11,
            color: '#000',
            lineHeight: 1.9,
        }}>
          <p>HYPE PIG&nbsp;|&nbsp; CEO: Minju Lee, Saeyoung Lee</p>
          <p>Business Reg: 722-46-01107</p>
          <p>
            Email:{' '}
            <a href="mailto:hypepig227@gmail.com" style={{ color: 'inherit', textDecoration: 'none' }}>
              hypepig227@gmail.com
            </a>
          </p>
          <p>
            Address: 36 Dongtanjungsimsangga 1-gil, Dongtan-gu, Hwaseong-si,
            Gyeonggi-do, Republic of Korea
          </p>
        </div>
      </div>

      {showPrivacyModal && (<PrivacyPolicyModal onClose={() => setShowPrivacyModal(false)}/>)}
      {showTermsModal && (<TermsOfServiceModal onClose={() => setShowTermsModal(false)}/>)}
    </footer>);
}
