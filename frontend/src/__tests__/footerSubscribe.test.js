import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Footer from '../components/Footer';

vi.mock('../components/FeedbackWidget', () => ({
  default: ({ label }) => <button type="button">{label || 'Feedback'}</button>,
}));

const mockGet = vi.fn();
const mockSet = vi.fn();
const mockPushRef = vi.fn();

vi.mock('../config/firebase', () => ({
  realtimeDb: {},
}));

vi.mock('firebase/database', () => ({
  ref: vi.fn((_, path) => ({ path })),
  get: (...args) => mockGet(...args),
  push: (...args) => mockPushRef(...args),
  set: (...args) => mockSet(...args),
}));

describe('Footer Weekly Updates Subscription', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGet.mockResolvedValue({ exists: () => false, val: () => null });
    mockPushRef.mockReturnValue({ key: 'sub_key_123' });
    mockSet.mockResolvedValue();
  });

  it('saves a valid email subscriber to RTDB subscribers and shows confirmation', async () => {
    render(<Footer />);

    const input = screen.getByPlaceholderText(/Enter mobile or email/i);
    const submitBtn = screen.getByRole('button', { name: /subscribe/i });

    fireEvent.change(input, { target: { value: '  Kisan.User@Example.COM  ' } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockSet).toHaveBeenCalledTimes(1);
    });

    expect(mockSet).toHaveBeenCalledWith(
      { key: 'sub_key_123' },
      expect.objectContaining({
        id: 'sub_key_123',
        email: 'kisan.user@example.com',
        contactType: 'email',
        source: 'Footer Newsletter',
        subscribedAt: expect.any(String),
      })
    );
    expect(await screen.findByText(/Subscription confirmed! Weekly alerts enabled\./i)).toBeInTheDocument();
  });

  it('normalizes and saves a valid 10-digit Indian mobile number', async () => {
    render(<Footer />);

    const input = screen.getByPlaceholderText(/Enter mobile or email/i);
    fireEvent.change(input, { target: { value: '+91 98765-43210' } });
    fireEvent.click(screen.getByRole('button', { name: /subscribe/i }));

    await waitFor(() => {
      expect(mockSet).toHaveBeenCalledTimes(1);
    });

    expect(mockSet).toHaveBeenCalledWith(
      { key: 'sub_key_123' },
      expect.objectContaining({
        email: '9876543210',
        contactType: 'mobile',
      })
    );
  });

  it('shows validation error for invalid email or mobile and skips database write', async () => {
    render(<Footer />);

    const input = screen.getByPlaceholderText(/Enter mobile or email/i);
    fireEvent.change(input, { target: { value: 'not-an-email' } });
    fireEvent.click(screen.getByRole('button', { name: /subscribe/i }));

    expect(
      await screen.findByText(/Please enter a valid email address or 10-digit mobile number\./i)
    ).toBeInTheDocument();
    expect(mockSet).not.toHaveBeenCalled();
  });

  it('avoids creating a duplicate record when email is already subscribed', async () => {
    mockGet.mockResolvedValue({
      exists: () => true,
      val: () => ({
        existing_1: {
          email: 'farmer@agrimart.in',
          subscribedAt: '2026-01-01T00:00:00.000Z',
        },
      }),
    });

    render(<Footer />);

    const input = screen.getByPlaceholderText(/Enter mobile or email/i);
    fireEvent.change(input, { target: { value: 'FARMER@agrimart.in' } });
    fireEvent.click(screen.getByRole('button', { name: /subscribe/i }));

    expect(
      await screen.findByText(/You are already subscribed! Weekly alerts are active\./i)
    ).toBeInTheDocument();
    expect(mockSet).not.toHaveBeenCalled();
  });

  it('shows an error alert if saving to Firebase RTDB fails', async () => {
    mockSet.mockRejectedValue(new Error('Network error'));

    render(<Footer />);

    const input = screen.getByPlaceholderText(/Enter mobile or email/i);
    fireEvent.change(input, { target: { value: 'test@agrimart.in' } });
    fireEvent.click(screen.getByRole('button', { name: /subscribe/i }));

    expect(
      await screen.findByText(/Unable to subscribe right now\. Please try again\./i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/Subscription confirmed!/i)).not.toBeInTheDocument();
  });
});
