import { Routes, Route } from 'react-router-dom';
import NavbarOverlay from './components/NavbarOverlay';
import BagDrawer from './components/BagDrawer';
import SizeGuideModal from './components/SizeGuideModal';
import AuthModal from './components/AuthModal';
import ProductQuickView from './components/ProductQuickView';
import FootwearStage from './pages/FootwearStage';
import CatalogPage from './pages/CatalogPage';
import AdminStudioPage from './pages/AdminStudioPage';

export default function App() {
  return (
    <>
      <NavbarOverlay />
      <Routes>
        <Route path="/" element={<FootwearStage />} />
        <Route path="/catalog" element={<CatalogPage />} />
        <Route path="/admin" element={<AdminStudioPage />} />
        <Route path="*" element={<FootwearStage />} />
      </Routes>
      <BagDrawer />
      <SizeGuideModal />
      <AuthModal />
      <ProductQuickView />
    </>
  );
}
