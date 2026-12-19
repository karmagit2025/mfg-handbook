import { useMemo, useState } from 'react';
import {
  Search,
  Flame,
  ChevronRight,
  MessageSquarePlus,
  Sparkles,
  LogOut,
  Settings,
  X,
} from 'lucide-react';
import type { Article, SessionUser, Stage } from '../types';

interface HomePageProps {
  user: SessionUser;
  stages: Stage[];
  articles: Article[];
  pendingQuestionCount: number;
  onOpenArticle: (article: Article) => void;
  onJumpStage: (stageId: string) => void;
  onJumpAi: (question?: string) => void;
  onOpenFeedback: (category?: string) => void;
  onOpenAdmin: () => void;
  onLogout: () => void;
}

const QUICK_ACTIONS = [
  { label: '发薪与工资条', emoji: '💰', articleId: 'art-salary-payslip', bg: '#2B59FF', text: '#FFFFFF' },
  { label: '请假加班补卡', emoji: '⏰', articleId: 'art-overtime-leave', bg: '#00E676', text: '#111111' },
  { label: '食堂宿舍班车', emoji: '🚌', articleId: 'art-canteen-dorm-bus', bg: '#FF5E3A', text: '#111111' },
  { label: '车间安全急救', emoji: '⛑️', articleId: 'art-safety-redlines', bg: '#FF3B8D', text: '#FFFFFF' },
];

