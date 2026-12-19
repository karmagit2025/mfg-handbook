import { useEffect, useMemo, useState } from 'react';
import { marked } from 'marked';
import {
  ArrowLeft,
  Plus,
  Save,
  Trash2,
  FileText,
  MessageSquare,
  Users,
  CheckCircle2,
  Eye,
} from 'lucide-react';
import { api } from '../api';
import type { Article, Contact, QuestionRecord, Stage } from '../types';

interface AdminPageProps {
  onExit: () => void;
}

type AdminTab = 'articles' | 'questions' | 'contacts';

export function AdminPage({ onExit }: AdminPageProps) {
  const [tab, setTab] = useState<AdminTab>('articles');
  const [stages, setStages] = useState<Stage[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [questions, setQuestions] = useState<QuestionRecord[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  // Article editor state
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [stageId, setStageId] = useState('stage-01');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [tags, setTags] = useState('');
  const [isHot, setIsHot] = useState(false);
  const [readMinutes, setReadMinutes] = useState(3);
  const [content, setContent] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  // Reply drafts for employee questions
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Contact form
  const [cName, setCName] = useState('');
  const [cRole, setCRole] = useState('');
  const [cDept, setCDept] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cWecom, setCWecom] = useState('');
  const [cScope, setCScope] = useState('');
  const [cColor, setCColor] = useState('#FFE600');

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  }

  async function loadAll() {
    setLoading(true);
    try {
      const data = await api.adminOverview();
      setStages(data.stages);
      setArticles(data.articles);
      setQuestions(data.questions);
      setContacts(data.contacts);
      if (data.stages.length > 0 && !editingId && !title) {
        setStageId(data.stages[0].id);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  function startNewArticle() {
    setEditingId(undefined);
    setStageId(stages[0]?.id || 'stage-01');
    setTitle('');
    setSummary('');
    setTags('');
    setIsHot(false);
    setReadMinutes(3);
    setContent('## 核心说明\n\n在这里填写员工看得懂的大白话制度要点...\n\n- 要点一\n- 要点二');
  }

  function startEditArticle(a: Article) {
    setEditingId(a.id);
    setStageId(a.stageId);
    setTitle(a.title);
    setSummary(a.summary);
    setTags(a.tags);
    setIsHot(a.isHot === 1);
    setReadMinutes(a.readMinutes);
    setContent(a.content);
  }

  async function handleSaveArticle(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    await api.adminSaveArticle({
      id: editingId,
      stageId,
      title,
      summary: summary || title,
      content,
      tags,
      isHot,
      readMinutes,
    });
    notify(editingId ? '制度文章已更新并同步至员工手机端' : '新制度已发布！');
    await loadAll();
  }

  async function handleDeleteArticle(id: string) {
    if (!confirm('确认删除这篇制度文章吗？')) return;
    await api.adminDeleteArticle(id);
    if (editingId === id) startNewArticle();
    notify('文章已删除');
    await loadAll();
  }

  async function handleReplyQuestion(id: string) {
    const text = (replyDrafts[id] || '').trim();
    if (!text) return;
    await api.adminReplyQuestion(id, text);
    setReplyDrafts((prev) => ({ ...prev, [id]: '' }));
    notify('已答复员工提问！');
    await loadAll();
  }

  async function handleAddContact(e: React.FormEvent) {
    e.preventDefault();
    if (!cName.trim() || !cPhone.trim()) return;
    await api.adminSaveContact({
      name: cName,
      role: cRole,
      department: cDept,
      phone: cPhone,
      wecom: cWecom,
      scope: cScope,
      color: cColor,
    });
    setCName('');
    setCRole('');
    setCDept('');
    setCPhone('');
    setCWecom('');
    setCScope('');
    notify('对接人已保存');
    await loadAll();
  }

  const previewHtml = useMemo(() => {
    return marked.parse(content || '', { async: false }) as string;
  }, [content]);

  const pendingCount = questions.filter((q) => q.status === 'pending').length;

  return (
    <div className="min-h-dvh bg-dot-grid p-4 md:p-6">
      <div className="max-w-5xl mx-auto space-y-5">
        {/* Top Admin Header */}
        <header className="neo-card bg-[#FFE600] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="neo-badge bg-[#111111] text-[#FFE600] text-[10px] font-black px-2 py-0.5 rounded uppercase">
              HR ADMIN CONSOLE
            </span>
            <h1 className="mt-1 text-xl md:text-2xl font-black">员工手册 · HR 零门槛管理后台</h1>
          </div>

          <button
            type="button"
            onClick={onExit}
            className="neo-card-sm neo-press bg-[#FFFDF5] px-4 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={2.8} />
            返回员工手机端
          </button>
        </header>

        {toast && (
          <div className="neo-card-sm bg-[#00E676] text-[#111111] rounded-xl px-4 py-2.5 text-sm font-black">
            ✅ {toast}
          </div>
        )}

        {/* Admin Navigation Tabs */}
        <div className="flex flex-wrap gap-2.5">
          {[
            { key: 'articles' as const, label: `制度文章 (${articles.length})`, icon: FileText, bg: '#2B59FF', text: '#FFFFFF' },
            {
              key: 'questions' as const,
              label: `员工提问箱 ${pendingCount > 0 ? `(${pendingCount} 待回)` : `(${questions.length})`}`,
              icon: MessageSquare,
              bg: '#FF5E3A',
              text: '#111111',
            },
            { key: 'contacts' as const, label: `对接人目录 (${contacts.length})`, icon: Users, bg: '#00E676', text: '#111111' },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                style={active ? { backgroundColor: item.bg, color: item.text } : undefined}
                className={`neo-press px-4 py-2.5 rounded-xl border-2 border-[#111111] text-sm font-black inline-flex items-center gap-1.5 ${
                  active ? 'shadow-[3px_3px_0_#111111]' : 'bg-[#FFFDF5]'
                }`}
              >
                <Icon className="w-4 h-4" strokeWidth={2.5} />
                {item.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="neo-card bg-[#FFFDF5] rounded-2xl p-8 text-center font-black">加载后台数据中...</div>
        ) : (
          <>
            {/* TAB 1: Articles Manager */}
            {tab === 'articles' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Left Article List */}
                <div className="lg:col-span-5 space-y-3">
                  <button
                    type="button"
                    onClick={startNewArticle}
                    className="w-full neo-card neo-press bg-[#00E676] py-3 rounded-xl font-black text-sm flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" strokeWidth={3} />
                    新建一篇员工制度/指南
                  </button>

                  <div className="space-y-2 max-h-[68vh] overflow-y-auto pr-1">
                    {articles.map((a) => {
                      const st = stages.find((s) => s.id === a.stageId);
                      const isEditing = editingId === a.id;
                      return (
                        <div
                          key={a.id}
                          onClick={() => startEditArticle(a)}
                          className={`cursor-pointer neo-card-sm rounded-xl p-3 space-y-1 transition-colors ${
                            isEditing ? 'bg-[#FFFCE0]' : 'bg-[#FFFDF5] hover:bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            {st && (
                              <span
                                style={{ backgroundColor: st.bgColor, color: st.textColor }}
                                className="border border-[#111111] text-[10px] font-black px-1.5 py-0.5 rounded"
                              >
                                {st.code} {st.title}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteArticle(a.id);
                              }}
                              className="text-neutral-500 hover:text-red-600 p-1"
                              title="删除"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <div className="font-black text-sm">{a.title}</div>
                          <div className="text-[11px] font-bold text-neutral-500">
                            更新于 {a.updatedAt} · {a.isHot ? '🔥 首页热门' : '常规指南'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Right Editor */}
                <form
                  onSubmit={handleSaveArticle}
                  className="lg:col-span-7 neo-card bg-[#FFFDF5] rounded-2xl p-4 md:p-5 space-y-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-black">
                      {editingId ? '编辑已有文章' : '发布新文章'}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setShowPreview((v) => !v)}
                      className="neo-card-sm neo-press bg-[#F4EFE6] px-3 py-1.5 rounded-lg text-xs font-black inline-flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      {showPreview ? '返回编辑' : '手机排版预览'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block">
                      <span className="text-xs font-black">所属生命周期阶段</span>
                      <select
                        value={stageId}
                        onChange={(e) => setStageId(e.target.value)}
                        className="mt-1 w-full px-3 py-2 bg-white border-2 border-[#111111] rounded-xl text-sm font-bold"
                      >
                        {stages.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.code} · {st.title}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block">
                      <span className="text-xs font-black">搜索关键词标签（逗号分隔）</span>
                      <input
                        type="text"
                        value={tags}
                        onChange={(e) => setTags(e.target.value)}
                        placeholder="如：加班,倒班,补卡"
                        className="mt-1 w-full px-3 py-2 bg-white border-2 border-[#111111] rounded-xl text-sm font-bold"
                      />
                    </label>
                  </div>

                  <label className="block">
                    <span className="text-xs font-black">文章标题</span>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="用员工能一眼看懂的标题，比如：宿舍怎么申请、空调坏了找谁修？"
                      className="mt-1 w-full px-3 py-2 bg-white border-2 border-[#111111] rounded-xl text-sm font-bold"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-black">一句话摘要（显示在列表卡片上）</span>
                    <input
                      type="text"
                      value={summary}
                      onChange={(e) => setSummary(e.target.value)}
                      placeholder="一句话概括这篇解决什么问题"
                      className="mt-1 w-full px-3 py-2 bg-white border-2 border-[#111111] rounded-xl text-sm font-bold"
                    />
                  </label>

                  <div className="flex flex-wrap items-center gap-4">
                    <label className="inline-flex items-center gap-2 text-xs font-black cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isHot}
                        onChange={(e) => setIsHot(e.target.checked)}
                        className="w-4 h-4 accent-[#FF5E3A]"
                      />
                      置顶到首页「必看热门制度」
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs font-black">
                      预计阅读
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={readMinutes}
                        onChange={(e) => setReadMinutes(Number(e.target.value) || 3)}
                        className="w-14 px-2 py-1 bg-white border-2 border-[#111111] rounded-lg text-center"
                      />
                      分钟
                    </label>
                  </div>

                  {showPreview ? (
                    <div
                      className="handbook-prose bg-white border-2 border-[#111111] rounded-xl p-4 min-h-[260px]"
                      dangerouslySetInnerHTML={{ __html: previewHtml }}
                    />
                  ) : (
                    <label className="block">
                      <span className="text-xs font-black">正文内容（支持 Markdown：## 小标题、- 列表、**加粗**、表格）</span>
                      <textarea
                        rows={11}
                        required
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        className="mt-1 w-full p-3 bg-white border-2 border-[#111111] rounded-xl text-sm font-mono leading-relaxed"
                      />
                    </label>
                  )}

                  <button
                    type="submit"
                    className="w-full neo-card neo-press bg-[#2B59FF] text-white py-3 rounded-xl font-black text-sm flex items-center justify-center gap-2"
                  >
                    <Save className="w-4 h-4" strokeWidth={2.5} />
                    保存并立即生效（AI 虚拟 SSC 也会同步学到）
                  </button>
                </form>
              </div>
            )}

            {/* TAB 2: Employee Questions Inbox */}
            {tab === 'questions' && (
              <div className="space-y-3">
                {questions.length === 0 ? (
                  <div className="neo-card bg-[#FFFDF5] rounded-2xl p-8 text-center font-bold">
                    暂无员工留言提问
                  </div>
                ) : (
                  questions.map((q) => (
                    <div
                      key={q.id}
                      className={`neo-card rounded-2xl p-4 space-y-3 ${
                        q.status === 'pending' ? 'bg-[#FFFCE0]' : 'bg-[#FFFDF5]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="bg-[#111111] text-[#FFE600] text-xs font-black px-2 py-0.5 rounded">
                            {q.category}
                          </span>
                          <span className="text-xs font-black">
                            {q.userName}（{q.userPhone}）
                          </span>
                          <span className="text-xs font-bold text-neutral-500">{q.createdAt}</span>
                        </div>
                        <span
                          className={`border-2 border-[#111111] text-xs font-black px-2 py-0.5 rounded-lg inline-flex items-center gap-1 ${
                            q.status === 'answered' ? 'bg-[#00E676]' : 'bg-[#FF5E3A] text-white'
                          }`}
                        >
                          {q.status === 'answered' ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" /> 已回复
                            </>
                          ) : (
                            '待回复'
                          )}
                        </span>
                      </div>

                      <div className="text-base font-black">{q.question}</div>

                      {q.reply && (
                        <div className="bg-[#E6FFF0] border-2 border-[#111111] rounded-xl p-3 text-sm font-semibold">
                          <span className="font-black">已答复（{q.repliedAt}）：</span>
                          {q.reply}
                        </div>
                      )}

                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={replyDrafts[q.id] || ''}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))
                          }
                          placeholder={q.reply ? '补充或修改回复内容...' : '输入给这位员工的答复...'}
                          className="flex-1 px-3 py-2 bg-white border-2 border-[#111111] rounded-xl text-sm font-semibold"
                        />
                        <button
                          type="button"
                          onClick={() => handleReplyQuestion(q.id)}
                          className="neo-card-sm neo-press bg-[#2B59FF] text-white px-4 py-2 rounded-xl text-xs font-black whitespace-nowrap"
                        >
                          发送答复
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB 3: Contacts Directory */}
            {tab === 'contacts' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 space-y-3">
                  {contacts.map((c) => (
                    <div
                      key={c.id}
                      className="neo-card bg-[#FFFDF5] rounded-2xl p-4 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span
                            style={{ backgroundColor: c.color }}
                            className="w-4 h-4 rounded border-2 border-[#111111] inline-block"
                          />
                          <span className="font-black text-base">
                            {c.name} · {c.role}
                          </span>
                          <span className="text-xs font-bold text-neutral-500">{c.department}</span>
                        </div>
                        <div className="text-xs font-black">
                          电话：{c.phone} {c.wecom ? `｜ 企微：${c.wecom}` : ''}
                        </div>
                        <div className="text-xs font-semibold text-neutral-600">{c.scope}</div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.adminDeleteContact(c.id);
                          notify('已删除对接人');
                          await loadAll();
                        }}
                        className="text-neutral-500 hover:text-red-600 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={handleAddContact}
                  className="lg:col-span-5 neo-card bg-[#FFFDF5] rounded-2xl p-4 space-y-3 h-fit"
                >
                  <h2 className="text-base font-black">新增对接人</h2>
                  <input
                    required
                    value={cName}
                    onChange={(e) => setCName(e.target.value)}
                    placeholder="姓名（如：李明）"
                    className="w-full px-3 py-2 bg-white border-2 border-[#111111] rounded-xl text-sm font-bold"
                  />
                  <input
                    value={cRole}
                    onChange={(e) => setCRole(e.target.value)}
                    placeholder="职责头衔（如：车间考勤专员）"
                    className="w-full px-3 py-2 bg-white border-2 border-[#111111] rounded-xl text-sm font-bold"
                  />
                  <input
                    value={cDept}
                    onChange={(e) => setCDept(e.target.value)}
                    placeholder="部门（如：综合管理部）"
                    className="w-full px-3 py-2 bg-white border-2 border-[#111111] rounded-xl text-sm font-bold"
                  />
                  <input
                    required
                    value={cPhone}
                    onChange={(e) => setCPhone(e.target.value)}
                    placeholder="联系电话"
                    className="w-full px-3 py-2 bg-white border-2 border-[#111111] rounded-xl text-sm font-bold"
                  />
                  <input
                    value={cWecom}
                    onChange={(e) => setCWecom(e.target.value)}
                    placeholder="企业微信号（可选）"
                    className="w-full px-3 py-2 bg-white border-2 border-[#111111] rounded-xl text-sm font-bold"
                  />
                  <textarea
                    rows={2}
                    value={cScope}
                    onChange={(e) => setCScope(e.target.value)}
                    placeholder="负责答疑范围（如：社保办理、证明开具）"
                    className="w-full p-3 bg-white border-2 border-[#111111] rounded-xl text-sm font-bold"
                  />
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black">卡片色：</span>
                    {['#FFE600', '#00E676', '#FF5E3A', '#2B59FF', '#FF3B8D', '#9B51E0'].map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setCColor(hex)}
                        style={{ backgroundColor: hex }}
                        className={`w-6 h-6 rounded-md border-2 border-[#111111] ${
                          cColor === hex ? 'scale-110 ring-2 ring-[#111111]' : ''
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="submit"
                    className="w-full neo-card neo-press bg-[#FFE600] py-2.5 rounded-xl text-sm font-black"
                  >
                    保存对接人
                  </button>
                </form>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
