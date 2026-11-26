import { Link } from 'react-router-dom';

export default function Footer() {
    return (
        <footer className="mt-20 border-t border-gray-200 bg-[#F8F7F3]">
            <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-3 md:px-8">
                <div>
                    <p className="text-lg font-bold tracking-[0.25em] uppercase">Ellewins</p>
                    <p className="mt-2 max-w-xs text-sm text-gray-500">Pakaian sehari-hari yang nyaman dan rapi. Tanya Elle, asisten fashion kami, kapan saja.</p>
                </div>
                <div className="text-sm">
                    <p className="mb-3 font-semibold text-gray-900">Belanja</p>
                    <ul className="space-y-2 text-gray-500">
                        <li><Link to="/" className="hover:text-gray-900">Katalog</Link></li>
                        <li><Link to="/size-chart" className="hover:text-gray-900">Size Chart</Link></li>
                        <li><Link to="/chat" className="hover:text-gray-900">Tanya Elle</Link></li>
                    </ul>
                </div>
                <div className="text-sm">
                    <p className="mb-3 font-semibold text-gray-900">Toko</p>
                    <ul className="space-y-2 text-gray-500">
                        <li><Link to="/info-toko" className="hover:text-gray-900">Info Toko & Kebijakan</Link></li>
                    </ul>
                </div>
            </div>
            <div className="border-t border-gray-200 py-5 text-center text-xs text-gray-400">© {new Date().getFullYear()} Ellewins Clothing</div>
        </footer>
    );
}
