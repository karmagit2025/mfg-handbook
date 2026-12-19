import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { db, initDatabase } from './db.js';
import {
  getAuthMode,
  sendLoginOtp,
  signSessionToken,
  verifyLoginOtp,
  verifySessionToken,
  type SessionUser,
} from './auth-adapter.js';
import { askVirtualSsc } from './ai-ssc.js';

initDatabase();

type Variables = {
  user: SessionUser | null;
};

const app = new Hono<{ Variables: Variables }>();

// Auth context middleware
app.use('/api/*', async (c, next) => {
  const authHeader = c.req.header('Authorization');
  const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
  const cookieToken = getCookie(c, 'mfg_session');
  const user = verifySessionToken(bearer || cookieToken);
  c.set('user', user);
  await next();
});

function requireUser(c: { get: (k: 'user') => SessionUser | null }) {
  const user = c.get('user');
  if (!user) return null;
  return user;
}

// ================= Auth Routes =================
app.get('/api/auth/me', (c) => {
  return c.json({
    user: c.get('user'),
    authMode: getAuthMode(),
    aiEnabled: Boolean(process.env.AI_API_KEY?.trim()),
  });
});

app.post('/api/auth/send-otp', async (c) => {
  const body = await c.req.json<{ phone?: string }>().catch(() => ({} as { phone?: string }));
  const result = await sendLoginOtp(body.phone || '');
  return c.json(result, result.ok ? 200 : 400);
});

