import { useState } from 'react';
import { MotionConfig } from 'motion/react';
import { BarcodeScannerModal } from './components/BarcodeScannerModal';
import { BranchAdminDashboard } from './components/BranchAdminDashboard';
import { BranchSelectorModal } from './components/BranchSelectorModal';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { CustomerAccountView } from './components/CustomerAccountView';
import { CustomerHeader } from './components/CustomerHeader';
import { CustomerHome } from './components/CustomerHome';
import { CustomerOrdersView } from './components/CustomerOrdersView';
import { CustomerPromoView } from './components/CustomerPromoView';
import { DemoModeBar } from './components/DemoModeBar';
import { MemberQrModal } from './components/MemberQrModal';
import { MobileBottomNav } from './components/MobileBottomNav';
import { OwnerDashboard } from './components/OwnerDashboard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { ToastStack } from './components/ToastStack';
import { FreshStoreProvider, useFreshStore } from './state/FreshStoreContext';
import type { CatalogProduct } from './types/freshgroup';

function FreshGroupShell() {
  const { mode, customerTab, liveAnnouncement } = useFreshStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [isBranchModalOpen, setIsBranchModalOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isMemberQrOpen, setIsMemberQrOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartVoucherCode, setCartVoucherCode] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<CatalogProduct | null>(null);

  const handleOpenCartWithVoucher = (voucherCode: string) => {
    setCartVoucherCode(voucherCode);
    setIsCartOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#E2E8F0] text-[#0F172A]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-[#059669] focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-white"
      >
        Lewati ke konten utama
      </a>

      {/* Screen-reader polite announcer */}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {liveAnnouncement}
      </div>

      {/* Prominent 3-Role Switcher on Main Screen */}
      <DemoModeBar />

      {/* Accessible High-Contrast Toast Stack */}
      <ToastStack />

      {mode === 'customer' ? (
        <div className="mx-auto flex min-h-[calc(100vh-49px)] w-full max-w-[412px] flex-col border-x border-[#E2E8F0] bg-[#F1F5F9] shadow-sm">
          <CustomerHeader
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onOpenBranchModal={() => setIsBranchModalOpen(true)}
            onOpenScannerModal={() => setIsScannerOpen(true)}
          />

          <main id="main-content" className="flex-1">
            {customerTab === 'home' && (
              <CustomerHome
                searchQuery={searchQuery}
                onClearSearch={() => setSearchQuery('')}
                onSelectProduct={(p) => setSelectedProduct(p)}
                onOpenMemberQr={() => setIsMemberQrOpen(true)}
                onOpenCart={() => setIsCartOpen(true)}
              />
            )}
            {customerTab === 'promo' && (
              <CustomerPromoView
                onSelectProduct={(p) => setSelectedProduct(p)}
                onOpenCartWithVoucher={handleOpenCartWithVoucher}
              />
            )}
            {customerTab === 'orders' && <CustomerOrdersView />}
            {customerTab === 'account' && (
              <CustomerAccountView onOpenMemberQr={() => setIsMemberQrOpen(true)} />
            )}
          </main>

          <MobileBottomNav
            onOpenCart={() => {
              setCartVoucherCode(null);
              setIsCartOpen(true);
            }}
          />

          {/* Customer Modals & Drawers */}
          <BranchSelectorModal
            isOpen={isBranchModalOpen}
            onClose={() => setIsBranchModalOpen(false)}
          />
          <BarcodeScannerModal
            isOpen={isScannerOpen}
            onClose={() => setIsScannerOpen(false)}
          />
          <MemberQrModal
            isOpen={isMemberQrOpen}
            onClose={() => setIsMemberQrOpen(false)}
          />
          <ProductDetailModal
            product={selectedProduct}
            onClose={() => setSelectedProduct(null)}
          />
          <CartCheckoutDrawer
            isOpen={isCartOpen}
            initialVoucherCode={cartVoucherCode}
            onClose={() => {
              setIsCartOpen(false);
              setCartVoucherCode(null);
            }}
          />
        </div>
      ) : mode === 'branch_admin' ? (
        <main id="main-content" className="min-h-[calc(100vh-49px)] bg-[#F1F5F9]">
          <BranchAdminDashboard />
        </main>
      ) : (
        <main id="main-content" className="min-h-[calc(100vh-49px)] bg-[#F1F5F9]">
          <OwnerDashboard />
        </main>
      )}
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <FreshStoreProvider>
        <FreshGroupShell />
      </FreshStoreProvider>
    </MotionConfig>
  );
}
