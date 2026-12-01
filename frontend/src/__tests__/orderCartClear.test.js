import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import CartPage from '../views/CartPage';

const mockPush = vi.fn();
const mockSearchParams = new URLSearchParams();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  useSearchParams: () => mockSearchParams,
  usePathname: () => '/cart',
}));

vi.mock('../components/Navbar', () => ({
  default: () => <nav data-testid="mock-navbar" />,
}));

vi.mock('../components/Footer', () => ({
  default: () => <footer data-testid="mock-footer" />,
}));

const mockAuthState = {
  user: { uid: 'test-user-1', email: 'kisan@agrimart.farm', displayName: 'Shubh Porwal' },
  isAuthenticated: true,
};
vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => mockAuthState,
}));

const mockLocationState = {
  location: { name: 'Model Town, Phagwara', distanceKm: 3.5 },
  isServiceable: true,
  setLocationModalOpen: vi.fn(),
  primaryHub: { name: 'AgriMart Kisan Hub @ LPU' },
};
vi.mock('../contexts/LocationContext', () => ({
  useLocationContext: () => mockLocationState,
}));

const mockCouponState = {
  activeCoupons: [],
  validateCoupon: () => ({ valid: false, error: 'Invalid' }),
};
vi.mock('../contexts/CouponContext', () => ({
  useCoupons: () => mockCouponState,
}));

const mockLanguageState = {
  t: (k) => k,
  isHindi: false,
  translateCategory: (c) => c,
};
vi.mock('../contexts/LanguageContext', () => ({
  useLanguage: () => mockLanguageState,
}));

const mockClearCart = vi.fn();
const mockCartItems = [
  {
    id: 'seed-1',
    name: 'Hybrid Tomato Seeds',
    price: 450,
    mrp: 600,
    quantity: 2,
    packSize: '100g',
    category: 'Vegetable Seeds',
    imageUrl: '/images/products/hybrid-tomato-seeds.png',
  },
];
const mockProductState = {
  cartItems: mockCartItems,
  removeFromCart: vi.fn(),
  updateCartQuantity: vi.fn(),
  clearCart: mockClearCart,
  storageHydrated: true,
};
vi.mock('../contexts/ProductContext', () => ({
  useProducts: () => mockProductState,
}));

const mockSet = vi.fn().mockResolvedValue();
const mockPushRef = vi.fn().mockReturnValue({ key: 'order-key-123' });
const mockGet = vi.fn().mockResolvedValue({ exists: () => false });

vi.mock('../config/firebase', () => ({
  auth: {
    currentUser: { uid: 'test-user-1', email: 'kisan@agrimart.farm', displayName: 'Shubh Porwal' },
  },
  realtimeDb: {},
}));

vi.mock('firebase/database', () => ({
  ref: vi.fn(),
  push: (...args) => mockPushRef(...args),
  set: (...args) => mockSet(...args),
  get: (...args) => mockGet(...args),
}));

describe('CartPage Order Confirmation & Cart Clearing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    window.scrollTo = vi.fn();
    global.fetch = vi.fn();
  });

  it('clears the cart when a Cash on Delivery (COD) order is confirmed', async () => {
    render(<CartPage />);

    fireEvent.click(screen.getByRole('button', { name: /Proceed to Delivery & Payment/i }));

    fireEvent.change(screen.getByPlaceholderText('Enter your full name'), {
      target: { value: 'Shubh Porwal' },
    });
    fireEvent.change(screen.getByPlaceholderText('10-digit mobile number'), {
      target: { value: '9876543210' },
    });
    fireEvent.change(screen.getByPlaceholderText('e.g. Model Town, Phagwara'), {
      target: { value: 'Model Town, Phagwara' },
    });
    fireEvent.change(screen.getByPlaceholderText('6-digit PIN'), {
      target: { value: '144401' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Place COD Order/i }));

    await waitFor(() => {
      expect(screen.getByText('Order Confirmed!')).toBeInTheDocument();
    });

    expect(mockClearCart).toHaveBeenCalledTimes(1);
    expect(mockSet).toHaveBeenCalled();
  });

  it('clears the cart when an Online (Razorpay) order is confirmed', async () => {
    global.fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          orderId: 'order_Test1234567890',
          amount: 95400,
          currency: 'INR',
          key: 'rzp_test_U6jrzI82IFq93k',
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          paymentId: 'pay_OnlineSuccess123',
        }),
      });

    window.Razorpay = vi.fn(function (options) {
      this.on = vi.fn();
      this.open = () => {
        options.handler({
          razorpay_order_id: 'order_Test1234567890',
          razorpay_payment_id: 'pay_OnlineSuccess123',
          razorpay_signature: 'sig_abc123',
        });
      };
    });

    render(<CartPage />);

    fireEvent.click(screen.getByRole('button', { name: /Proceed to Delivery & Payment/i }));

    // Switch to Online Payment
    fireEvent.click(screen.getByText('Online Payment'));

    fireEvent.change(screen.getByPlaceholderText('Enter your full name'), {
      target: { value: 'Shubh Porwal' },
    });
    fireEvent.change(screen.getByPlaceholderText('10-digit mobile number'), {
      target: { value: '9876543210' },
    });
    fireEvent.change(screen.getByPlaceholderText('e.g. Model Town, Phagwara'), {
      target: { value: 'Model Town, Phagwara' },
    });
    fireEvent.change(screen.getByPlaceholderText('6-digit PIN'), {
      target: { value: '144401' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Pay Online/i }));

    await waitFor(() => {
      expect(screen.getByText('Order Confirmed!')).toBeInTheDocument();
    });

    expect(mockClearCart).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Order ID: pay_OnlineSuccess123/i)).toBeInTheDocument();
  });
});
