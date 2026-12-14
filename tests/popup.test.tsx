import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../src/popup/App';

describe('Popup UI & Live Preview', () => {
  it('renders controls, updates live preview immediately, and resets settings', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('ReadForAll')).toBeInTheDocument();
    });

    const preview = screen.getByTestId('live-preview-box');

    // Change font family to OpenDyslexic
    fireEvent.click(screen.getByRole('radio', { name: /OpenDyslexic/i }));
    await waitFor(() => {
      expect(preview.style.fontFamily).toContain('OpenDyslexic');
    });

    // Change font size slider
    const fontSizeSlider = screen.getByLabelText('Font size');
    fireEvent.change(fontSizeSlider, { target: { value: '24' } });
    await waitFor(() => {
      expect(preview.style.fontSize).toBe('24px');
    });

    // Change letter spacing slider
    const letterSlider = screen.getByLabelText('Letter spacing');
    fireEvent.change(letterSlider, { target: { value: '0.12' } });
    await waitFor(() => {
      expect(preview.style.letterSpacing).toBe('0.12em');
    });

    // Change theme to Warm Sepia
    fireEvent.click(screen.getByRole('radio', { name: /Warm Sepia/i }));
    await waitFor(() => {
      expect(preview.style.backgroundColor).toBe('rgb(251, 247, 238)');
    });

    // Reset settings restores defaults
    fireEvent.click(screen.getByRole('button', { name: /Reset settings/i }));
    await waitFor(() => {
      expect(preview.style.fontSize).toBe('18px');
      expect(preview.style.fontFamily).toContain('Atkinson Hyperlegible');
    });
  });
});
