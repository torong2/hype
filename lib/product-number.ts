type ProductWithDirectors = {
    section?: string;
    directors: {
        director: {
            number: string;
        };
    }[];
};
export function getProductNumber(product: ProductWithDirectors): string | null {
    const number = product.directors[0]?.director.number;
    if (!number)
        return null;
    // section은 "Photographers in Jeju", "Casual Photoshoot in Busan"처럼
    // "... in <지역>" 형태라, 지역명을 하드코딩하지 않고 끝부분을 그대로 추출함
    const regionMatch = product.section?.match(/ in (\S+)$/);
    const region = regionMatch ? regionMatch[1].toUpperCase() : null;
    const padded = number.split('-')[0].replace('#', '').padStart(2, '0');
    return region ? `${region} ${padded}` : padded;
}
export function withProductNumbers<T extends ProductWithDirectors>(products: T[]): (T & {
    number: string | null;
})[] {
    return products.map((p) => ({ ...p, number: getProductNumber(p) }));
}
