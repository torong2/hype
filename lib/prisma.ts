import { PrismaClient } from '@/app/generated/prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
const globalForPrisma = globalThis as unknown as {
    prisma?: PrismaClient;
};
function createPrisma() {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    const adapter = new PrismaPg(pool);
    return new PrismaClient({ adapter } as never);
}
// 개발 서버는 핫리로드 때마다 모듈을 다시 불러와서, 전역에 붙여두지 않으면 DB 커넥션 풀이 계속 새로 생김
export const prisma: PrismaClient = globalForPrisma.prisma ?? createPrisma();
if (process.env.NODE_ENV !== 'production')
    globalForPrisma.prisma = prisma;