export function HomePage({
  user,
  stages,
  articles,
  pendingQuestionCount,
  onOpenArticle,
  onJumpStage,
  onJumpAi,
  onOpenFeedback,
  onOpenAdmin,
  onLogout,
}: HomePageProps) {
  const [query, setQuery] = useState('');

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return articles.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.tags.toLowerCase().includes(q) ||
        a.content.toLowerCase().includes(q)
    );
  }, [articles, query]);

  const hotArticles = useMemo(() => articles.filter((a) => a.isHot === 1).slice(0, 5), [articles]);
  const stageMap = useMemo(() => new Map(stages.map((s) => [s.id, s])), [stages]);

  return (
    <div className="space-y-5 pb-28">
      {/* Top Identity Bar */}
      <header className="flex items-center justify-between gap-2 pt-1">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#00E676] border border-[#111111]" />
            <span className="text-xs font-black truncate">
              {user.name} · {user.employeeNo}
            </span>
          </div>
          <div className="text-[11px] font-bold text-neutral-600 truncate">{user.department}</div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {user.isAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="neo-card-sm neo-press bg-[#FF3B8D] text-white px-2.5 py-1.5 rounded-xl text-xs font-black inline-flex items-center gap-1"
            >
              <Settings className="w-3.5 h-3.5" strokeWidth={2.5} />
              HR 后台
            </button>
          )}
          <button
            type="button"
            onClick={onLogout}
            title="退出登录"
            className="neo-card-sm neo-press bg-[#FFFDF5] w-8 h-8 rounded-xl flex items-center justify-center"
          >
            <LogOut className="w-4 h-4" strokeWidth={2.5} />
          </button>
        </div>
      </header>

      {/* Poster Hero + Instant Search */}
      <section className="neo-card-lg bg-[#FFE600] rounded-2xl p-4 space-y-3.5 relative">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="neo-badge bg-[#111111] text-[#FFE600] text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-wider">
              制造中心 · 员工自助站
            </span>
            <h1 className="mt-2 text-2xl font-black leading-tight tracking-tight">
              有问题别到处打听，
              <br />
              手机 10 秒查明白！
            </h1>
          </div>
          <button
            type="button"
            onClick={() => onJumpAi()}
            className="neo-card-sm neo-press bg-[#2B59FF] text-white px-2.5 py-2 rounded-xl text-[11px] font-black leading-tight text-center shrink-0 rotate-2"
          >
            <Sparkles className="w-4 h-4 mx-auto mb-0.5" strokeWidth={2.5} />
            AI 秒答
          </button>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search
            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#111111]"
            strokeWidth={2.8}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜：发薪日、加班费、宿舍、请假、离职..."
            className="w-full pl-10 pr-9 py-3 bg-[#FFFDF5] border-[2.5px] border-[#111111] rounded-xl text-sm font-bold placeholder:text-neutral-500 focus:outline-none shadow-[3px_3px_0_#111111]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-700"
            >
              <X className="w-4 h-4" strokeWidth={2.8} />
            </button>
          )}
        </div>
      </section>

      {/* Search Results Overlay Card */}
      {query.trim() ? (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black">搜索结果（{searchResults.length} 篇）</h2>
            <button
              type="button"
              onClick={() => onJumpAi(query.trim())}
              className="text-xs font-black text-[#2B59FF] underline"
            >
              直接问 AI「{query.trim()}」→
            </button>
          </div>
          {searchResults.length === 0 ? (
            <div className="neo-card bg-[#FFFDF5] rounded-2xl p-5 text-center space-y-3">
              <div className="text-sm font-black">手册里暂时没搜到「{query}」</div>
              <div className="flex gap-2 justify-center">
                <button
                  type="button"
                  onClick={() => onJumpAi(query.trim())}
                  className="neo-card-sm neo-press bg-[#2B59FF] text-white px-3.5 py-2 rounded-xl text-xs font-black"
                >
                  让 AI 助手帮找
                </button>
                <button
                  type="button"
                  onClick={() => onOpenFeedback('其他咨询')}
                  className="neo-card-sm neo-press bg-[#FFE600] px-3.5 py-2 rounded-xl text-xs font-black"
                >
                  一键留言问 HR
                </button>
              </div>
            </div>
          ) : (
            searchResults.map((article) => {
              const st = stageMap.get(article.stageId);
              return (
                <button
                  key={article.id}
                  type="button"
                  onClick={() => onOpenArticle(article)}
                  className="w-full text-left neo-card neo-press bg-[#FFFDF5] rounded-2xl p-4 space-y-1.5"
                >
                  <div className="flex items-center gap-2">
                    {st && (
                      <span
                        style={{ backgroundColor: st.bgColor, color: st.textColor }}
                        className="border-[1.5px] border-[#111111] text-[10px] font-black px-2 py-0.5 rounded"
                      >
                        {st.code} {st.title}
                      </span>
                    )}
                    <span className="text-[11px] font-bold text-neutral-500">
                      {article.readMinutes} 分钟阅读
                    </span>
                  </div>
                  <div className="font-black text-base leading-snug">{article.title}</div>
                  <p className="text-xs font-semibold text-neutral-600 line-clamp-2">
                    {article.summary}
                  </p>
                </button>
              );
            })
          )}
        </section>
      ) : (
        <>
          {/* Quick High-Frequency Shortcuts */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black tracking-tight">高频痛点 · 一键直达</h2>
              <span className="text-[11px] font-extrabold text-neutral-600">车间同事最常查</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {QUICK_ACTIONS.map((item) => (
                <button
                  key={item.articleId}
                  type="button"
                  onClick={() => {
                    const target = articles.find((a) => a.id === item.articleId);
                    if (target) onOpenArticle(target);
                  }}
                  style={{ backgroundColor: item.bg, color: item.text }}
                  className="neo-card neo-press rounded-2xl p-3.5 text-left flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-lg leading-none mb-1">{item.emoji}</div>
                    <div className="text-sm font-black truncate">{item.label}</div>
                  </div>
                  <ChevronRight className="w-4 h-4 shrink-0" strokeWidth={3} />
                </button>
              ))}
            </div>
          </section>

          {/* Employee Lifecycle Pop Color Grid */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black tracking-tight">全生命周期地图（入职 → 离职）</h2>
              <span className="text-[11px] font-extrabold text-neutral-600">共 6 大阶段</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {stages.map((st) => {
                const count = articles.filter((a) => a.stageId === st.id).length;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onJumpStage(st.id)}
                    style={{ backgroundColor: st.bgColor, color: st.textColor }}
                    className="neo-card neo-press rounded-2xl p-3.5 text-left flex flex-col justify-between min-h-[132px] relative overflow-hidden"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-2xl font-black leading-none tracking-tighter tabular-nums">
                        {st.code}
                      </span>
                      <span className="bg-[#111111] text-[#FFE600] text-[10px] font-black px-1.5 py-0.5 rounded border border-[#111111]">
                        {st.badge}
                      </span>
                    </div>

                    <div className="mt-3">
                      <div className="text-base font-black leading-tight">{st.title}</div>
                      <div className="text-[11px] font-bold opacity-85 mt-1 line-clamp-2 leading-snug">
                        {st.subtitle}
                      </div>
                    </div>

                    <div className="mt-2.5 pt-2 border-t-[1.5px] border-current/25 flex items-center justify-between text-[11px] font-black">
                      <span>{count} 篇指南</span>
                      <ChevronRight className="w-3.5 h-3.5" strokeWidth={3} />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Hot Articles */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-[#FF5E3A] fill-[#FF5E3A]" />
              <h2 className="text-sm font-black">必看热门制度</h2>
            </div>
            <div className="space-y-2.5">
              {hotArticles.map((art) => {
                const st = stageMap.get(art.stageId);
                return (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => onOpenArticle(art)}
                    className="w-full text-left neo-card neo-press bg-[#FFFDF5] rounded-2xl p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5">
                        {st && (
                          <span
                            style={{ backgroundColor: st.bgColor, color: st.textColor }}
                            className="border-[1.5px] border-[#111111] text-[10px] font-black px-1.5 py-0.5 rounded"
                          >
                            {st.code}
                          </span>
                        )}
                        <span className="text-sm font-black truncate">{art.title}</span>
                      </div>
                      <p className="text-xs font-semibold text-neutral-600 line-clamp-1">
                        {art.summary}
                      </p>
                    </div>
                    <ChevronRight className="w-5 h-5 shrink-0" strokeWidth={2.8} />
                  </button>
                );
              })}
            </div>
          </section>

          {/* Ask HR Fallback CTA */}
          <section className="neo-card bg-[#111111] text-[#FFFDF5] rounded-2xl p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-black text-[#FFE600]">还是没找到你的问题？</div>
              <p className="text-xs font-semibold text-neutral-300 mt-0.5">
                提交给 HR 后台，答复后会直接推到你的提问记录
                {pendingQuestionCount > 0 ? `（你有 ${pendingQuestionCount} 条跟进中）` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenFeedback('其他咨询')}
              className="neo-card-sm neo-press bg-[#FFE600] text-[#111111] px-3.5 py-2.5 rounded-xl text-xs font-black whitespace-nowrap inline-flex items-center gap-1"
            >
              <MessageSquarePlus className="w-4 h-4" strokeWidth={2.5} />
              问 HR
            </button>
          </section>
        </>
      )}
    </div>
  );
}
