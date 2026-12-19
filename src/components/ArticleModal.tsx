import { useMemo } from 'react';
import { marked } from 'marked';
import { X, Clock, Calendar, MessageSquarePlus, Bot } from 'lucide-react';
import type { Article, Stage } from '../types';

interface ArticleModalProps {
  article: Article | null;
  stage?: Stage;
  onClose: () => void;
  onAskAi: (seedQuestion: string) => void;
  onOpenFeedback: (category: string) => void;
}

export function ArticleModal({
  article,
  stage,
  onClose,
  onAskAi,
  onOpenFeedback,
}: ArticleModalProps) {
  const html = useMemo(() => {
    if (!article) return '';
    return marked.parse(article.content, { async: false }) as string;
  }, [article]);

  if (!article) return null;

  const headerBg = stage?.bgColor || '#FFE600';
  const headerText = stage?.textColor || '#111111';
  const tags = article.tags
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex justify-center items-end sm:items-center">
      <div className="w-full max-w-[440px] h-[94dvh] sm:h-[88dvh] bg-[#FFFDF5] border-t-[3px] sm:border-[3px] border-[#111111] rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-[0_-6px_0_#111111] sm:shadow-[6px_6px_0_#111111]">
        {/* Vibrant Neo-Brutalism Stage Header */}
        <div
          style={{ backgroundColor: headerBg, color: headerText }}
          className="p-5 border-b-[3px] border-[#111111] shrink-0"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="neo-badge bg-[#111111] text-[#FFE600] text-xs font-black px-2.5 py-1 rounded-md">
              {stage ? `${stage.code} · ${stage.title}` : '员工手册'}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭文章"
              className="neo-card-sm neo-press w-9 h-9 rounded-xl bg-[#FFFDF5] text-[#111111] flex items-center justify-center"
            >
              <X className="w-5 h-5" strokeWidth={3} />
            </button>
          </div>

          <h2 className="text-xl font-black leading-snug">{article.title}</h2>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs font-bold opacity-90">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" strokeWidth={2.5} />
              约 {article.readMinutes} 分钟阅读
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" strokeWidth={2.5} />
              更新于 {article.updatedAt}
            </span>
          </div>
        </div>

        {/* High-Comfort Reading Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-4">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="bg-[#F4EFE6] border-[1.5px] border-[#111111] text-[11px] font-black px-2 py-0.5 rounded-md"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          <div
            className="handbook-prose"
            dangerouslySetInnerHTML={{ __html: html }}
          />

          {/* Bottom Help Box */}
          <div className="mt-8 mb-4 neo-card bg-[#F4EFE6] rounded-2xl p-4 space-y-3">
            <div className="text-sm font-black">这篇看完还有具体个案疑问？</div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onAskAi(`关于「${article.title}」，我想再问一下：`);
                }}
                className="neo-card-sm neo-press bg-[#2B59FF] text-white py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5"
              >
                <Bot className="w-4 h-4" strokeWidth={2.5} />
                追问 AI 助手
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFeedback(stage?.title || '其他咨询');
                }}
                className="neo-card-sm neo-press bg-[#FFE600] text-[#111111] py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5"
              >
                <MessageSquarePlus className="w-4 h-4" strokeWidth={2.5} />
                留言问 HR
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
