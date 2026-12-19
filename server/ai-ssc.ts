import { db } from './db.js';

export interface CitedArticle {
  id: string;
  stageId: string;
  title: string;
  summary: string;
  stageTitle: string;
  bgColor: string;
}

interface ArticleRow {
  id: string;
  stage_id: string;
  title: string;
  summary: string;
  content: string;
  tags: string;
  stage_title: string;
  bg_color: string;
}

function extractTokens(query: string): string[] {
  const clean = query
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
  const tokens = new Set<string>();
  for (const part of clean.split(/\s+/)) {
    if (!part) continue;
    tokens.add(part);
    // Add Chinese 2-character bigrams for reliable matching without heavy tokenizers
    if (/[\u4e00-\u9fa5]/.test(part) && part.length >= 2) {
      for (let i = 0; i < part.length - 1; i++) {
        tokens.add(part.slice(i, i + 2));
      }
    }
  }
  return Array.from(tokens);
}

export function retrieveRelevantArticles(query: string, limit = 3): ArticleRow[] {
  const rows = db
    .prepare(
      `SELECT a.id, a.stage_id, a.title, a.summary, a.content, a.tags, s.title as stage_title, s.bg_color
       FROM articles a
       JOIN stages s ON a.stage_id = s.id`
    )
    .all() as unknown as ArticleRow[];

  const tokens = extractTokens(query);
  if (tokens.length === 0) return rows.slice(0, limit);

  const scored = rows.map((row) => {
    const titleLower = row.title.toLowerCase();
    const tagsLower = row.tags.toLowerCase();
    const bodyLower = `${row.summary} ${row.content}`.toLowerCase();

    let score = 0;
    for (const tk of tokens) {
      if (tk.length < 2) continue;
      if (tagsLower.includes(tk)) score += 6;
      if (titleLower.includes(tk)) score += 5;
      if (bodyLower.includes(tk)) score += 2;
    }
    return { row, score };
  });

  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.row);
}

export async function askVirtualSsc(question: string): Promise<{
  answer: string;
  mode: 'llm' | 'local-rag';
  citations: CitedArticle[];
}> {
  const matched = retrieveRelevantArticles(question, 3);
  const citations: CitedArticle[] = matched.map((m) => ({
    id: m.id,
    stageId: m.stage_id,
    title: m.title,
    summary: m.summary,
    stageTitle: m.stage_title,
    bgColor: m.bg_color,
  }));

  const apiKey = process.env.AI_API_KEY?.trim();
  const baseUrl = (process.env.AI_BASE_URL || 'https://api.deepseek.com/v1').replace(/\/+$/, '');
  const model = process.env.AI_MODEL || 'deepseek-chat';

  if (apiKey) {
    const contextText =
      matched.length > 0
        ? matched
            .map(
              (m, idx) =>
                `【制度片段 ${idx + 1}：${m.title}（所属阶段：${m.stage_title}）】\n${m.content}`
            )
            .join('\n\n---\n\n')
        : '（未检索到直接匹配的制度条文）';

    try {
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          messages: [
            {
              role: 'system',
              content:
                '你是公司内部员工自助中心的「虚拟 SSC 小助手」，服务于一家制造企业的一线车间同事与职能员工。请严格依据提供的【制度片段】用大白话、分点、简洁清晰地回答问题。如果制度里没有明确规定，请坦诚说明并引导员工点击下方的「转人工问 HR」留言，切勿编造薪资数字或制度条文。',
            },
            {
              role: 'user',
              content: `员工提问：${question}\n\n可参考的公司手册制度片段：\n${contextText}`,
            },
          ],
        }),
      });

      if (response.ok) {
        const data = (await response.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const reply = data.choices?.[0]?.message?.content?.trim();
        if (reply) {
          return { answer: reply, mode: 'llm', citations };
        }
      }
    } catch {
      // Fallback to local RAG synthesis if network/API fails
    }
  }

  // Local RAG fallback (works zero-cost out of the box without API Key!)
  if (matched.length === 0) {
    return {
      answer:
        '我翻遍了目前的员工手册，暂时没找到和这个问题直接对应的条文 😅\n\n你可以：\n1. 换个关键词试试（比如「发薪日」「加班费」「宿舍」「离职」「安全鞋」）；\n2. 直接点击下方 **「转人工问 HR」**，人事同事看到后会第一时间在后台回复你并补充进手册！',
      mode: 'local-rag',
      citations: [],
    };
  }

  const top = matched[0];
  const bullets = top.content
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('##') && !l.startsWith('| ---'))
    .slice(0, 6)
    .join('\n');

  const answer = `根据手册《**${top.title}**》，帮你快速划重点：\n\n${bullets}\n\n👇 点击下方卡片可以直接查看完整制度原文。如果还有具体个案疑问，随时点「转人工问 HR」！`;

  return {
    answer,
    mode: 'local-rag',
    citations,
  };
}
