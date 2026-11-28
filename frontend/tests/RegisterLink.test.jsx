import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import '@testing-library/jest-dom';
import RegisterLink from '../src/components/RegisterLink';

describe('RegisterLink', () => {
  it('opens the event\'s registration form in a new tab', () => {
    render(<RegisterLink event={{ _id: 'e1', registrationLink: 'https://forms.gle/abc123' }} />);
    const link = screen.getByRole('link', { name: /Register/ });
    expect(link).toHaveAttribute('href', 'https://forms.gle/abc123');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('shows a disabled button when the event has no link yet', () => {
    render(<RegisterLink event={{ _id: 'e1' }} />);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Register/ })).toBeDisabled();
  });

  it.each(['javascript:alert(1)', 'http://forms.gle/abc', 'forms.gle/abc'])(
    'refuses unsafe or non-https link %s',
    (registrationLink) => {
      render(<RegisterLink event={{ _id: 'e1', registrationLink }} />);
      expect(screen.queryByRole('link')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Register/ })).toBeDisabled();
    }
  );
});
