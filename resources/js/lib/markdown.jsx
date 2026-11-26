// Markdown sangat ringan: **tebal** -> <strong>. Escape HTML dulu.
export function renderMarkdown(text) {
    const escaped = String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const withBold = escaped.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    return <span dangerouslySetInnerHTML={{ __html: withBold }} />;
}
