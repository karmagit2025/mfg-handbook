import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import {
  SEED_ARTICLES,
  SEED_CHECKLIST,
  SEED_CONTACTS,
  SEED_STAGES,
} from './seed-data.js';

const dbPath = process.env.DB_PATH || path.resolve(process.cwd(), 'data/handbook.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

export const db = new DatabaseSync(dbPath);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS stages (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      badge TEXT NOT NULL,
      bg_color TEXT NOT NULL,
      text_color TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS articles (
      id TEXT PRIMARY KEY,
      stage_id TEXT NOT NULL,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      content TEXT NOT NULL,
      tags TEXT NOT NULL DEFAULT '',
      is_hot INTEGER NOT NULL DEFAULT 0,
      read_minutes INTEGER NOT NULL DEFAULT 3,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (stage_id) REFERENCES stages(id)
    );

    CREATE TABLE IF NOT EXISTS contacts (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      department TEXT NOT NULL,
      phone TEXT NOT NULL,
      wecom TEXT NOT NULL DEFAULT '',
      scope TEXT NOT NULL,
      color TEXT NOT NULL DEFAULT '#FFE600'
    );

    CREATE TABLE IF NOT EXISTS checklist_items (
      id TEXT PRIMARY KEY,
      phase TEXT NOT NULL,
      title TEXT NOT NULL,
      tip TEXT NOT NULL,
      article_id TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS checklist_progress (
      user_id TEXT NOT NULL,
      item_id TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, item_id)
    );

    CREATE TABLE IF NOT EXISTS questions (
      id TEXT PRIMARY KEY,
      user_phone TEXT NOT NULL,
      user_name TEXT NOT NULL,
      category TEXT NOT NULL,
      question TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      reply TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      replied_at TEXT NOT NULL DEFAULT ''
    );
  `);

  const stageCount = db.prepare('SELECT COUNT(*) as c FROM stages').get() as { c: number };
  if (stageCount.c === 0) {
    const insertStage = db.prepare(`
      INSERT INTO stages (id, code, title, subtitle, badge, bg_color, text_color, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const s of SEED_STAGES) {
      insertStage.run(s.id, s.code, s.title, s.subtitle, s.badge, s.bgColor, s.textColor, s.sortOrder);
    }
  }

  const articleCount = db.prepare('SELECT COUNT(*) as c FROM articles').get() as { c: number };
  if (articleCount.c === 0) {
    const insertArticle = db.prepare(`
      INSERT INTO articles (id, stage_id, title, summary, content, tags, is_hot, read_minutes, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const a of SEED_ARTICLES) {
      insertArticle.run(
        a.id,
        a.stageId,
        a.title,
        a.summary,
        a.content,
        a.tags,
        a.isHot,
        a.readMinutes,
        a.updatedAt
      );
    }
  }

  const contactCount = db.prepare('SELECT COUNT(*) as c FROM contacts').get() as { c: number };
  if (contactCount.c === 0) {
    const insertContact = db.prepare(`
      INSERT INTO contacts (id, name, role, department, phone, wecom, scope, color)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const c of SEED_CONTACTS) {
      insertContact.run(c.id, c.name, c.role, c.department, c.phone, c.wecom, c.scope, c.color);
    }
  }

  const checklistCount = db.prepare('SELECT COUNT(*) as c FROM checklist_items').get() as { c: number };
  if (checklistCount.c === 0) {
    const insertChk = db.prepare(`
      INSERT INTO checklist_items (id, phase, title, tip, article_id, sort_order)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    for (const item of SEED_CHECKLIST) {
      insertChk.run(item.id, item.phase, item.title, item.tip, item.articleId, item.sortOrder);
    }
  }

  const qCount = db.prepare('SELECT COUNT(*) as c FROM questions').get() as { c: number };
  if (qCount.c === 0) {
    db.prepare(`
      INSERT INTO questions (id, user_phone, user_name, category, question, status, reply, created_at, replied_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'q-seed-1',
      '13612345678',
      '张伟',
      '考勤与薪酬',
      '请问倒夜班如果凌晨 2 点临时请假回家，夜班津贴还能拿吗？',
      'answered',
      '你好张伟！只要当班连续工作满 4 小时覆盖 22:00-06:00 时段即可享受 35 元夜班津贴，20:00 上班至凌晨 2:00 已满 4 小时，可正常发放。',
      '2026-12-15 10:20',
      '2026-12-15 11:05'
    );
  }
}
