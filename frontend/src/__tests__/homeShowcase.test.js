import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ProductProvider } from '../contexts/ProductContext';
import AdminHomeShowcaseManager from '../components/AdminHomeShowcaseManager';
import LandingPage from '../views/LandingPage';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('../components/Navbar', () => ({
  default: () => <nav data-testid="mock-navbar" />,
}));

vi.mock('../components/Footer', () => ({
  default: () => <footer data-testid="mock-footer" />,
}));

vi.mock('../components/UnserviceableNotice', () => ({
  default: () => null,
}));

vi.mock('../components/ProductDetailsModal', () => ({
  default: () => null,
}));

// Mock RTDB with real Firebase behavior (empty arrays [] are omitted when stored)
let mockRtdbState = {};
const listeners = new Map();

const stripRtdbEmptyArrays = (obj) => {
  if (!obj || typeof obj !== 'object') return obj;
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (Array.isArray(v) && v.length === 0) continue;
    out[k] = v;
  }
  return Object.keys(out).length > 0 ? out : null;
};

const notifyPath = (path) => {
  const fns = listeners.get(path) || [];
  const data = mockRtdbState[path] ?? null;
  fns.forEach((cb) =>
    cb({
      exists: () => data !== null && data !== undefined,
      val: () => data,
    })
  );
};

vi.mock('../config/firebase', () => ({
  realtimeDb: {},
}));

vi.mock('firebase/database', () => ({
  ref: vi.fn((_, path) => ({ path })),
  get: vi.fn((refObj) => {
    const data = mockRtdbState[refObj.path] ?? null;
    return Promise.resolve({
      exists: () => data !== null && data !== undefined,
      val: () => data,
    });
  }),
  onValue: vi.fn((refObj, cb) => {
    const list = listeners.get(refObj.path) || [];
    list.push(cb);
    listeners.set(refObj.path, list);
    const data = mockRtdbState[refObj.path] ?? null;
    cb({
      exists: () => data !== null && data !== undefined,
      val: () => data,
    });
    return () => {
      const current = listeners.get(refObj.path) || [];
      listeners.set(
        refObj.path,
        current.filter((fn) => fn !== cb)
      );
    };
  }),
  set: vi.fn((refObj, val) => {
    mockRtdbState[refObj.path] = stripRtdbEmptyArrays(val);
    notifyPath(refObj.path);
    return Promise.resolve();
  }),
  push: vi.fn(() => ({ key: 'mock_push_key' })),
  update: vi.fn(() => Promise.resolve()),
  remove: vi.fn(() => Promise.resolve()),
}));

