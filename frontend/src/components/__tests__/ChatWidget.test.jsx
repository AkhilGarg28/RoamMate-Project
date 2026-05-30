import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import ChatWidget from '../ChatWidget.jsx';

const openChat = () => {
  fireEvent.click(screen.getByLabelText('Open travel assistant'));
};

const sendMessage = (message) => {
  const input = screen.getByPlaceholderText('Ask me anything about travel...');
  fireEvent.change(input, { target: { value: message } });
  fireEvent.click(screen.getByRole('button', { name: 'send' }));
};

const mockFetchResponse = (payload, ok = true) => ({
  ok,
  json: vi.fn().mockResolvedValue(payload)
});

describe('ChatWidget AI backend integration', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('roammate_token', 'test-token');
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('shows a typing indicator while waiting for the AI response', async () => {
    let resolveFetch;
    fetch.mockReturnValue(new Promise(resolve => {
      resolveFetch = resolve;
    }));

    const { container } = render(<ChatWidget />);
    openChat();
    sendMessage('Plan a weekend in Jaipur');

    expect(container.querySelector('.typing-indicator')).toBeInTheDocument();

    resolveFetch(mockFetchResponse({
      success: true,
      data: { response: 'Spend one day around Amer Fort and one day in the old city.' }
    }));

    await screen.findByText('Spend one day around Amer Fort and one day in the old city.');
  });

  it('calls the normalized backend AI chat endpoint', async () => {
    fetch.mockResolvedValue(mockFetchResponse({
      success: true,
      data: { response: 'Use local transport and group sights by neighborhood.' }
    }));

    render(<ChatWidget />);
    openChat();
    sendMessage('How should I plan Tokyo?');

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        'http://localhost:5000/api/ai/chat',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            Authorization: 'Bearer test-token'
          })
        })
      );
    });

    const requestBody = JSON.parse(fetch.mock.calls[0][1].body);
    expect(requestBody.message).toBe('How should I plan Tokyo?');
  });

  it('shows a user-friendly error when the backend fails', async () => {
    fetch.mockResolvedValue(mockFetchResponse({ success: false, error: 'Backend failed' }, false));

    render(<ChatWidget />);
    openChat();
    sendMessage('Plan a trip');

    expect(await screen.findByText('Sorry, I encountered an error. Please try again.')).toBeInTheDocument();
  });

  it('requires login before calling the AI chat endpoint', async () => {
    localStorage.removeItem('roammate_token');

    render(<ChatWidget />);
    openChat();
    sendMessage('Where should I go?');

    expect(await screen.findByText('🔒 Your session has expired. Please log in again to use the chat.')).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });
});
