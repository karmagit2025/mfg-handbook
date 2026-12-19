import { useMemo, useState } from 'react';
import {
  CheckSquare,
  Square,
  Calculator,
  PhoneCall,
  Copy,
  Check,
  BookOpen,
  PartyPopper,
} from 'lucide-react';
import type { Article, ChecklistItem, Contact } from '../types';

interface ToolsPageProps {
  checklist: ChecklistItem[];
  completedIds: string[];
  contacts: Contact[];
  articles: Article[];
  onToggleChecklist: (itemId: string, nextCompleted: boolean) => void;
  onOpenArticle: (article: Article) => void;
}

type ToolSubTab = 'checklist' | 'calc' | 'contacts';

export function ToolsPage({
  checklist,
  completedIds,
  contacts,
  articles,
  onToggleChecklist,
  onOpenArticle,
}: ToolsPageProps) {
  const [subTab, setSubTab] = useState<ToolSubTab>('checklist');

  // Overtime & night-shift calculator state
  const [baseSalary, setBaseSalary] = useState('5500');
  const [weekdayHours, setWeekdayHours] = useState('10');
  const [weekendHours, setWeekendHours] = useState('16');
  const [holidayHours, setHolidayHours] = useState('0');
  const [nightShifts, setNightShifts] = useState('4');
  const [workYears, setWorkYears] = useState('3');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const completedSet = useMemo(() => new Set(completedIds), [completedIds]);
  const progressPct = checklist.length
    ? Math.round((completedIds.length / checklist.length) * 100)
    : 0;

  const groupedChecklist = useMemo(() => {
    const map = new Map<string, ChecklistItem[]>();
    for (const item of checklist) {
      const list = map.get(item.phase) || [];
      list.push(item);
      map.set(item.phase, list);
    }
    return Array.from(map.entries());
  }, [checklist]);

  const calc = useMemo(() => {
    const salary = Math.max(0, Number(baseSalary) || 0);
    const hourly = salary / 21.75 / 8;
    const h15 = Math.max(0, Number(weekdayHours) || 0) * hourly * 1.5;
    const h20 = Math.max(0, Number(weekendHours) || 0) * hourly * 2.0;
    const h30 = Math.max(0, Number(holidayHours) || 0) * hourly * 3.0;
    const night = Math.max(0, Number(nightShifts) || 0) * 35;
    const totalExtra = h15 + h20 + h30 + night;

    const yrs = Math.max(0, Number(workYears) || 0);
    const annualLeaveDays = yrs >= 20 ? 15 : yrs >= 10 ? 10 : yrs >= 1 ? 5 : 0;

    return {
      hourly,
      h15,
      h20,
      h30,
      night,
      totalExtra,
      annualLeaveDays,
    };
  }, [baseSalary, weekdayHours, weekendHours, holidayHours, nightShifts, workYears]);

  async function copyWecom(id: string, wecom: string) {
    try {
      await navigator.clipboard.writeText(wecom);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  return (
    <div className="space-y-4 pb-28">
      <div className="pt-1">
        <span className="neo-badge bg-[#FF5E3A] text-[#111111] text-[10px] font-black px-2 py-0.5 rounded uppercase">
          SELF-SERVICE TOOLBOX
        </span>
        <h1 className="mt-2 text-2xl font-black tracking-tight">员工自助工具箱</h1>
      </div>

      {/* Sub-tabs */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { key: 'checklist' as const, label: '入职清单', icon: CheckSquare, bg: '#00E676', text: '#111111' },
          { key: 'calc' as const, label: '加班/年假', icon: Calculator, bg: '#FFE600', text: '#111111' },
          { key: 'contacts' as const, label: '找对接人', icon: PhoneCall, bg: '#2B59FF', text: '#FFFFFF' },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSubTab(tab.key)}
              style={active ? { backgroundColor: tab.bg, color: tab.text } : undefined}
              className={`neo-press rounded-xl py-2.5 px-2 text-xs font-black border-2 border-[#111111] flex items-center justify-center gap-1 ${
                active ? 'shadow-[3px_3px_0_#111111]' : 'bg-[#FFFDF5]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" strokeWidth={2.6} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Day-1 Onboarding Checklist */}
      {subTab === 'checklist' && (
        <div className="space-y-4">
          <div className="neo-card bg-[#FFE600] rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-black">新人入职通关进度</div>
                <div className="text-2xl font-black tabular-nums">
                  {completedIds.length} / {checklist.length}{' '}
                  <span className="text-sm">({progressPct}%)</span>
                </div>
              </div>
              {progressPct === 100 && (
                <span className="neo-badge bg-[#00E676] px-2.5 py-1 rounded-lg text-xs font-black inline-flex items-center gap-1 -rotate-2">
                  <PartyPopper className="w-4 h-4" /> 全部通关!
                </span>
              )}
            </div>
            <div className="w-full h-4 bg-[#FFFDF5] border-2 border-[#111111] rounded-full overflow-hidden">
              <div
                style={{ width: `${progressPct}%` }}
                className="h-full bg-[#00E676] transition-all duration-300 border-r-2 border-[#111111]"
              />
            </div>
          </div>

          {groupedChecklist.map(([phase, items]) => (
            <div key={phase} className="space-y-2">
              <div className="inline-block bg-[#111111] text-[#FFE600] text-xs font-black px-2.5 py-1 rounded-lg">
                {phase}
              </div>
              <div className="space-y-2">
                {items.map((item) => {
                  const checked = completedSet.has(item.id);
                  const linkedArticle = articles.find((a) => a.id === item.articleId);
                  return (
                    <div
                      key={item.id}
                      className={`neo-card-sm rounded-2xl p-3.5 transition-colors ${
                        checked ? 'bg-[#E6FFF0]' : 'bg-[#FFFDF5]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => onToggleChecklist(item.id, !checked)}
                          className="mt-0.5 shrink-0"
                          aria-label={item.title}
                        >
                          {checked ? (
                            <CheckSquare className="w-6 h-6 text-[#111111] fill-[#00E676]" strokeWidth={2.5} />
                          ) : (
                            <Square className="w-6 h-6 text-[#111111]" strokeWidth={2.5} />
                          )}
                        </button>
                        <div className="flex-1 min-w-0">
                          <button
                            type="button"
                            onClick={() => onToggleChecklist(item.id, !checked)}
                            className={`text-left text-sm font-black leading-snug ${
                              checked ? 'line-through opacity-60' : ''
                            }`}
                          >
                            {item.title}
                          </button>
                          <p className="text-xs font-semibold text-neutral-600 mt-1">{item.tip}</p>
                          {linkedArticle && (
                            <button
                              type="button"
                              onClick={() => onOpenArticle(linkedArticle)}
                              className="mt-2 inline-flex items-center gap-1 text-[11px] font-black text-[#2B59FF] underline"
                            >
                              <BookOpen className="w-3.5 h-3.5" /> 查看对应指引
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: Overtime & Annual Leave Calculator */}
      {subTab === 'calc' && (
        <div className="space-y-4">
          <div className="neo-card bg-[#2B59FF] text-white rounded-2xl p-4 space-y-2">
            <div className="text-xs font-black opacity-90">本月预估加班费 + 夜班补贴合计</div>
            <div className="text-4xl font-black tracking-tight tabular-nums text-[#FFE600]">
              ¥ {calc.totalExtra.toFixed(1)}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/25 text-xs font-bold">
              <div>折算时薪：¥{calc.hourly.toFixed(2)}/时</div>
              <div>夜班补贴：¥{calc.night.toFixed(0)}</div>
              <div>1.5倍延时：¥{calc.h15.toFixed(1)}</div>
              <div>2倍周末：¥{calc.h20.toFixed(1)}</div>
            </div>
          </div>

          <div className="neo-card bg-[#FFFDF5] rounded-2xl p-4 space-y-3">
            <div className="text-sm font-black">加班费快速试算（月薪 ÷ 21.75 ÷ 8）</div>
            <div className="grid grid-cols-2 gap-3">
              <label className="col-span-2 block">
                <span className="text-xs font-black">月加班核算基数（元）</span>
                <input
                  type="number"
                  value={baseSalary}
                  onChange={(e) => setBaseSalary(e.target.value)}
                  className="mt-1 w-full px-3 py-2 bg-white border-2 border-[#111111] rounded-xl text-sm font-black tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-xs font-black">工作日 1.5x（小时）</span>
                <input
                  type="number"
                  value={weekdayHours}
                  onChange={(e) => setWeekdayHours(e.target.value)}
                  className="mt-1 w-full px-3 py-2 bg-white border-2 border-[#111111] rounded-xl text-sm font-black tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-xs font-black">周末 2.0x（小时）</span>
                <input
                  type="number"
                  value={weekendHours}
                  onChange={(e) => setWeekendHours(e.target.value)}
                  className="mt-1 w-full px-3 py-2 bg-white border-2 border-[#111111] rounded-xl text-sm font-black tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-xs font-black">法定假日 3.0x（小时）</span>
                <input
                  type="number"
                  value={holidayHours}
                  onChange={(e) => setHolidayHours(e.target.value)}
                  className="mt-1 w-full px-3 py-2 bg-white border-2 border-[#111111] rounded-xl text-sm font-black tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-xs font-black">夜班次数（35元/晚）</span>
                <input
                  type="number"
                  value={nightShifts}
                  onChange={(e) => setNightShifts(e.target.value)}
                  className="mt-1 w-full px-3 py-2 bg-white border-2 border-[#111111] rounded-xl text-sm font-black tabular-nums"
                />
              </label>
            </div>
            <p className="text-[11px] font-bold text-neutral-500">
              * 试算结果仅供参考，最终金额以企微考勤系统审批及每月 14 日电子工资条为准。
            </p>
          </div>

          <div className="neo-card bg-[#00E676] rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-sm font-black">法定带薪年休假速查</div>
                <div className="text-xs font-bold opacity-85">按累计社会工龄（含前单位社保年限）</div>
              </div>
              <div className="neo-badge bg-[#111111] text-[#FFE600] px-3 py-1.5 rounded-xl text-lg font-black tabular-nums">
                {calc.annualLeaveDays} 天
              </div>
            </div>
            <label className="block">
              <span className="text-xs font-black">你的累计工龄（年）：</span>
              <input
                type="number"
                min={0}
                max={45}
                value={workYears}
                onChange={(e) => setWorkYears(e.target.value)}
                className="mt-1 w-full px-3 py-2 bg-[#FFFDF5] border-2 border-[#111111] rounded-xl text-sm font-black tabular-nums"
              />
            </label>
          </div>
        </div>
      )}

      {/* TAB 3: Quick Contacts */}
      {subTab === 'contacts' && (
        <div className="space-y-3">
          {contacts.map((c) => {
            const darkText = c.color === '#FFE600' || c.color === '#00E676' || c.color === '#FF5E3A';
            return (
              <div key={c.id} className="neo-card bg-[#FFFDF5] rounded-2xl overflow-hidden">
                <div
                  style={{ backgroundColor: c.color, color: darkText ? '#111111' : '#FFFFFF' }}
                  className="px-4 py-2.5 border-b-2 border-[#111111] flex items-center justify-between"
                >
                  <div>
                    <div className="text-base font-black">
                      {c.name} · {c.role}
                    </div>
                    <div className="text-[11px] font-bold opacity-85">{c.department}</div>
                  </div>
                </div>
                <div className="p-3.5 space-y-3">
                  <p className="text-xs font-bold text-neutral-700 leading-relaxed">
                    <span className="font-black text-[#111111]">负责事项：</span>
                    {c.scope}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <a
                      href={`tel:${c.phone.replace(/[^0-9+]/g, '')}`}
                      className="neo-card-sm neo-press bg-[#FFE600] text-[#111111] py-2 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5"
                    >
                      <PhoneCall className="w-3.5 h-3.5" strokeWidth={2.5} />
                      拨打 {c.phone}
                    </a>
                    {c.wecom && (
                      <button
                        type="button"
                        onClick={() => copyWecom(c.id, c.wecom)}
                        className="neo-card-sm neo-press bg-[#F4EFE6] text-[#111111] py-2 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5"
                      >
                        {copiedId === c.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#00A854]" strokeWidth={3} /> 已复制企微号
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" strokeWidth={2.5} /> 复制企微号
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
