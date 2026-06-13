import { Session, Message, ConnectionMetric } from '../types';

const API_BASE = '/api';

export const ApiService = {
  // SET AND GET TOKEN CONVENIENCES
  setToken(token: string) {
    localStorage.setItem('sv_jwt', token);
  },

  getToken(): string | null {
    return localStorage.getItem('sv_jwt');
  },

  clearToken() {
    localStorage.removeItem('sv_jwt');
    localStorage.removeItem('sv_user');
  },

  setUser(user: { id: string; name: string; role: 'AGENT' | 'CUSTOMER' }) {
    localStorage.setItem('sv_user', JSON.stringify(user));
  },

  getUser(): { id: string; name: string; role: 'AGENT' | 'CUSTOMER' } | null {
    const raw = localStorage.getItem('sv_user');
    return raw ? JSON.parse(raw) : null;
  },

  // COMMON FETCH HEADERS MAPPING
  getHeaders(): HeadersInit {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };
    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  },

  // 1. AUTH API
  async agentLogin(name: string): Promise<{ token: string; user: any }> {
    const res = await fetch(`${API_BASE}/auth/agent-login`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ name }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Agent login failed');
    }
    const data = await res.json();
    this.setToken(data.token);
    this.setUser(data.user);
    return data;
  },

  // 2. SESSION API
  async createSession(): Promise<Session> {
    const res = await fetch(`${API_BASE}/session/create`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to create support session');
    }
    return res.json();
  },

  async joinSession(inviteToken: string, customerName: string): Promise<{ token: string; session: Session; user: any }> {
    const res = await fetch(`${API_BASE}/session/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }, // fresh anonymous join
      body: JSON.stringify({ inviteToken, customerName }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to join support session');
    }
    const data = await res.json();
    this.setToken(data.token);
    this.setUser(data.user);
    return data;
  },

  async endSession(sessionId: string): Promise<Session> {
    const res = await fetch(`${API_BASE}/session/end`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ sessionId }),
    });
    if (!res.ok) {
      throw new Error('Failed to end support session');
    }
    return res.json();
  },

  async getSessionHistory(): Promise<Session[]> {
    const res = await fetch(`${API_BASE}/session/history`, {
      method: 'GET',
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      throw new Error('Failed to fetch session history');
    }
    return res.json();
  },

  async getSessionById(sessionId: string): Promise<Session> {
    const res = await fetch(`${API_BASE}/session/${sessionId}`, {
      method: 'GET',
      headers: this.getHeaders(),
    });
    if (!res.ok) {
       throw new Error('Failed to fetch session details');
    }
    return res.json();
  },

  // 3. CHAT API
  async getMessages(sessionId: string): Promise<Message[]> {
    const res = await fetch(`${API_BASE}/chat/${sessionId}`, {
      method: 'GET',
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      throw new Error('Failed to fetch call messages');
    }
    return res.json();
  },

  // 4. METRICS API
  async getMetrics(): Promise<ConnectionMetric> {
    const res = await fetch(`${API_BASE}/metrics`, {
      method: 'GET',
    });
    if (!res.ok) {
      throw new Error('Failed to retrieve system metrics');
    }
    return res.json();
  }
};