describe('Home Screen Showcase Configuration & Limits', () => {
  const HOME_SHOWCASE_LIMITS = {
    heroDeals: 2,
    flashDeals: 6,
  };

  const simulateAddToShowcase = (currentShowcase, section, newProductId) => {
    const limit = HOME_SHOWCASE_LIMITS[section];
    if (!limit) {
      throw new Error(`Invalid showcase section: ${section}`);
    }

    const currentList = currentShowcase[section] || [];
    if (currentList.includes(newProductId)) {
      throw new Error('This product is already featured in this home screen section.');
    }

    if (currentList.length >= limit) {
      throw new Error(`Limit reached! The ${section} section cannot exceed ${limit} products. Please remove an existing item first to make room.`);
    }

    return {
      ...currentShowcase,
      [section]: [...currentList, newProductId],
    };
  };

  const simulateRemoveFromShowcase = (currentShowcase, section, productId) => {
    return {
      ...currentShowcase,
      [section]: (currentShowcase[section] || []).filter((id) => id !== productId),
    };
  };

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    listeners.clear();
    mockRtdbState = {
      'site_settings/home_showcase': {
        heroDeals: ['agri-kisan-starter-kit', 'agri-soil-booster-combo'],
        flashDeals: ['agri-hybrid-tomato-seeds', 'agri-teja-chilli-seeds'],
      },
    };
  });

  it('enforces strict limit of 2 products for Hero Deals section', () => {
    const initialShowcase = {
      heroDeals: ['agri-kisan-starter-kit', 'agri-soil-booster-combo'],
      flashDeals: [],
    };

    expect(initialShowcase.heroDeals).toHaveLength(2);

    // Attempting to add a 3rd product MUST throw a rejection error
    expect(() => {
      simulateAddToShowcase(initialShowcase, 'heroDeals', 'agri-hybrid-tomato-seeds');
    }).toThrow(/Limit reached! The heroDeals section cannot exceed 2 products/);
  });

  it('enforces strict limit of 6 products for Flash Deals section', () => {
    const initialShowcase = {
      heroDeals: [],
      flashDeals: ['prod-1', 'prod-2', 'prod-3', 'prod-4', 'prod-5', 'prod-6'],
    };

    expect(initialShowcase.flashDeals).toHaveLength(6);

    // Attempting to add a 7th product MUST throw a rejection error
    expect(() => {
      simulateAddToShowcase(initialShowcase, 'flashDeals', 'prod-7');
    }).toThrow(/Limit reached! The flashDeals section cannot exceed 6 products/);
  });

  it('rejects adding duplicate products already present in the section', () => {
    const initialShowcase = {
      heroDeals: ['agri-kisan-starter-kit'],
      flashDeals: [],
    };

    expect(() => {
      simulateAddToShowcase(initialShowcase, 'heroDeals', 'agri-kisan-starter-kit');
    }).toThrow(/already featured/);
  });

  it('allows adding a new product once an existing slot is freed via removal', () => {
    let showcase = {
      heroDeals: ['agri-kisan-starter-kit', 'agri-soil-booster-combo'],
      flashDeals: [],
    };

    // Remove one product
    showcase = simulateRemoveFromShowcase(showcase, 'heroDeals', 'agri-soil-booster-combo');
    expect(showcase.heroDeals).toHaveLength(1);

    // Now adding a new product succeeds
    showcase = simulateAddToShowcase(showcase, 'heroDeals', 'agri-hybrid-tomato-seeds');
    expect(showcase.heroDeals).toHaveLength(2);
    expect(showcase.heroDeals).toContain('agri-hybrid-tomato-seeds');
  });

  it('keeps Hero Deals empty when removing all products at once via Remove All even though RTDB drops empty arrays', async () => {
    const mockToast = vi.fn();
    render(
      <ProductProvider>
        <AdminHomeShowcaseManager showToast={mockToast} />
      </ProductProvider>
    );

    expect(await screen.findByText(/\(2 products\)/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Remove All \(2\)/i }));
    fireEvent.click(await screen.findByRole('button', { name: /Yes, Remove All \(2\)/i }));

    await waitFor(() => {
      expect(screen.getByText(/\(0 products\)/i)).toBeInTheDocument();
      expect(screen.getByText(/No products currently featured in this section\./i)).toBeInTheDocument();
    });

    expect(mockRtdbState['site_settings/home_showcase'].heroDeals).toBeUndefined();
    expect(mockRtdbState['site_settings/home_showcase'].flashDeals).toEqual([
      'agri-hybrid-tomato-seeds',
      'agri-teja-chilli-seeds',
    ]);
    expect(mockRtdbState['site_settings/home_showcase'].updatedAt).toEqual(expect.any(String));
  });

  it('keeps Hero Deals empty when removing both items one by one', async () => {
    const mockToast = vi.fn();
    render(
      <ProductProvider>
        <AdminHomeShowcaseManager showToast={mockToast} />
      </ProductProvider>
    );

    expect(await screen.findByText(/\(2 products\)/i)).toBeInTheDocument();

    // Remove first item
    let removeButtons = screen.getAllByRole('button', { name: /^Remove$/i });
    fireEvent.click(removeButtons[0]);
    fireEvent.click(await screen.findByRole('button', { name: /Remove from Showcase/i }));

    await waitFor(() => {
      expect(screen.getByText(/\(1 product\)/i)).toBeInTheDocument();
    });

    // Remove second (last) item
    removeButtons = screen.getAllByRole('button', { name: /^Remove$/i });
    fireEvent.click(removeButtons[0]);
    fireEvent.click(await screen.findByRole('button', { name: /Remove from Showcase/i }));

    await waitFor(() => {
      expect(screen.getByText(/\(0 products\)/i)).toBeInTheDocument();
      expect(screen.getByText(/No products currently featured in this section\./i)).toBeInTheDocument();
    });
  });

  it('does not show removed Hero Deals on LandingPage when heroDeals is empty in RTDB', async () => {
    mockRtdbState['site_settings/home_showcase'] = {
      flashDeals: ['agri-hybrid-tomato-seeds'],
      updatedAt: '2026-12-07T05:00:00.000Z',
    };

    render(
      <ProductProvider>
        <LandingPage />
      </ProductProvider>
    );

    await waitFor(() => {
      expect(screen.queryByText(/Quick Order Kit/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Quick Order Combo/i)).not.toBeInTheDocument();
    });
  });
});
