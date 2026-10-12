// 페이지의 searchParams 값 정리용
// 같은 이름이 두 번 오면(?section=a&section=b) Next.js가 배열로 넘겨서, 그대로 DB 조건에 넣으면 500이 났음
export type SearchParamValue = string | string[] | undefined;

export function firstParam(value: SearchParamValue): string | undefined {
    return Array.isArray(value) ? value[0] : value;
}

// 1 이상의 정수만 페이지로 인정, 나머지(-1, 1.3, abc)는 1페이지
// 음수나 소수가 그대로 들어가면 DB skip 값이 음수, 소수가 돼서 500이 났음
export function pageParam(value: SearchParamValue): number {
    const n = Number(firstParam(value));
    return Number.isInteger(n) && n >= 1 ? n : 1;
}

export function positiveIntParam(value: SearchParamValue): number | undefined {
    const n = Number(firstParam(value));
    return Number.isInteger(n) && n >= 1 ? n : undefined;
}
