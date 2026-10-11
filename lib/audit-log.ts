import { prisma } from '@/lib/prisma';
// Date는 객체라 !==로 비교하면 같은 시각이어도 항상 다르게 나와서 안 바뀐 createdAt까지 기록됐었음
// updatedAt은 저장할 때마다 자동으로 바뀌는 칸이라 기록할 의미가 없어서 뺌
// (2026-10-12 운영 기록 150건 중 createdAt 61건, updatedAt 61건이 이런 기록이었음)
const SKIP_FIELDS = new Set(['updatedAt']);
function toLogValue(value: unknown): string | null {
    if (value == null)
        return null;
    if (value instanceof Date)
        return value.toISOString();
    return String(value);
}
export async function logFieldChanges(adminId: string, model: string, recordId: string | number, before: Record<string, unknown>, after: Record<string, unknown>) {
    const entries = Object.keys(after)
        .filter((field) => !SKIP_FIELDS.has(field) && field in before && toLogValue(before[field]) !== toLogValue(after[field]))
        .map((field) => ({
        adminId,
        model,
        recordId: String(recordId),
        field,
        oldValue: toLogValue(before[field]),
        newValue: toLogValue(after[field]),
    }));
    if (entries.length === 0)
        return;
    await prisma.auditLog.createMany({ data: entries });
}
// 상품 전체 저장은 작가/패키지를 다 지우고 다시 만드는 방식이라 칸별 비교 대신 동작과 요약만 남김
// 기록 저장이 실패해도 상품 저장은 이미 끝난 상태라 에러만 남기고 넘어감
export async function logProductAction(adminId: string, productId: number, action: 'create' | 'update' | 'delete', before: string | null, after: string | null) {
    try {
        await prisma.auditLog.create({
            data: { adminId, model: 'Product', recordId: String(productId), field: action, oldValue: before, newValue: after },
        });
    }
    catch (e) {
        console.error(`[audit-log] product ${action} log failed: product=${productId}`, e);
    }
}
export function summarizeProduct(title: string, packageCountsByDirector: number[]): string {
    const packages = packageCountsByDirector.reduce((sum, n) => sum + n, 0);
    return `"${title}" 작가 ${packageCountsByDirector.length}명, 패키지 ${packages}개`;
}
