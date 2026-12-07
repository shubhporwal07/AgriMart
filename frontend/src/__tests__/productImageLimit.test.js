import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AdminAddProductModal from '../components/AdminAddProductModal';

const mockAddProduct = vi.fn().mockResolvedValue();
const mockUpdateProduct = vi.fn().mockResolvedValue();

vi.mock('../contexts/ProductContext', () => ({
  useProducts: () => ({
    addProduct: mockAddProduct,
    editProduct: mockUpdateProduct,
    categories: ['Vegetable Seeds'],
    addCategory: vi.fn(),
  }),
}));

class MockFileReader {
  readAsDataURL(file) {
    setTimeout(() => {
      this.onload?.({ target: { result: `data:image/png;base64,${file.name}` } });
    }, 0);
  }
}

describe('AdminAddProductModal Image Upload Limit (Max 3 Images)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.FileReader = MockFileReader;
  });

  const makeFile = (name) => new File(['img'], name, { type: 'image/png' });

  it('caps bulk upload at 3 images, shows limit notice, and disables upload input', async () => {
    render(<AdminAddProductModal isOpen={true} onClose={vi.fn()} />);

    const input = document.getElementById('agri-image-upload');
    expect(screen.getByText('0 / 3 images')).toBeInTheDocument();

    fireEvent.change(input, {
      target: {
        files: [
          makeFile('one.png'),
          makeFile('two.png'),
          makeFile('three.png'),
          makeFile('four.png'),
        ],
      },
    });

    expect(
      await screen.findByText(/Limit is 3 images per product\. Added 3 images\./i)
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('3 / 3 images')).toBeInTheDocument();
      expect(screen.getAllByAltText('Upload')).toHaveLength(3);
    });

    expect(input).toBeDisabled();
    expect(screen.getByText(/Maximum 3 images reached/i)).toBeInTheDocument();
  });

  it('respects existing images when editing and re-enables upload after removal', async () => {
    const existingProduct = {
      id: 'prod_1',
      name: 'Hybrid Tomato Seeds',
      price: 185,
      imageUrl: '/images/products/hybrid-tomato-seeds.png',
      imageDatas: ['/img-1.png', '/img-2.png'],
    };

    render(
      <AdminAddProductModal isOpen={true} onClose={vi.fn()} editProduct={existingProduct} />
    );

    const input = document.getElementById('agri-image-upload');
    expect(screen.getByText('2 / 3 images')).toBeInTheDocument();
    expect(input).not.toBeDisabled();

    // Try adding 2 files when only 1 slot remains
    fireEvent.change(input, {
      target: {
        files: [makeFile('extra1.png'), makeFile('extra2.png')],
      },
    });

    expect(
      await screen.findByText(/Limit is 3 images per product\. Added 1 image\./i)
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('3 / 3 images')).toBeInTheDocument();
      expect(input).toBeDisabled();
    });

    // Remove one thumbnail -> slot opens back up
    const removeButtons = screen.getAllByRole('button', { name: '×' });
    fireEvent.click(removeButtons[0]);

    await waitFor(() => {
      expect(screen.getByText('2 / 3 images')).toBeInTheDocument();
      expect(input).not.toBeDisabled();
    });
  });
});
