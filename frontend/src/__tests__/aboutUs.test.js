import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import AboutUsPage from '../views/AboutUsPage';

// Mock Next.js navigation
const mockPush = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/about-us',
}));

// Mock Navbar & Footer to keep view tests isolated
vi.mock('../components/Navbar', () => ({
  default: () => <nav data-testid="mock-navbar" />,
}));

vi.mock('../components/Footer', () => ({
  default: () => <footer data-testid="mock-footer" />,
}));

describe('AboutUsPage Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders hero headline, mission, and toll-free helpline', () => {
    render(<AboutUsPage />);

    expect(screen.getByText(/Protecting India's Farmers From Counterfeits/i)).toBeInTheDocument();
    expect(screen.getAllByText(/1800-AGRI-MART/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/250,000\+/i)).toBeInTheDocument();
  });

  it('renders the four pillars of AgriMart', () => {
    render(<AboutUsPage />);

    expect(screen.getByText('Breeder Direct Contracts')).toBeInTheDocument();
    expect(screen.getByText('Dual Lab Batch Testing')).toBeInTheDocument();
    expect(screen.getByText('Cold Dark Store Hubs')).toBeInTheDocument();
    expect(screen.getByText('Direct Farm Dispatch')).toBeInTheDocument();
  });

  it('renders the Etawah Uttar Pradesh regional dark store hub as default and excludes Punjab hub', () => {
    render(<AboutUsPage />);

    // Etawah UP hub is active by default
    expect(screen.getByText(/AgriMart Kisan Hub #01 \(Etawah, Uttar Pradesh\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Civil Lines, Near Agriculture Mandi/i)).toBeInTheDocument();

    // No Punjab hub exists
    expect(screen.queryByText(/Lovely Professional University Agro Corridor/i)).toBeNull();
  });

  it('renders certifications and Etawah UP farmer testimonials only', () => {
    render(<AboutUsPage />);

    // Certifications
    expect(screen.getByText(/Seed Act 1966 & Rules 1968/i)).toBeInTheDocument();
    expect(screen.getByText(/Fertilizer Control Order \(FCO\) 1985/i)).toBeInTheDocument();

    // Etawah UP Farmer Testimonials only
    expect(screen.getByText(/Rameshwar Dayal Yadav/i)).toBeInTheDocument();
    expect(screen.getByText(/Brijesh Kumar Tiwari/i)).toBeInTheDocument();
    expect(screen.getByText(/Sunita Verma/i)).toBeInTheDocument();
    expect(screen.queryByText(/Sardar Gurpreet Singh/i)).toBeNull();
    expect(screen.queryByText(/Harjit Kaur/i)).toBeNull();
  });
});
