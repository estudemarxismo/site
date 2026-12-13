import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { HealthBadge } from '../../src/components/islands/HealthBadge';

describe('HealthBadge smoke test', () => {
  it('renders accessible status badge with label', () => {
    render(<HealthBadge label="Fundação técnica ativa" />);
    const badge = screen.getByRole('status');
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveTextContent('Fundação técnica ativa');
  });
});
