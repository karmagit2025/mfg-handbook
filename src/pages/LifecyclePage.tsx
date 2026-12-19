import { ChevronRight, Clock, Flame } from 'lucide-react';
import type { Article, Stage } from '../types';

interface LifecyclePageProps {
  stages: Stage[];
  articles: Article[];
  selectedStageId: string | null;
  onSelectStage: (stageId: string | null) => void;
  onOpenArticle: (article: Article) => void;
}

export function LifecyclePage({
  stages,
  articles,
  selectedStageId,
  onSelectStage,
  onOpenArticle,
}: LifecyclePageProps) {
  const visibleStages = selectedStageId
    ? stages.filter((s) => s.id === selectedStageId)
    : stages;

  return (
    <div className="space-y-4 pb-28">
      {/* Header */}
      <div className="pt-1">
        <span className="neo-badge bg-[#00E676] text-[#111111] text-[10px] font-black px-2 py-0.5 rounded uppercase">
          EMPLOYEE JOURNEY MAP
        </span>
        <h1 className="mt-2 text-2xl font-black tracking-tight">从入职到离职 · 全景地图</h1>
        <p className="text-xs font-bold text-neutral-600 mt-0.5">
          按人生/职业节点排布，走到哪一步直接看哪一章
        </p>
      </div>

      {/* Horizontal Filter Pills */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar py-1 -mx-1 px-1">
        <button
          type="button"
          onClick={() => onSelectStage(null)}
          className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-black border-2 border-[#111111] ${
            selectedStageId === null
              ? 'bg-[#111111] text-[#FFE600] shadow-[2.5px_2.5px_0_#FFE600]'
              : 'bg-[#FFFDF5]'
          }`}
        >
          全部 6 阶段
        </button>
        {stages.map((st) => (
          <button
            key={st.id}
            type="button"
            onClick={() => onSelectStage(st.id === selectedStageId ? null : st.id)}
            style={
              selectedStageId === st.id
                ? { backgroundColor: st.bgColor, color: st.textColor }
                : undefined
            }
            className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-black border-2 border-[#111111] ${
              selectedStageId === st.id
                ? 'shadow-[2.5px_2.5px_0_#111111]'
                : 'bg-[#FFFDF5] text-[#111111]'
            }`}
          >
            {st.code} {st.title}
          </button>
        ))}
      </div>

      {/* Vertical Timeline Journey */}
      <div className="relative space-y-6">
        {visibleStages.map((stage, idx) => {
          const stageArticles = articles.filter((a) => a.stageId === stage.id);
          const isLast = idx === visibleStages.length - 1;
          return (
            <div key={stage.id} className="relative">
              {/* Vertical connector line */}
              {!isLast && (
                <div className="absolute left-6 top-16 bottom-[-24px] w-[3px] bg-[#111111] z-0" />
              )}

              {/* Stage Banner */}
              <div
                style={{ backgroundColor: stage.bgColor, color: stage.textColor }}
                className="relative z-10 neo-card rounded-2xl p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#111111] text-[#FFE600] flex items-center justify-center text-xl font-black tabular-nums border-2 border-[#111111] shrink-0">
                      {stage.code}
                    </div>
                    <div>
                      <h2 className="text-lg font-black leading-tight">{stage.title}</h2>
                      <p className="text-xs font-bold opacity-85 mt-0.5">{stage.subtitle}</p>
                    </div>
                  </div>
                  <span className="bg-[#FFFDF5] text-[#111111] border-2 border-[#111111] text-[10px] font-black px-2 py-0.5 rounded-md shrink-0">
                    {stage.badge}
                  </span>
                </div>
              </div>

              {/* Articles under this Stage */}
              <div className="relative z-10 ml-5 mt-2.5 space-y-2.5 border-l-[3px] border-[#111111] pl-4">
                {stageArticles.length === 0 ? (
                  <div className="neo-card-sm bg-[#FFFDF5] rounded-xl p-3 text-xs font-bold text-neutral-500">
                    该阶段暂未发布文章，HR 可在 /admin 后台新增。
                  </div>
                ) : (
                  stageArticles.map((art) => (
                    <button
                      key={art.id}
                      type="button"
                      onClick={() => onOpenArticle(art)}
                      className="w-full text-left neo-card-sm neo-press bg-[#FFFDF5] rounded-xl p-3.5 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-black text-sm leading-snug flex items-center gap-1.5">
                          {art.isHot === 1 && (
                            <Flame className="w-3.5 h-3.5 text-[#FF5E3A] fill-[#FF5E3A] shrink-0" />
                          )}
                          <span>{art.title}</span>
                        </div>
                        <ChevronRight className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={2.8} />
                      </div>
                      <p className="text-xs font-semibold text-neutral-600 line-clamp-2">
                        {art.summary}
                      </p>
                      <div className="flex items-center justify-between pt-1">
                        <div className="flex flex-wrap gap-1">
                          {art.tags
                            .split(',')
                            .map((t) => t.trim())
                            .filter(Boolean)
                            .slice(0, 3)
                            .map((t) => (
                              <span
                                key={t}
                                className="bg-[#F4EFE6] border border-[#111111] text-[10px] font-black px-1.5 py-0.5 rounded"
                              >
                                {t}
                              </span>
                            ))}
                        </div>
                        <span className="text-[10px] font-bold text-neutral-500 inline-flex items-center gap-0.5 shrink-0">
                          <Clock className="w-3 h-3" /> {art.readMinutes}m
                        </span>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
