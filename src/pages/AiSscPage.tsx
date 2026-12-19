import { useEffect, useRef, useState } from 'react';
import { Bot, Send, Sparkles, BookOpen, MessageSquarePlus } from 'lucide-react';
import { api } from '../api';
import type { Article, CitedArticle } from '../types';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  mode?: 'llm' | 'local-rag';
  citations?: CitedArticle[];
}

interface AiSscPageProps {
  aiEnabled: boolean;
  seedPrompt?: string;
  articles: Article[];
  onConsumeSeedPrompt: () => void;
  onOpenArticle: (article: Article) => void;
  onOpenFeedback: (category?: string) => void;
}

const PRESET_QUESTIONS = [
  '每月几号发工资？全勤奖怎么拿？',
  '周末加班费怎么算？夜班有补贴吗？',
  '食堂夜宵几点开？班车几点发车？',
  '车间安全红线有哪些？万一工伤怎么办？',
  '离职需要提前几天申请？工装要退吗？',
];

export function AiSscPage({
  aiEnabled,
  seedPrompt,
  articles,
  onConsumeSeedPrompt,
  onOpenArticle,
  onOpenFeedback,
}: AiSscPageProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: '嗨！我是公司的 **虚拟 SSC 小助手** 🤖\n\n从第一天领安全鞋、算加班费，到宿舍报修和离职交接，任何制度问题直接问我就行，我会把对应制度卡片一并找给你！',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (seedPrompt) {
      setInput(seedPrompt);
      onConsumeSeedPrompt();
    }
  }, [seedPrompt, onConsumeSeedPrompt]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  async function sendQuestion(text: string) {
    const q = text.trim();
    if (!q || loading) return;

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: q };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.askAi(q);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res.answer,
          mode: res.mode,
          citations: res.citations,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: err instanceof Error ? err.message : '问答服务开小差了，请稍后再试或直接转人工问 HR。',
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col h-[calc(100dvh-106px)]">
      {/* Header Banner */}
      <div className="neo-card bg-[#2B59FF] text-white rounded-2xl p-3.5 shrink-0 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-[#FFE600] text-[#111111] border-2 border-[#111111] flex items-center justify-center shrink-0">
            <Bot className="w-6 h-6" strokeWidth={2.6} />
          </div>
          <div>
            <div className="text-base font-black leading-tight">虚拟 SSC 智能答疑</div>
            <div className="text-[11px] font-bold opacity-90">
              {aiEnabled ? '已接入大模型 + 手册知识库 RAG' : '本地手册智能检索模式（配 API Key 可升级大模型）'}
            </div>
          </div>
        </div>
        <Sparkles className="w-5 h-5 text-[#FFE600] shrink-0" strokeWidth={2.5} />
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto py-3 space-y-3 no-scrollbar">
        {/* Quick Preset Chips */}
        {messages.length <= 1 && (
          <div className="space-y-1.5">
            <div className="text-[11px] font-black text-neutral-600">点一下直接问：</div>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendQuestion(q)}
                  className="neo-card-sm neo-press bg-[#FFFDF5] text-left px-3 py-1.5 rounded-xl text-xs font-bold"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[90%] rounded-2xl p-3.5 text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'neo-card-sm bg-[#FFE600] text-[#111111] font-black'
                  : 'neo-card-sm bg-[#FFFDF5] text-[#111111] font-semibold'
              }`}
            >
              {msg.text}

              {/* Citations */}
              {msg.citations && msg.citations.length > 0 && (
                <div className="mt-3 pt-2.5 border-t-2 border-[#111111]/15 space-y-1.5">
                  <div className="text-[11px] font-black text-neutral-600 flex items-center gap-1">
                    <BookOpen className="w-3.5 h-3.5" /> 引用手册原文：
                  </div>
                  {msg.citations.map((cit) => (
                    <button
                      key={cit.id}
                      type="button"
                      onClick={() => {
                        const full = articles.find((a) => a.id === cit.id);
                        if (full) onOpenArticle(full);
                      }}
                      className="w-full text-left bg-[#F4EFE6] border-2 border-[#111111] rounded-xl px-2.5 py-2 flex items-center justify-between gap-2 neo-press"
                    >
                      <span className="text-xs font-black line-clamp-1">{cit.title}</span>
                      <span
                        style={{ backgroundColor: cit.bgColor }}
                        className="border border-[#111111] text-[10px] font-black px-1.5 py-0.5 rounded shrink-0 text-[#111111]"
                      >
                        看全文
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {msg.role === 'assistant' && msg.id !== 'welcome' && (
                <div className="mt-2.5 pt-2 border-t border-neutral-200 flex items-center justify-between">
                  <span className="text-[10px] font-bold text-neutral-500">
                    {msg.mode === 'llm' ? 'AI 大模型生成' : '知识库检索速答'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenFeedback('其他咨询')}
                    className="text-[11px] font-black text-[#FF5E3A] inline-flex items-center gap-1"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5" /> 转人工问 HR
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="neo-card-sm bg-[#FFFDF5] rounded-2xl px-4 py-3 text-xs font-black inline-block">
            正在翻阅员工手册为你核对制度...
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendQuestion(input);
        }}
        className="shrink-0 pt-2 flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="输入你想问的制度问题..."
          className="flex-1 px-3.5 py-3 bg-[#FFFDF5] border-[2.5px] border-[#111111] rounded-xl text-sm font-bold focus:outline-none shadow-[3px_3px_0_#111111]"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="neo-card neo-press bg-[#00E676] text-[#111111] px-4 rounded-xl font-black flex items-center justify-center disabled:opacity-50"
        >
          <Send className="w-5 h-5" strokeWidth={2.6} />
        </button>
      </form>
    </div>
  );
}
