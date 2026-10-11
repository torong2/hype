import DOMPurify from 'isomorphic-dompurify';
const ALLOWED_TAGS = [
    'p', 'br', 'strong', 'em', 's', 'a',
    'h1', 'h2', 'h3',
    'ul', 'ol', 'li',
    'blockquote', 'img',
];
const ALLOWED_ATTR = ['href', 'src', 'alt', 'target', 'rel'];
// 새 탭으로 여는 링크는 열린 페이지가 window.opener로 원래 탭을 조작하지 못하게 rel을 강제로 붙임
DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName === 'A' && node.getAttribute('target') === '_blank') {
        node.setAttribute('rel', 'noopener noreferrer');
    }
});
// 매거진 본문은 에디터가 만든 HTML을 dangerouslySetInnerHTML로 그대로 보여줘서,
// 저장할 때(api/magazine)와 보여줄 때(magazine-detail-view) 둘 다 허용한 태그와 속성만 남김
export function sanitizeMagazineHtml(html: string): string {
    return DOMPurify.sanitize(html, {
        ALLOWED_TAGS,
        ALLOWED_ATTR,
    });
}
