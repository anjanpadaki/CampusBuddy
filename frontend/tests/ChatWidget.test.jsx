import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeAll } from 'vitest';
import '@testing-library/jest-dom';
import ChatWidget from '../src/components/ChatWidget';
import { AuthContext } from '../src/context/AuthContext';
import api from '../src/api/axios';

vi.mock('../src/api/axios', () => ({ default: { post: vi.fn() } }));

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

const withAuth = (user) => (
  <AuthContext.Provider value={{ user, logout: vi.fn() }}>
    <ChatWidget />
  </AuthContext.Provider>
);

const renderWith = (user) => render(withAuth(user));

const sendMessage = (text) => {
  fireEvent.change(screen.getByLabelText('Message'), { target: { value: text } });
  fireEvent.click(screen.getByText('Send'));
};

describe('ChatWidget state isolation', () => {
  it('drops the previous user\'s conversation when a different user logs in', async () => {
    api.post.mockResolvedValueOnce({ data: { reply: 'Private reply for A' } });
    const userA = { id: 'a1', name: 'Asha Rao', role: 'student' };
    const userB = { id: 'b2', name: 'Ravi Kumar', role: 'student' };
    const { rerender } = renderWith(userA);

    fireEvent.click(screen.getByLabelText('Open assistant'));
    sendMessage('My secret question');
    await waitFor(() => expect(screen.getByText('Private reply for A')).toBeInTheDocument());

    rerender(withAuth(null)); // logout
    rerender(withAuth(userB)); // next user logs in, same tab

    fireEvent.click(screen.getByLabelText('Open assistant'));
    expect(screen.getByText(/Hi Ravi/)).toBeInTheDocument();
    expect(screen.queryByText('My secret question')).not.toBeInTheDocument();
    expect(screen.queryByText('Private reply for A')).not.toBeInTheDocument();

    api.post.mockResolvedValueOnce({ data: { reply: 'Hello B' } });
    sendMessage('Hi from B');
    await waitFor(() => expect(screen.getByText('Hello B')).toBeInTheDocument());
    expect(api.post).toHaveBeenLastCalledWith('/chat', {
      messages: [{ role: 'user', content: 'Hi from B' }]
    });
  });

  it('ignores a reply that arrives after "New chat" was clicked', async () => {
    let resolveReply;
    api.post.mockReturnValueOnce(new Promise((r) => { resolveReply = r; }));
    renderWith({ id: 'a1', name: 'Asha Rao', role: 'student' });

    fireEvent.click(screen.getByLabelText('Open assistant'));
    sendMessage('Old question');
    expect(screen.getByText('Old question')).toBeInTheDocument();

    fireEvent.click(screen.getByTitle('New chat'));
    expect(screen.queryByText('Old question')).not.toBeInTheDocument();

    resolveReply({ data: { reply: 'Late reply' } });
    // Let the resolved promise flush, then confirm nothing came back.
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.queryByText('Old question')).not.toBeInTheDocument();
    expect(screen.queryByText('Late reply')).not.toBeInTheDocument();
    expect(screen.getByText(/Hi Asha/)).toBeInTheDocument();
  });
});

describe('ChatWidget', () => {
  it('is hidden for admins and logged-out users', () => {
    const { container } = renderWith({ name: 'Admin', role: 'admin' });
    expect(container).toBeEmptyDOMElement();
  });

  it('sends a message and shows the reply', async () => {
    api.post.mockResolvedValueOnce({ data: { reply: 'The AI Hackathon fits you!' } });
    renderWith({ name: 'Asha Rao', role: 'student' });

    fireEvent.click(screen.getByLabelText('Open assistant'));
    expect(screen.getByText(/Hi Asha/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'Which event fits me?' } });
    fireEvent.click(screen.getByText('Send'));

    await waitFor(() => expect(screen.getByText('The AI Hackathon fits you!')).toBeInTheDocument());
    expect(api.post).toHaveBeenCalledWith('/chat', {
      messages: [{ role: 'user', content: 'Which event fits me?' }]
    });
  });
});
