import {
  AuthProvider,
  CartProvider,
  CurrencyProvider,
  ToastProvider,
  WishlistProvider,
} from '@/contexts';
import { AppRouter } from '@/routes';

export function App() {
  return (
    <AuthProvider>
      <CurrencyProvider>
        <CartProvider>
          <WishlistProvider>
            <ToastProvider>
              <AppRouter />
            </ToastProvider>
          </WishlistProvider>
        </CartProvider>
      </CurrencyProvider>
    </AuthProvider>
  );
}

export default App;
