import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import ProductCard from '../components/ProductCard';

// Mock ProductContext
vi.mock('../contexts/ProductContext', () => ({
  useProducts: () => ({
    getItemQuantity: vi.fn(() => 0),
    addToCart: vi.fn(),
    updateCartQuantity: vi.fn(),
    removeFromCart: vi.fn(),
  }),
}));

describe('ProductCard Component', () => {
  const sampleProduct = {
    id: 'prod-seed-1',
    name: 'Hybrid F1 Royal Red Tomato Seeds',
    packSize: '10g Pouch (~3,000 seeds)',
    price: 145,
    mrp: 180,
    discount: '19% OFF',
    deliveryTime: '⚡ Fast Dispatch',
    rating: 4.8,
    reviewsCount: 1420,
    inStock: true,
    isOrganic: true,
    imageUrl: '/images/products/hybrid-tomato-seeds.png',
  };

  it('renders agri product name, pack size, price, and MRP strikethrough', () => {
    render(<ProductCard product={sampleProduct} onSelectProduct={vi.fn()} />);

    expect(screen.getByText('Hybrid F1 Royal Red Tomato Seeds')).toBeInTheDocument();
    expect(screen.getByText('10g Pouch (~3,000 seeds)')).toBeInTheDocument();
    expect(screen.getByText('₹145')).toBeInTheDocument();
    expect(screen.getByText('₹180')).toBeInTheDocument();
  });

  it('displays the express delivery badge and discount tag', () => {
    render(<ProductCard product={sampleProduct} onSelectProduct={vi.fn()} />);

    expect(screen.getByText('⚡ Fast Dispatch')).toBeInTheDocument();
    expect(screen.getByText('19% OFF')).toBeInTheDocument();
  });

  it('renders the ADD action button', () => {
    render(<ProductCard product={sampleProduct} onSelectProduct={vi.fn()} />);

    const addButton = screen.getByRole('button', { name: /add to cart/i });
    expect(addButton).toBeInTheDocument();
  });

  it('compacts long delivery time labels on mobile cards to avoid truncation', () => {
    const longDeliveryProduct = {
      ...sampleProduct,
      deliveryTime: '⚡ Fast Farm Dispatch',
    };
    render(<ProductCard product={longDeliveryProduct} onSelectProduct={vi.fn()} />);

    expect(screen.getByText('⚡ Fast Dispatch')).toBeInTheDocument();
  });

  it('shows "No reviews" without fake 5.0 stars when a product has 0 reviews', () => {
    const unreviewedProduct = {
      ...sampleProduct,
      rating: 0,
      reviewCount: 0,
    };
    render(<ProductCard product={unreviewedProduct} onSelectProduct={vi.fn()} />);

    expect(screen.getByText('No reviews')).toBeInTheDocument();
    expect(screen.queryByText('5.0')).toBeNull();
  });

  it('displays Out of Stock overlay and disables Add to Cart when inStock is false', () => {
    const outOfStockProduct = {
      ...sampleProduct,
      inStock: false,
    };
    render(<ProductCard product={outOfStockProduct} onViewDetails={vi.fn()} />);

    expect(screen.getAllByText('Out of Stock').length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByRole('button', { name: /Add to Cart/i })).not.toBeInTheDocument();
  });
});
