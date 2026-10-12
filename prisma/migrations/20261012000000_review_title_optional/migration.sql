-- 2026-09-14 리뷰 title 기능을 없애면서 db push로만 반영했던 변경을 마이그레이션 기록으로 남김
-- AlterTable
ALTER TABLE "Review" ALTER COLUMN "title" DROP NOT NULL;
