import { useState } from 'react';
import { X, Send, CheckCircle2, Clock } from 'lucide-react';
import { api } from '../api';
import type { QuestionRecord } from '../types';

interface FeedbackSheetProps {
  open: boolean;
  defaultCategory?: string;
  myQuestions: QuestionRecord[];
  onClose: () => void;
  onSubmitted: (record: QuestionRecord) => void;
}

const CATEGORIES = ['入职第 1 天', '考勤与薪酬', '吃住行与安全', '福利与晋升', '离职与交接', '其他咨询'];

export function FeedbackSheet({
  open,
  defaultCategory,
  myQuestions,
  onClose,
  onSubmitted,
}: FeedbackSheetProps) {
  const [category, setCategory] = useState(defaultCategory || '考勤与薪酬');
  const [question, setQuestion] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [doneMsg, setDoneMsg] = useState('');

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim()) return;
    try {
      setSubmitting(true);
      const res = await api.submitQuestion(category, question.trim());
      onSubmitted(res.item);
      setQuestion('');
      setDoneMsg('已提交给 HR 后台！回复后会自动显示在下方记录中。');
      setTimeout(() => setDoneMsg(''), 4000);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex justify-center items-end sm:items-center">
      <div className="w-full max-w-[440px] max-h-[88dvh] bg-[#FFFDF5] border-t-[3px] sm:border-[3px] border-[#111111] rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden">
        <div className="bg-[#FF5E3A] text-[#111111] p-4 border-b-[3px] border-[#111111] flex items-center justify-between">
          <div>
            <div className="text-xs font-black uppercase tracking-wider">人工兜底通道</div>
            <h3 className="text-lg font-black">没找到答案？一键问 HR</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="neo-card-sm neo-press w-9 h-9 rounded-xl bg-[#FFFDF5] flex items-center justify-center"
          >
            <X className="w-5 h-5" strokeWidth={3} />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-5">
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <div className="text-xs font-black mb-1.5">问题分类</div>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-black border-2 border-[#111111] ${
                      category === cat
                        ? 'bg-[#FFE600] shadow-[2px_2px_0_#111111]'
                        : 'bg-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-black mb-1.5">具体问题描述</div>
              <textarea
                rows={3}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="比如：我这个月请了 2 天年假，会影响 300 元全勤奖吗？"
                className="w-full p-3 bg-white border-2 border-[#111111] rounded-xl text-sm font-semibold focus:outline-none focus:bg-[#FFFCE0]"
              />
            </div>

            {doneMsg && (
              <div className="bg-[#E6FFF0] border-2 border-[#111111] rounded-xl p-2.5 text-xs font-bold">
                {doneMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !question.trim()}
              className="w-full neo-card neo-press bg-[#111111] text-[#FFE600] py-3 rounded-xl font-black text-sm flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Send className="w-4 h-4" strokeWidth={2.5} />
              {submitting ? '提交中...' : '提交给 HR / 行政处理'}
            </button>
          </form>

          {/* My Question History */}
          <div className="space-y-2.5">
            <div className="text-xs font-black uppercase tracking-wider text-neutral-600">
              我的历史提问（{myQuestions.length}）
            </div>
            {myQuestions.length === 0 ? (
              <div className="bg-[#F4EFE6] border-2 border-dashed border-[#111111] rounded-xl p-4 text-xs font-bold text-center text-neutral-600">
                还没有提交过问题，遇到手册没写清的情况随时来问！
              </div>
            ) : (
              myQuestions.map((q) => (
                <div key={q.id} className="neo-card-sm bg-white rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="bg-[#F4EFE6] border border-[#111111] text-[10px] font-black px-2 py-0.5 rounded">
                      {q.category}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-black px-2 py-0.5 rounded border border-[#111111] ${
                        q.status === 'answered' ? 'bg-[#00E676]' : 'bg-[#FFE600]'
                      }`}
                    >
                      {q.status === 'answered' ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" /> 已回复
                        </>
                      ) : (
                        <>
                          <Clock className="w-3 h-3" /> 待 HR 回复
                        </>
                      )}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-[#111111]">{q.question}</div>
                  {q.reply && (
                    <div className="bg-[#FFFCE0] border-2 border-[#111111] rounded-lg p-2.5 text-xs font-semibold leading-relaxed">
                      <span className="font-black text-[#2B59FF]">HR 回复：</span>
                      {q.reply}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
