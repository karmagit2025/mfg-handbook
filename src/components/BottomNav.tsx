import { Home, Map, Wrench, Bot } from 'lucide-react';

export type TabKey = 'home' | 'lifecycle' | 'tools' | 'ai';

interface BottomNavProps {
  active: TabKey;
  onChange: (tab: TabKey) => void;
}

const TABS: Array<{ key: TabKey; label: string; icon: typeof Home; activeBg: string; activeText: string }> = [
  { key: 'home', label: '首页', icon: Home, activeBg: '#FFE600', activeText: '#111111' },
  { key: 'lifecycle', label: '全流程', icon: Map, activeBg: '#00E676', activeText: '#111111' },
  { key: 'tools', label: '工具箱', icon: Wrench, activeBg: '#FF5E3A', activeText: '#111111' },
  { key: 'ai', label: 'AI 问问', icon: Bot, activeBg: '#2B59FF', activeText: '#FFFFFF' },
];

export function BottomNav({ active, onChange }: BottomNavProps) {
  return (
    <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[440px] z-40 px-3 pb-[calc(env(safe-area-inset-bottom)+10px)] pt-2 bg-gradient-to-t from-[#F4EFE6] via-[#F4EFE6]/95 to-transparent">
      <div className="neo-card bg-[#FFFDF5] rounded-2xl p-1.5 grid grid-cols-4 gap-1.5">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = active === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => onChange(tab.key)}
              style={
                isActive
                  ? { backgroundColor: tab.activeBg, color: tab.activeText }
                  : undefined
              }
              className={`flex flex-col items-center justify-center py-2 rounded-xl transition-all duration-100 ${
                isActive
                  ? 'border-2 border-[#111111] shadow-[2px_2px_0px_#111111] -translate-y-0.5 font-black'
                  : 'text-neutral-700 font-bold hover:bg-neutral-100'
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" strokeWidth={isActive ? 2.8 : 2.2} />
              <span className="text-[11px] leading-none">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
