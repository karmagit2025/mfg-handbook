import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from './api';
import { LoginGate } from './components/LoginGate';
import { BottomNav, type TabKey } from './components/BottomNav';
import { ArticleModal } from './components/ArticleModal';
import { FeedbackSheet } from './components/FeedbackSheet';
import { HomePage } from './pages/HomePage';
import { LifecyclePage } from './pages/LifecyclePage';
import { ToolsPage } from './pages/ToolsPage';
import { AiSscPage } from './pages/AiSscPage';
import { AdminPage } from './pages/AdminPage';
import type { Article, BootstrapPayload, SessionUser } from './types';

export default function App() {
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [authMode, setAuthMode] = useState('demo');
  const [aiEnabled, setAiEnabled] = useState(false);

  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [tab, setTab] = useState<TabKey>('home');
  const [selectedStageId, setSelectedStageId] = useState<string | null>(null);
  const [activeArticle, setActiveArticle] = useState<Article | null>(null);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackCategory, setFeedbackCategory] = useState<string>('考勤与薪酬');
  const [aiSeedPrompt, setAiSeedPrompt] = useState<string | undefined>(undefined);
  const [adminMode, setAdminMode] = useState(() => window.location.pathname.startsWith('/admin'));

  const loadHandbook = useCallback(async () => {
    const payload = await api.bootstrap();
    setData(payload);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const me = await api.me();
        setAuthMode(me.authMode);
        setAiEnabled(me.aiEnabled);
        if (me.user) {
          setUser(me.user);
          await loadHandbook();
        }
      } finally {
        setBooting(false);
      }
    })();
  }, [loadHandbook]);

  const stageMap = useMemo(
    () => new Map((data?.stages || []).map((s) => [s.id, s])),
    [data?.stages]
  );

  async function handleLoginSuccess(loggedInUser: SessionUser) {
    setUser(loggedInUser);
    await loadHandbook();
  }

  async function handleLogout() {
    await api.logout();
    setUser(null);
    setData(null);
    setAdminMode(false);
  }

  async function handleToggleChecklist(itemId: string, nextCompleted: boolean) {
    if (!data) return;
    const prev = data.completedChecklistIds;
    const next = nextCompleted
      ? Array.from(new Set([...prev, itemId]))
      : prev.filter((id) => id !== itemId);
    setData({ ...data, completedChecklistIds: next });
    try {
      await api.toggleChecklist(itemId, nextCompleted);
    } catch {
      setData({ ...data, completedChecklistIds: prev });
    }
  }

  if (booting) {
    return (
      <div className="min-h-dvh bg-dot-grid flex items-center justify-center p-6">
        <div className="neo-card bg-[#FFE600] px-6 py-4 rounded-2xl font-black text-base">
          正在加载员工通关手册...
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginGate authMode={authMode} onSuccess={handleLoginSuccess} />;
  }

  if (adminMode && user.isAdmin) {
    return (
      <AdminPage
        onExit={async () => {
          setAdminMode(false);
          window.history.replaceState({}, '', '/');
          await loadHandbook();
        }}
      />
    );
  }

  const pendingQuestions = (data?.myQuestions || []).filter((q) => q.status === 'pending').length;

  return (
    <div className="min-h-dvh bg-dot-grid flex justify-center">
      {/* Mobile-First Frame */}
      <main className="w-full max-w-[440px] min-h-dvh px-3.5 pt-3 relative">
        {data && tab === 'home' && (
          <HomePage
            user={user}
            stages={data.stages}
            articles={data.articles}
            pendingQuestionCount={pendingQuestions}
            onOpenArticle={setActiveArticle}
            onJumpStage={(stId) => {
              setSelectedStageId(stId);
              setTab('lifecycle');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onJumpAi={(q) => {
              if (q) setAiSeedPrompt(q);
              setTab('ai');
            }}
            onOpenFeedback={(cat) => {
              if (cat) setFeedbackCategory(cat);
              setFeedbackOpen(true);
            }}
            onOpenAdmin={() => {
              setAdminMode(true);
              window.history.replaceState({}, '', '/admin');
            }}
            onLogout={handleLogout}
          />
        )}

        {data && tab === 'lifecycle' && (
          <LifecyclePage
            stages={data.stages}
            articles={data.articles}
            selectedStageId={selectedStageId}
            onSelectStage={setSelectedStageId}
            onOpenArticle={setActiveArticle}
          />
        )}

        {data && tab === 'tools' && (
          <ToolsPage
            checklist={data.checklist}
            completedIds={data.completedChecklistIds}
            contacts={data.contacts}
            articles={data.articles}
            onToggleChecklist={handleToggleChecklist}
            onOpenArticle={setActiveArticle}
          />
        )}

        {data && tab === 'ai' && (
          <AiSscPage
            aiEnabled={aiEnabled}
            seedPrompt={aiSeedPrompt}
            articles={data.articles}
            onConsumeSeedPrompt={() => setAiSeedPrompt(undefined)}
            onOpenArticle={setActiveArticle}
            onOpenFeedback={(cat) => {
              if (cat) setFeedbackCategory(cat);
              setFeedbackOpen(true);
            }}
          />
        )}

        <BottomNav active={tab} onChange={(nextTab) => {
          setTab(nextTab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }} />

        <ArticleModal
          article={activeArticle}
          stage={activeArticle ? stageMap.get(activeArticle.stageId) : undefined}
          onClose={() => setActiveArticle(null)}
          onAskAi={(q) => {
            setAiSeedPrompt(q);
            setTab('ai');
          }}
          onOpenFeedback={(cat) => {
            setFeedbackCategory(cat);
            setFeedbackOpen(true);
          }}
        />

        <FeedbackSheet
          open={feedbackOpen}
          defaultCategory={feedbackCategory}
          myQuestions={data?.myQuestions || []}
          onClose={() => setFeedbackOpen(false)}
          onSubmitted={(record) => {
            if (!data) return;
            setData({ ...data, myQuestions: [record, ...data.myQuestions] });
          }}
        />
      </main>
    </div>
  );
}
