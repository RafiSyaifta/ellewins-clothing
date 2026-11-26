import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import Catalog from './pages/Catalog';
import ProductDetail from './pages/ProductDetail';
import Chat from './pages/Chat';
import SizeChart from './pages/SizeChart';
import InfoToko from './pages/InfoToko';

import Login from './pages/admin/Login';
import AdminLayout from './pages/admin/AdminLayout';
import Dashboard from './pages/admin/Dashboard';
import Products from './pages/admin/Products';
import Stock from './pages/admin/Stock';
import SizeCharts from './pages/admin/SizeCharts';
import Materials from './pages/admin/Materials';
import KnowledgeBase from './pages/admin/KnowledgeBase';
import StoreInfo from './pages/admin/StoreInfo';
import ChatLogs from './pages/admin/ChatLogs';
import Feedback from './pages/admin/Feedback';
import Categories from './pages/admin/Categories';
import AdminUsers from './pages/admin/AdminUsers';
import { FeedbackProvider } from './components/admin/ui';

import { getAdminToken } from './lib/api';

function RequireAdmin({ children }) {
    if (!getAdminToken()) return <Navigate to="/admin/login" replace />;
    return children;
}

function App() {
    return (
        <BrowserRouter>
            <FeedbackProvider>
            <Routes>
                {/* Public */}
                <Route path="/" element={<Catalog />} />
                <Route path="/produk/:slug" element={<ProductDetail />} />
                <Route path="/chat" element={<Chat />} />
                <Route path="/size-chart" element={<SizeChart />} />
                <Route path="/info-toko" element={<InfoToko />} />

                {/* Admin */}
                <Route path="/admin/login" element={<Login />} />
                <Route path="/admin" element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
                    <Route index element={<Dashboard />} />
                    <Route path="produk" element={<Products />} />
                    <Route path="kategori" element={<Categories />} />
                    <Route path="stok" element={<Stock />} />
                    <Route path="size-chart" element={<SizeCharts />} />
                    <Route path="bahan" element={<Materials />} />
                    <Route path="knowledge-base" element={<KnowledgeBase />} />
                    <Route path="info-toko" element={<StoreInfo />} />
                    <Route path="log-percakapan" element={<ChatLogs />} />
                    <Route path="umpan-balik" element={<Feedback />} />
                    <Route path="akun-admin" element={<AdminUsers />} />
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            </FeedbackProvider>
        </BrowserRouter>
    );
}

// Pakai ulang root yang sama bila modul ini dievaluasi ulang (mis. oleh HMR Vite),
// agar tidak ada dua root React yang berebut elemen #app.
const container = document.getElementById('app');
container.__ellewinsRoot ??= createRoot(container);

container.__ellewinsRoot.render(
    <StrictMode>
        <App />
    </StrictMode>,
);
