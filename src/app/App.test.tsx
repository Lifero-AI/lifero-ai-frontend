import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as auth from '../services/auth';
import App from './App';

vi.mock('../services/auth');

describe('App', () => {
  beforeEach(() => {
    vi.mocked(auth.fetchMe).mockResolvedValue(null);
  });

  it('mounts with its providers and shows the home page', async () => {
    render(<App />);

    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect((await screen.findAllByRole('link', { name: /Créer mon compte/ })).length).toBeGreaterThan(0);
  });
});
