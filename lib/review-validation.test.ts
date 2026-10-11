import { describe, it, expect } from 'vitest';
import { validateNewReview, validateReviewFields, validateGuestCredentials } from './review-validation';

// 리뷰 작성 화면(review-form)이 실제로 보내는 형태
const valid = {
  content: 'Great shoot!',
  country: 'SG',
  shootingDate: '2026-06-05',
  productType: 'wedding',
  location: 'jeju',
  directorId: '183',
  rating: null,
};

const errorOf = (r: { ok: boolean; error?: string }) => (r.ok ? null : r.error);

describe('validateNewReview', () => {
  it('화면이 보내는 정상 값은 통과하고 directorId 문자열은 숫자로 바뀜', () => {
    const r = validateNewReview(valid);
    expect(r).toEqual({
      ok: true,
      data: { ...valid, directorId: 183, rating: null },
    });
  });

  it('작가 미선택(빈 문자열)은 null', () => {
    const r = validateNewReview({ ...valid, directorId: '' });
    expect(r.ok && r.data.directorId).toBe(null);
  });

  it('필수 필드가 빠지면 거부', () => {
    expect(errorOf(validateNewReview({ ...valid, country: undefined }))).toBe('missing required fields');
    expect(errorOf(validateNewReview({ ...valid, shootingDate: '' }))).toBe('missing required fields');
  });

  it('문자열이 아닌 값은 500이 아니라 거부', () => {
    expect(errorOf(validateNewReview({ ...valid, content: 123 }))).toMatch(/content/);
    expect(errorOf(validateNewReview({ ...valid, country: ['SG'] }))).toBe('invalid country');
    expect(errorOf(validateNewReview({ ...valid, shootingDate: 20260605 }))).toMatch(/shootingDate/);
  });

  it('공백만 있는 본문과 5000자 초과 본문은 거부', () => {
    expect(errorOf(validateNewReview({ ...valid, content: '   ' }))).toMatch(/content/);
    expect(errorOf(validateNewReview({ ...valid, content: 'a'.repeat(5001) }))).toMatch(/content/);
    expect(validateNewReview({ ...valid, content: 'a'.repeat(5000) }).ok).toBe(true);
  });

  it('국가는 실제 2글자 코드만 허용', () => {
    expect(errorOf(validateNewReview({ ...valid, country: 'Singapore' }))).toBe('invalid country');
    expect(errorOf(validateNewReview({ ...valid, country: 'XX' }))).toBe('invalid country');
  });

  it('촬영일은 YYYY-MM-DD 형식의 실제 날짜만 허용', () => {
    expect(errorOf(validateNewReview({ ...valid, shootingDate: '06/05/2026' }))).toMatch(/shootingDate/);
    expect(errorOf(validateNewReview({ ...valid, shootingDate: '2026-02-31' }))).toMatch(/shootingDate/);
    expect(validateNewReview({ ...valid, shootingDate: '2028-02-29' }).ok).toBe(true);
  });

  it('별점은 1~5 정수만, 소수는 거부(DB가 정수 칸이라 500 나던 경우)', () => {
    expect(errorOf(validateNewReview({ ...valid, rating: 2.5 }))).toMatch(/rating/);
    expect(errorOf(validateNewReview({ ...valid, rating: 6 }))).toMatch(/rating/);
    expect(validateNewReview({ ...valid, rating: 5 }).ok).toBe(true);
  });

  it('작가 ID가 정수가 아니면 거부', () => {
    expect(errorOf(validateNewReview({ ...valid, directorId: 'abc' }))).toBe('invalid directorId');
    expect(errorOf(validateNewReview({ ...valid, directorId: 1.5 }))).toBe('invalid directorId');
    expect(errorOf(validateNewReview({ ...valid, directorId: -3 }))).toBe('invalid directorId');
  });

  it('상품 종류와 지역은 허용 목록만', () => {
    expect(errorOf(validateNewReview({ ...valid, productType: 'other' }))).toBe('invalid productType');
    expect(errorOf(validateNewReview({ ...valid, location: 'tokyo' }))).toBe('invalid location');
  });
});

describe('validateReviewFields (update)', () => {
  it('보낸 필드만 돌려줌 — 안 보낸 필드는 수정 대상이 아님', () => {
    expect(validateReviewFields({ isFeatured: true, password: 'x' }, 'update')).toEqual({ ok: true, data: {} });
    expect(validateReviewFields({ country: 'US' }, 'update')).toEqual({ ok: true, data: { country: 'US' } });
  });

  it('수정에서도 작성과 같은 규칙 적용', () => {
    expect(errorOf(validateReviewFields({ content: '' }, 'update'))).toMatch(/content/);
    expect(errorOf(validateReviewFields({ shootingDate: 'yesterday' }, 'update'))).toMatch(/shootingDate/);
  });

  it('rating/directorId를 null로 보내면 비우기', () => {
    expect(validateReviewFields({ rating: null, directorId: null }, 'update')).toEqual({
      ok: true,
      data: { rating: null, directorId: null },
    });
  });
});

describe('validateGuestCredentials', () => {
  it('이름은 앞뒤 공백을 지워서 저장', () => {
    expect(validateGuestCredentials('  Siu Lan ', 'pass1')).toEqual({
      ok: true,
      data: { name: 'Siu Lan', password: 'pass1' },
    });
  });

  it('이름이 없거나 공백뿐이거나 문자열이 아니면 거부', () => {
    expect(errorOf(validateGuestCredentials('   ', 'pass1'))).toBe('name and password are required');
    expect(errorOf(validateGuestCredentials(42, 'pass1'))).toBe('name and password are required');
  });

  it('이름 50자 초과 거부', () => {
    expect(errorOf(validateGuestCredentials('a'.repeat(51), 'pass1'))).toMatch(/name/);
    expect(validateGuestCredentials('a'.repeat(50), 'pass1').ok).toBe(true);
  });

  it('비밀번호는 문자열 4~100자', () => {
    expect(errorOf(validateGuestCredentials('Kim', 12345))).toBe('name and password are required');
    expect(errorOf(validateGuestCredentials('Kim', 'abc'))).toMatch(/password/);
    expect(errorOf(validateGuestCredentials('Kim', 'a'.repeat(101)))).toMatch(/password/);
    expect(validateGuestCredentials('Kim', 'abcd').ok).toBe(true);
  });
});
