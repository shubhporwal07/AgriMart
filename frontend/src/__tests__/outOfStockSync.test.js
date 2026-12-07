import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ProductProvider, useProducts } from '../contexts/ProductContext';

let mockRtdbProducts = {};
const listeners = new Map();

const assertValidRtdbKeys = (obj) => {
  if (!obj || typeof obj !== 'object') return;
  for (const [k, v] of Object.entries(obj)) {
    if (/[.#$\[\]/]/.test(k)) {
      throw new Error(`Invalid RTDB key: ${k}`);
    }
    if (v && typeof v === 'object') assertValidRtdbKeys(v);
  }
};

const notifyPath = (path) => {
  const fns = listeners.get(path) || [];
  const val = path === 'products' ? (Object.keys(mockRtdbProducts).length ? mockRtdbProducts : null) : null;
  fns.forEach((cb) =>
    cb({
      exists: () => val !== null,
      val: () => val,
    })
  );
};

vi.mock('../config/firebase', () => ({
  realtimeDb: {},
}));

vi.mock('firebase/database', () => ({
  ref: vi.fn((_, path) => ({ path })),
  get: vi.fn(() => Promise.resolve({ exists: () => false, val: () => null })),
  onValue: vi.fn((refObj, cb) => {
    const list = listeners.get(refObj.path) || [];
    list.push(cb);
    listeners.set(refObj.path, list);
    if (refObj.path === 'products') {
      const val = Object.keys(mockRtdbProducts).length ? mockRtdbProducts : null;
      cb({ exists: () => val !== null, val: () => val });
    } else {
      cb({ exists: () => false, val: () => null });
    }
    return () => {};
  }),
  update: vi.fn((refObj, payload) => {
    assertValidRtdbKeys(payload);
    if (refObj.path.startsWith('products/')) {
      const id = refObj.path.split('/')[1];
      mockRtdbProducts[id] = payload;
      notifyPath('products');
    }
    return Promise.resolve();
  }),
  set: vi.fn((refObj, payload) => {
    assertValidRtdbKeys(payload);
    return Promise.resolve();
  }),
  push: vi.fn(() => ({ key: 'new_prod_1' })),
  remove: vi.fn(() => Promise.resolve()),
}));

function TestHarness() {
  const { products, editProduct, loading } = useProducts();
  const tomato = products.find((p) => p.id === 'agri-hybrid-tomato-seeds');
  const orderIds = products.map((p) => p.id).join(',');

  return (
    <div>
      <span data-testid="tomato-stock">{tomato ? String(tomato.inStock) : 'missing'}</span>
      <span data-testid="grid-loading">{String(loading)}</span>
      <span data-testid="product-order">{orderIds}</span>
      <button
        type="button"
        onClick={() => tomato && editProduct(tomato.id, { ...tomato, inStock: !tomato.inStock })}
      >
        Toggle Tomato
      </button>
    </div>
  );
}

describe('ProductContext RTDB Stock Sync & Key Sanitization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    listeners.clear();
    mockRtdbProducts = {};
  });

  it('sanitizes invalid "/" RTDB keys, keeps card order identical, and avoids loading skeleton flash on toggle', async () => {
    render(
      <ProductProvider>
        <TestHarness />
      </ProductProvider>
    );

    const initialOrder = screen.getByTestId('product-order').textContent;
    expect(screen.getByTestId('tomato-stock')).toHaveTextContent('true');
    expect(screen.getByTestId('grid-loading')).toHaveTextContent('false');

    fireEvent.click(screen.getByRole('button', { name: 'Toggle Tomato' }));

    // Should update synchronously in-place without flashing loading=true or changing card order
    expect(screen.getByTestId('grid-loading')).toHaveTextContent('false');
    expect(screen.getByTestId('product-order')).toHaveTextContent(initialOrder);

    await waitFor(() => {
      expect(mockRtdbProducts['agri-hybrid-tomato-seeds']).toBeDefined();
      expect(mockRtdbProducts['agri-hybrid-tomato-seeds'].inStock).toBe(false);
    });

    // Slash key "Seed Rate / Acre" should be sanitized so Firebase RTDB accepts the update
    expect(mockRtdbProducts['agri-hybrid-tomato-seeds'].nutritionalFacts['Seed Rate per Acre']).toBe(
      '40–50 grams (Nursery)'
    );
    expect(screen.getByTestId('tomato-stock')).toHaveTextContent('false');
    expect(screen.getByTestId('product-order')).toHaveTextContent(initialOrder);

    // Toggle back to Available -> order still stays identical
    fireEvent.click(screen.getByRole('button', { name: 'Toggle Tomato' }));
    await waitFor(() => {
      expect(mockRtdbProducts['agri-hybrid-tomato-seeds'].inStock).toBe(true);
    });
    expect(screen.getByTestId('product-order')).toHaveTextContent(initialOrder);
  });
});
