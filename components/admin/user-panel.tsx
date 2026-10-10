'use client';
import { useState, useEffect } from 'react';
import ExcelJS from 'exceljs';
import { inputStyle, btnStyle } from './types';
import Flag from 'react-world-flags';
type User = {
    id: string;
    email: string;
    name: string | null;
    gender: string | null;
    country: string | null;
    phone: string | null;
    phoneCountryCode: string | null;
    birthYear: string | null;
    birthMonth: string | null;
    birthDay: string | null;
    createdAt: string;
    provider: string;
};
const PAGE_SIZE = 50;
export default function UserPanel() {
    const [users, setUsers] = useState<User[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState(false);
    const [query, setQuery] = useState('');
    const [appliedQuery, setAppliedQuery] = useState('');
    // 타이핑 중엔 조회하지 않고 멈춘 뒤 한 번만 반영 (열람 기록이 글자마다 쌓이지 않게)
    useEffect(() => {
        const timer = setTimeout(() => {
            setAppliedQuery(query);
            setPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [query]);
    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        const params = new URLSearchParams({ q: appliedQuery, page: String(page), pageSize: String(PAGE_SIZE) });
        fetch(`/api/admin/users?${params.toString()}`)
            .then((res) => res.json())
            .then((data) => {
                if (cancelled)
                    return;
                setUsers(Array.isArray(data.users) ? data.users : []);
                setTotal(typeof data.total === 'number' ? data.total : 0);
            })
            .finally(() => {
                if (!cancelled)
                    setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [appliedQuery, page]);
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    async function handleExportExcel() {
        setExporting(true);
        try {
            await exportExcel();
        }
        finally {
            setExporting(false);
        }
    }
    async function exportExcel() {
        // 화면엔 한 페이지만 있으므로 검색 결과 전체를 따로 받아옴 (서버에서 다운로드 기록도 남김)
        const params = new URLSearchParams({ q: appliedQuery, export: '1' });
        const data = await fetch(`/api/admin/users?${params.toString()}`).then((res) => res.json());
        const exportUsers: User[] = Array.isArray(data.users) ? data.users : [];
        const workbook = new ExcelJS.Workbook();
        const sheet = workbook.addWorksheet('Members');
        sheet.columns = [
            { header: 'Provider', key: 'provider', width: 12 },
            { header: 'Email', key: 'email', width: 28 },
            { header: 'Name', key: 'name', width: 16 },
            { header: 'Gender', key: 'gender', width: 10 },
            { header: 'Nationality', key: 'country', width: 12 },
            { header: 'Phone', key: 'phone', width: 18 },
            { header: 'Birth', key: 'birth', width: 14 },
            { header: 'Joined At', key: 'joinedAt', width: 14 },
        ];
        sheet.getRow(1).font = { bold: true };
        for (const user of exportUsers) {
            sheet.addRow({
                provider: user.provider === 'google' ? 'Google' : 'Email',
                email: user.email,
                name: user.name ?? '',
                gender: user.gender ?? '',
                country: user.country ?? '',
                phone: user.phoneCountryCode && user.phone ? `${user.phoneCountryCode} ${user.phone}` : '',
                birth: user.birthYear && user.birthMonth && user.birthDay
                    ? `${user.birthYear}.${user.birthMonth}.${user.birthDay}`
                    : '',
                joinedAt: new Date(user.createdAt).toLocaleDateString('ko-KR'),
            });
        }
        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `members_${new Date().toISOString().slice(0, 10)}.xlsx`;
        a.click();
        URL.revokeObjectURL(url);
    }
    return (<div style={{ padding: '32px 24px' }}>
      
      <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 24,
        }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, color: '#232323' }}>
          Members
          <span style={{
            fontSize: 13,
            fontWeight: 400,
            color: '#000',
            marginLeft: 8,
        }}>
            {total}명
          </span>
        </h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="이메일 또는 이름 검색" style={{ ...inputStyle, width: 240, fontSize: 13 }}/>
          <button onClick={handleExportExcel} disabled={total === 0 || exporting} style={{
            padding: '0 14px',
            fontSize: 13,
            fontWeight: 600,
            color: '#333',
            background: '#f0f0f0',
            border: '1px solid #ccc',
            borderRadius: 3,
            cursor: total === 0 || exporting ? 'not-allowed' : 'pointer',
            whiteSpace: 'nowrap',
        }}>
            {exporting ? '다운로드 중...' : '엑셀 다운로드'}
          </button>
        </div>
      </div>

      
      {loading ? (<p style={{ color: '#000', fontSize: 14 }}>불러오는 중...</p>) : users.length === 0 ? (<p style={{ color: '#000', fontSize: 14 }}>회원이 없어요.</p>) : (<div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #000' }}>
                {[
                'Provider',
                'Email',
                'Name',
                'Gender',
                'Nationality',
                'Phone',
                'Birth',
                'Joined At',
            ].map((h) => (<th key={h} style={{
                    padding: '10px 12px',
                    textAlign: 'left',
                    fontWeight: 600,
                    color: '#555555',
                    whiteSpace: 'nowrap',
                }}>
                    {h}
                  </th>))}
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (<tr key={user.id} style={{ borderBottom: '1px solid #eaeaea' }}>
                  <td style={{ padding: '10px 12px' }}>
                    {user.provider === 'google' ? (<span style={{
                        background: '#efefef',
                        color: '#666666',
                        padding: '2px 8px',
                        borderRadius: 4,
                        fontSize: 11,
                        fontWeight: 600,
                    }}>
                        Google
                      </span>) : (<span style={{
                        background: 'white',
                        color: '#000',
                        padding: '2px 8px',
                        borderRadius: 4,
                        fontSize: 11,
                        fontWeight: 600,
                    }}>
                        Email
                      </span>)}
                  </td>
                  <td style={{ padding: '10px 12px', color: '#232323' }}>
                    {user.email}
                  </td>
                  <td style={{ padding: '10px 12px', color: '#232323' }}>
                    {user.name ?? '-'}
                  </td>
                  <td style={{ padding: '10px 12px', color: '#232323' }}>
                    {user.gender ?? '-'}
                  </td>
                  <td style={{ padding: '10px 12px', color: '#232323' }}>
                    {user.country ? (<div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                    }}>
                        <Flag code={user.country} style={{ width: 20, height: 14 }}/>
                        {user.country}
                      </div>) : ('-')}
                  </td>
                  <td style={{ padding: '10px 12px', color: '#232323' }}>
                    {user.phoneCountryCode && user.phone
                    ? `${user.phoneCountryCode} ${user.phone}`
                    : '-'}
                  </td>
                  <td style={{ padding: '10px 12px', color: '#232323' }}>
                    {user.birthYear && user.birthMonth && user.birthDay
                    ? `${user.birthYear}.${user.birthMonth}.${user.birthDay}`
                    : '-'}
                  </td>
                  <td style={{
                    padding: '10px 12px',
                    color: '#000',
                    whiteSpace: 'nowrap',
                }}>
                    {new Date(user.createdAt).toLocaleDateString('ko-KR')}
                  </td>
                </tr>))}
            </tbody>
          </table>
          <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                marginTop: 16,
            }}>
            <button style={btnStyle('#fff', '#000', '#000')} disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
              이전
            </button>
            <span style={{ fontSize: 13, color: '#000' }}>
              {page} / {totalPages} ({total}명)
            </span>
            <button style={btnStyle('#fff', '#000', '#000')} disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
              다음
            </button>
          </div>
        </div>)}
    </div>);
}
