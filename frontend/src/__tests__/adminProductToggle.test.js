import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AdminPanel from '../views/AdminPanel';

const mockEditProduct = vi.fn().mockResolvedValue();

vi.mock('../contexts/ProductContext', () => ({
  useProducts: () => ({
    products: [
      {
        id: 'prod_1',
        name: 'F1 Hybrid Tomato Seeds',
        category: 'Vegetable Seeds',
        price: 185,
        inStock: true,
        imageUrl: '/images/products/hybrid-tomato-seeds.png',
      },
      {
        id: 'prod_2',
        name: 'Neem Oil 500ml',
        category: 'Bio-Pesticides',
        price: 240,
        inStock: false,
        imageUrl: '/images/products/neem-oil-500ml.png',
      },
    ],
    loading: false,
    error: null,
    deleteProduct: vi.fn(),
    editProduct: mockEditProduct,
    categories: ['Vegetable Seeds', 'Bio-Pesticides'],
    customCategories: [],
    addCategory: vi.fn(),
    deleteCategory: vi.fn(),
  }),
}));

vi.mock('../config/firebase', () => ({
  db: {},
  realtimeDb: {},
}));

vi.mock('firebase/database', () => ({
  ref: vi.fn((_, path) => ({ path })),
  get: vi.fn().mockResolvedValue({ exists: () => false, val: () => null }),
  onValue: vi.fn((_, cb) => {
    cb({ exists: () => false, val: () => null });
    return vi.fn();
  }),
  update: vi.fn().mockResolvedValue(),
  remove: vi.fn().mockResolvedValue(),
}));

vi.mock('firebase/firestore', () => ({
  collection: vi.fn(),
  getDocs: vi.fn().mockResolvedValue({ docs: [] }),
}));

vi.mock('../components/AdminAddProductModal', () => ({
  default: ({ isOpen }) => (isOpen ? <div data-testid="edit-modal">Edit Agricultural Product</div> : null),
}));

vi.mock('../components/AnnouncementManager', () => ({
  default: () => null,
}));

vi.mock('../components/AdminCouponManager', () => ({
  default: () => null,
}));

vi.mock('../components/AdminHomeShowcaseManager', () => ({
  default: () => null,
}));

describe('AdminPanel Product Card Availability Toggle', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders switch controls for Available and Out of Stock and toggles without opening Edit modal', async () => {
    render(<AdminPanel onLogout={vi.fn()} />);

    const tomatoSwitch = screen.getByRole('switch', {
      name: /Toggle availability for F1 Hybrid Tomato Seeds/i,
    });
    const neemSwitch = screen.getByRole('switch', {
      name: /Toggle availability for Neem Oil 500ml/i,
    });

    expect(tomatoSwitch).toHaveAttribute('aria-checked', 'true');
    expect(neemSwitch).toHaveAttribute('aria-checked', 'false');

    fireEvent.click(tomatoSwitch);

    await waitFor(() => {
      expect(mockEditProduct).toHaveBeenCalledWith(
        'prod_1',
        expect.objectContaining({
          id: 'prod_1',
          inStock: false,
        })
      );
    });

    // Clicking the card switch must NOT open the Edit modal
    expect(screen.queryByTestId('edit-modal')).not.toBeInTheDocument();

    fireEvent.click(neemSwitch);
    await waitFor(() => {
      expect(mockEditProduct).toHaveBeenCalledWith(
        'prod_2',
        expect.objectContaining({
          id: 'prod_2',
          inStock: true,
        })
      );
    });
  });
});
