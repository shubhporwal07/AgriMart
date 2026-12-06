import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ProfilePage from '../views/ProfilePage';

// Mock Next.js navigation
const mockPush = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/profile',
}));

// Mock Navbar & Footer to keep view tests isolated
vi.mock('../components/Navbar', () => ({
  default: () => <nav data-testid="mock-navbar" />,
}));

vi.mock('../components/Footer', () => ({
  default: () => <footer data-testid="mock-footer" />,
}));

// Mock AuthContext
let mockUser = {
  uid: 'cust-shubh-123',
  displayName: 'Shubh Porwal',
  email: 'shubhporwal83@gmail.com',
};
vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: mockUser,
    isAuthenticated: true,
    logout: vi.fn(),
  }),
}));

// Mock LocationContext
vi.mock('../contexts/LocationContext', () => ({
  useLocationContext: () => ({
    location: { name: 'Phagwara Hub' },
    isServiceable: true,
    hubDistance: 3.2,
    presetLocations: [],
  }),
}));

// Mock ProductContext
vi.mock('../contexts/ProductContext', () => ({
  useProducts: () => ({
    cartCount: 0,
    wishlistCount: 2,
    cartTotal: 0,
    filters: {},
    setSearchQuery: vi.fn(),
    products: [],
    categories: [],
  }),
}));

// Mock Firebase
vi.mock('../config/firebase', () => ({
  db: {},
  realtimeDb: {},
}));

vi.mock('firebase/firestore', () => ({
  doc: vi.fn(),
  getDoc: vi.fn().mockResolvedValue({ exists: () => false }),
  setDoc: vi.fn().mockResolvedValue(),
}));

vi.mock('firebase/database', () => ({
  ref: vi.fn(),
  get: vi.fn().mockResolvedValue({ exists: () => false }),
  set: vi.fn().mockResolvedValue(),
}));

describe('Customer Profile Page Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('does not inject fake profile data when member has not entered details yet', () => {
    render(<ProfilePage />);

    // Auth name and email are shown
    expect(screen.getAllByText(/Shubh Porwal/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/shubhporwal83@gmail.com/i).length).toBeGreaterThan(0);

    // No fake hardcoded Aadhaar, phone, land size, or address is injected
    expect(screen.queryByText(/5849 2038 9142/)).toBeNull();
    expect(screen.queryByText(/9876543210/)).toBeNull();
    expect(screen.queryByText(/12\.5 Acres/i)).toBeNull();
    expect(screen.queryByText(/Farm No\. 14/i)).toBeNull();
    expect(screen.getAllByText(/Not provided/i).length).toBeGreaterThan(0);
  });

  it('renders user-saved profile details and toggles Aadhaar visibility when Show/Hide is clicked', () => {
    localStorage.setItem(
      'agrimart_kisan_profile_cust-shubh-123',
      JSON.stringify({
        fullName: 'Shubh Porwal',
        kisanId: 'KISAN-PB-2024-8849',
        aadhaarNumber: '5849 2038 9142',
        phone: '9876543210',
        email: 'shubhporwal83@gmail.com',
        landSize: '12.5 Acres',
        primaryCrops: 'Basmati Rice',
        farmAddress: 'Farm No. 14',
        city: 'Phagwara',
      })
    );

    render(<ProfilePage />);

    expect(screen.getAllByText('•••• •••• 9142').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/KISAN-PB-2024-8849/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/9876543210/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Farm No\. 14/i).length).toBeGreaterThan(0);

    const toggleBtns = screen.getAllByRole('button', { name: /show/i });
    fireEvent.click(toggleBtns[0]);

    expect(screen.getAllByText('5849 2038 9142').length).toBeGreaterThanOrEqual(1);
  });

  it('switches to editing mode and lets the logged-in member enter their own details', () => {
    render(<ProfilePage />);

    const editBtn = screen.getByRole('button', { name: /edit profile/i });
    fireEvent.click(editBtn);

    expect(screen.getByDisplayValue('Shubh Porwal')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /save changes/i })).toBeInTheDocument();
  });
});
