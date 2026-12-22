// @vitest-environment jsdom
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import axios from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import App from './App';

vi.mock('axios');

const renderApp = () => render(
  <MemoryRouter initialEntries={['/']}>
    <App />
  </MemoryRouter>
);

beforeEach(() => {
  sessionStorage.clear();
  axios.get.mockResolvedValue({ data: { payload: [] } });
});

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe('logged out', () => {
  it('shows the login form and the about text', () => {
    renderApp();

    expect(screen.getByLabelText('Email address:')).toBeTruthy();
    expect(screen.getByLabelText('Password:')).toBeTruthy();
    expect(screen.getByText(/bringing together the most passionate and creative minds/)).toBeTruthy();
  });

  it('switches the form to sign-in with the extra fields', () => {
    renderApp();
    fireEvent.click(screen.getByRole('button', { name: /New user/ }));

    expect(screen.getByLabelText('Username:')).toBeTruthy();
    expect(screen.getByLabelText('First name:')).toBeTruthy();
    expect(screen.getByLabelText('Last name:')).toBeTruthy();
  });

  it('shows the server message in a toast when the login is refused', async () => {
    axios.patch.mockRejectedValue({ response: { data: { message: 'User Authentication Issue' } } });
    renderApp();

    fireEvent.change(screen.getByLabelText('Email address:'), { target: { value: 'someone@example.com' } });
    fireEvent.change(screen.getByLabelText('Password:'), { target: { value: 'not the password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Login' }));

    expect(await screen.findByText('User Authentication Issue')).toBeTruthy();
  });
});

describe('logged in', () => {
  const logIn = () => {
    sessionStorage.setItem('Suit_App_KS', 'a password');
    sessionStorage.setItem('Suit_App_UId', '1');
    sessionStorage.setItem('Suit_App_Un', 'someone');
  };

  it('shows the navigation for a session that survived a page refresh', () => {
    logIn();
    renderApp();

    expect(screen.getByRole('link', { name: 'Logout' })).toBeTruthy();
    expect(screen.queryByLabelText('Password:')).toBeNull();
  });

  it('logs out even when the page was refreshed first', async () => {
    logIn();
    renderApp();
    fireEvent.click(screen.getByRole('link', { name: 'Logout' }));

    await waitFor(() => expect(screen.getByLabelText('Password:')).toBeTruthy());
    expect(sessionStorage.getItem('Suit_App_KS')).toBeNull();
  });
});
