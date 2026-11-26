// Placeholder visual (seperti prototype) saat produk belum punya gambar.
export default function ProductPlaceholder({ tone = 'light', className = '' }) {
    const bg = tone === 'dark' ? '#3b3b3b' : '#e8e6df';
    const fg = tone === 'dark' ? '#5a5a5a' : '#ffffff';
    return (
        <div className={`w-full h-full flex items-center justify-center p-8 ${className}`} style={{ background: bg }}>
            <div
                style={{
                    width: '100%',
                    height: '100%',
                    clipPath: 'polygon(20% 0%, 80% 0%, 100% 20%, 100% 100%, 0% 100%, 0% 20%)',
                    background: fg,
                }}
            />
        </div>
    );
}