app.post('/api/auth/login', async (c) => {
  const body = await c.req
    .json<{ phone?: string; code?: string }>()
    .catch(() => ({} as { phone?: string; code?: string }));
  const result = await verifyLoginOtp(body.phone || '', body.code || '');
  if (!result.ok || !result.user) {
    return c.json({ ok: false, message: result.message || '登录失败' }, 401);
  }
  const token = signSessionToken(result.user);
  setCookie(c, 'mfg_session', token, {
    httpOnly: true,
    sameSite: 'Lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  });
  return c.json({ ok: true, user: result.user, token });
});

app.post('/api/auth/logout', (c) => {
  deleteCookie(c, 'mfg_session', { path: '/' });
  return c.json({ ok: true });
});

// ================= Handbook Content Routes =================
app.get('/api/handbook/bootstrap', (c) => {
  const user = requireUser(c);
  if (!user) return c.json({ error: '请先登录后查看公司内部员工手册' }, 401);

  const stages = db
    .prepare(
      `SELECT id, code, title, subtitle, badge, bg_color as bgColor, text_color as textColor, sort_order as sortOrder
       FROM stages ORDER BY sort_order ASC`
    )
    .all();

  const articles = db
    .prepare(
      `SELECT id, stage_id as stageId, title, summary, content, tags, is_hot as isHot,
              read_minutes as readMinutes, updated_at as updatedAt
       FROM articles ORDER BY is_hot DESC, updated_at DESC`
    )
    .all();

  const contacts = db
    .prepare('SELECT id, name, role, department, phone, wecom, scope, color FROM contacts')
    .all();

  const checklist = db
    .prepare(
      `SELECT id, phase, title, tip, article_id as articleId, sort_order as sortOrder
       FROM checklist_items ORDER BY sort_order ASC`
    )
    .all();

  const completedRows = db
    .prepare('SELECT item_id as itemId FROM checklist_progress WHERE user_id = ? AND completed = 1')
    .all(user.id) as unknown as Array<{ itemId: string }>;

  const myQuestions = db
    .prepare(
      `SELECT id, user_phone as userPhone, user_name as userName, category, question, status, reply,
              created_at as createdAt, replied_at as repliedAt
       FROM questions WHERE user_phone = ? ORDER BY created_at DESC LIMIT 20`
    )
    .all(user.phone);

  return c.json({
    stages,
    articles,
    contacts,
    checklist,
    completedChecklistIds: completedRows.map((r) => r.itemId),
    myQuestions,
  });
});

app.post('/api/checklist/toggle', async (c) => {
  const user = requireUser(c);
  if (!user) return c.json({ error: 'Unauthorized' }, 401);

  const body = await c.req.json<{ itemId?: string; completed?: boolean }>();
  if (!body.itemId) return c.json({ error: 'Missing itemId' }, 400);

  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO checklist_progress (user_id, item_id, completed, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id, item_id) DO UPDATE SET completed = excluded.completed, updated_at = excluded.updated_at`
  ).run(user.id, body.itemId, body.completed ? 1 : 0, now);

  return c.json({ ok: true });
});

app.post('/api/questions', async (c) => {
  const user = requireUser(c);
  if (!user) return c.json({ error: 'Unauthorized' }, 401);

  const body = await c.req.json<{ category?: string; question?: string }>();
  const text = (body.question || '').trim();
  if (!text) return c.json({ error: '请填写你想咨询的问题' }, 400);

  const id = `q-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toLocaleString('zh-CN', { hour12: false });
  db.prepare(
    `INSERT INTO questions (id, user_phone, user_name, category, question, status, reply, created_at, replied_at)
     VALUES (?, ?, ?, ?, ?, 'pending', '', ?, '')`
  ).run(id, user.phone, user.name, body.category || '其他咨询', text, now);

  return c.json({
    ok: true,
    item: {
      id,
      userPhone: user.phone,
      userName: user.name,
      category: body.category || '其他咨询',
      question: text,
      status: 'pending',
      reply: '',
      createdAt: now,
      repliedAt: '',
    },
  });
});

app.post('/api/ai/chat', async (c) => {
  const user = requireUser(c);
  if (!user) return c.json({ error: 'Unauthorized' }, 401);

  const body = await c.req.json<{ question?: string }>();
  const q = (body.question || '').trim();
  if (!q) return c.json({ error: '请输入你想咨询的问题' }, 400);

  const result = await askVirtualSsc(q);
  return c.json(result);
});

// ================= HR Admin Routes =================
app.use('/api/admin/*', async (c, next) => {
  const user = c.get('user');
  if (!user) return c.json({ error: '未登录' }, 401);
  if (!user.isAdmin) return c.json({ error: '需要 HR 管理员权限' }, 403);
  await next();
});

app.get('/api/admin/overview', (c) => {
  const articles = db
    .prepare(
      `SELECT id, stage_id as stageId, title, summary, content, tags, is_hot as isHot,
              read_minutes as readMinutes, updated_at as updatedAt
       FROM articles ORDER BY updated_at DESC`
    )
    .all();
  const stages = db
    .prepare(
      `SELECT id, code, title, subtitle, badge, bg_color as bgColor, text_color as textColor, sort_order as sortOrder
       FROM stages ORDER BY sort_order ASC`
    )
    .all();
  const questions = db
    .prepare(
      `SELECT id, user_phone as userPhone, user_name as userName, category, question, status, reply,
              created_at as createdAt, replied_at as repliedAt
       FROM questions ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, created_at DESC`
    )
    .all();
  const contacts = db
    .prepare('SELECT id, name, role, department, phone, wecom, scope, color FROM contacts')
    .all();

  return c.json({ stages, articles, questions, contacts });
});

app.post('/api/admin/articles', async (c) => {
  const body = await c.req.json<{
    id?: string;
    stageId: string;
    title: string;
    summary: string;
    content: string;
    tags?: string;
    isHot?: boolean;
    readMinutes?: number;
  }>();

  if (!body.stageId || !body.title?.trim() || !body.content?.trim()) {
    return c.json({ error: '所属阶段、标题和正文不能为空' }, 400);
  }

  const id = body.id?.trim() || `art-${crypto.randomUUID().slice(0, 8)}`;
  const today = new Date().toISOString().slice(0, 10);

  db.prepare(
    `INSERT INTO articles (id, stage_id, title, summary, content, tags, is_hot, read_minutes, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       stage_id = excluded.stage_id,
       title = excluded.title,
       summary = excluded.summary,
       content = excluded.content,
       tags = excluded.tags,
       is_hot = excluded.is_hot,
       read_minutes = excluded.read_minutes,
       updated_at = excluded.updated_at`
  ).run(
    id,
    body.stageId,
    body.title.trim(),
    (body.summary || body.title).trim(),
    body.content.trim(),
    (body.tags || '').trim(),
    body.isHot ? 1 : 0,
    Number(body.readMinutes) || 3,
    today
  );

  return c.json({ ok: true, id });
});

app.delete('/api/admin/articles/:id', (c) => {
  const id = c.req.param('id');
  db.prepare('DELETE FROM articles WHERE id = ?').run(id);
  return c.json({ ok: true });
});

app.post('/api/admin/questions/:id/reply', async (c) => {
  const id = c.req.param('id');
  const body = await c.req.json<{ reply?: string }>();
  const reply = (body.reply || '').trim();
  if (!reply) return c.json({ error: '回复内容不能为空' }, 400);

  const now = new Date().toLocaleString('zh-CN', { hour12: false });
  db.prepare(
    `UPDATE questions SET reply = ?, status = 'answered', replied_at = ? WHERE id = ?`
  ).run(reply, now, id);

  return c.json({ ok: true });
});

app.post('/api/admin/contacts', async (c) => {
  const body = await c.req.json<{
    id?: string;
    name: string;
    role: string;
    department: string;
    phone: string;
    wecom?: string;
    scope: string;
    color?: string;
  }>();
  if (!body.name?.trim() || !body.phone?.trim()) {
    return c.json({ error: '姓名与联系电话不能为空' }, 400);
  }
  const id = body.id?.trim() || `cnt-${crypto.randomUUID().slice(0, 8)}`;
  db.prepare(
    `INSERT INTO contacts (id, name, role, department, phone, wecom, scope, color)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       role = excluded.role,
       department = excluded.department,
       phone = excluded.phone,
       wecom = excluded.wecom,
       scope = excluded.scope,
       color = excluded.color`
  ).run(
    id,
    body.name.trim(),
    body.role?.trim() || '业务对接人',
    body.department?.trim() || '综合部',
    body.phone.trim(),
    body.wecom?.trim() || '',
    body.scope?.trim() || '',
    body.color || '#FFE600'
  );
  return c.json({ ok: true, id });
});

app.delete('/api/admin/contacts/:id', (c) => {
  db.prepare('DELETE FROM contacts WHERE id = ?').run(c.req.param('id'));
  return c.json({ ok: true });
});

// ================= Static Frontend (Production / Docker) =================
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use('/*', serveStatic({ root: './dist' }));
  app.get('*', (c) => {
    const html = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
    return c.html(html);
  });
}

const port = Number(process.env.PORT || 3001);
console.log(`[mfg-handbook] server running on http://0.0.0.0:${port} (AUTH_MODE=${getAuthMode()})`);
serve({ fetch: app.fetch, port });
