import type { BootstrapPayload, CitedArticle, QuestionRecord, SessionUser, Stage, Article, Contact } from './types';

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    ...init,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || data.error || `请求失败 (${res.status})`);
  }
  return data as T;
}

export const api = {
  me: () =>
    request<{ user: SessionUser | null; authMode: string; aiEnabled: boolean }>('/api/auth/me'),

  sendOtp: (phone: string) =>
    request<{ ok: boolean; message: string; demoOtp?: string }>('/api/auth/send-otp', {
      method: 'POST',
      body: JSON.stringify({ phone }),
    }),

  login: (phone: string, code: string) =>
    request<{ ok: boolean; user: SessionUser; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ phone, code }),
    }),

  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  bootstrap: () => request<BootstrapPayload>('/api/handbook/bootstrap'),

  toggleChecklist: (itemId: string, completed: boolean) =>
    request<{ ok: boolean }>('/api/checklist/toggle', {
      method: 'POST',
      body: JSON.stringify({ itemId, completed }),
    }),

  submitQuestion: (category: string, question: string) =>
    request<{ ok: boolean; item: QuestionRecord }>('/api/questions', {
      method: 'POST',
      body: JSON.stringify({ category, question }),
    }),

  askAi: (question: string) =>
    request<{ answer: string; mode: 'llm' | 'local-rag'; citations: CitedArticle[] }>('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ question }),
    }),

  adminOverview: () =>
    request<{
      stages: Stage[];
      articles: Article[];
      questions: QuestionRecord[];
      contacts: Contact[];
    }>('/api/admin/overview'),

  adminSaveArticle: (payload: {
    id?: string;
    stageId: string;
    title: string;
    summary: string;
    content: string;
    tags: string;
    isHot: boolean;
    readMinutes: number;
  }) =>
    request<{ ok: boolean; id: string }>('/api/admin/articles', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminDeleteArticle: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/articles/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  adminReplyQuestion: (id: string, reply: string) =>
    request<{ ok: boolean }>(`/api/admin/questions/${encodeURIComponent(id)}/reply`, {
      method: 'POST',
      body: JSON.stringify({ reply }),
    }),

  adminSaveContact: (payload: Partial<Contact>) =>
    request<{ ok: boolean; id: string }>('/api/admin/contacts', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminDeleteContact: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/contacts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};
