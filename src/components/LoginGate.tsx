import { useState } from 'react';
import { ShieldCheck, Smartphone, Sparkles, ArrowRight, Wrench } from 'lucide-react';
import { api } from '../api';
import type { SessionUser } from '../types';

interface LoginGateProps {
  authMode: string;
  onSuccess: (user: SessionUser) => void;
}

export function LoginGate({ authMode, onSuccess }: LoginGateProps) {
  const [phone, setPhone] = useState(authMode === 'demo' ? '13800138000' : '');
  const [code, setCode] = useState(authMode === 'demo' ? '123456' : '');
  const [otpSent, setOtpSent] = useState(false);
  const [hint, setHint] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSendOtp() {
    setError('');
    setHint('');
    if (!phone.trim()) {
      setError('请先输入员工手机号');
      return;
    }
    try {
      setLoading(true);
      const res = await api.sendOtp(phone.trim());
      setOtpSent(true);
      setHint(res.message);
      if (res.demoOtp) setCode(res.demoOtp);
    } catch (err) {
      setError(err instanceof Error ? err.message : '发送失败');
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!phone.trim() || !code.trim()) {
      setError('请输入手机号和短信验证码');
      return;
    }
    try {
      setLoading(true);
      const res = await api.login(phone.trim(), code.trim());
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : '登录失败');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-dvh bg-dot-grid flex items-center justify-center p-4">
      <div className="w-full max-w-[420px] space-y-4">
        {/* Top Poster Hero */}
        <div className="neo-card-lg bg-[#FFE600] rounded-2xl p-5 relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="neo-badge bg-[#111111] text-[#FFE600] text-xs font-black px-2.5 py-1 rounded-md uppercase tracking-wider -rotate-1 inline-flex items-center gap-1">
              <Wrench className="w-3.5 h-3.5" strokeWidth={2.8} />
              DIGITAL SSC · 2026
            </span>
            <span className="neo-badge bg-[#FF5E3A] text-white text-xs font-black px-2.5 py-1 rounded-md rotate-2">
              内部专属
            </span>
          </div>

          <h1 className="text-3xl font-black leading-tight tracking-tight text-[#111111]">
            造物工坊
            <br />
            员工自助通关手册
          </h1>
          <p className="mt-2.5 text-sm font-bold text-[#111111]/85 leading-relaxed">
            从入职第 1 天到离职交接，工资、请假、食堂宿舍、安全红线和 AI 答疑，手机上一次搞定。
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {['01 入职清单', '03 加班费计算', '04 班车宿舍', 'AI 虚拟 SSC'].map((tag) => (
              <span
                key={tag}
                className="bg-[#FFFDF5] border-2 border-[#111111] text-[11px] font-black px-2 py-0.5 rounded-md"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Login Form Card */}
        <form onSubmit={handleLogin} className="neo-card bg-[#FFFDF5] rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#2B59FF] text-white border-2 border-[#111111] flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" strokeWidth={2.5} />
            </div>
            <div>
              <h2 className="text-base font-black">在职员工验证码登录</h2>
              <p className="text-xs font-semibold text-neutral-600">
                {authMode === 'external'
                  ? '已接入公司统一员工账号与短信验证'
                  : '当前为演示模式 · 可一键切换体验身份'}
              </p>
            </div>
          </div>

          {authMode === 'demo' && (
            <div className="bg-[#F4EFE6] border-2 border-[#111111] rounded-xl p-3 space-y-2">
              <div className="text-[11px] font-black uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-[#2B59FF]" strokeWidth={2.8} />
                演示模式快捷填入（验证码 123456）
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPhone('13612345678');
                    setCode('123456');
                    setError('');
                  }}
                  className="neo-card-sm neo-press bg-[#00E676] text-[#111111] rounded-lg px-2.5 py-2 text-left"
                >
                  <div className="text-xs font-black">一线技师 · 张伟</div>
                  <div className="text-[11px] font-bold opacity-80">13612345678</div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPhone('13800138000');
                    setCode('123456');
                    setError('');
                  }}
                  className="neo-card-sm neo-press bg-[#FF3B8D] text-white rounded-lg px-2.5 py-2 text-left"
                >
                  <div className="text-xs font-black">HR 管理员 · 陈敏</div>
                  <div className="text-[11px] font-bold opacity-90">含 /admin 后台</div>
                </button>
              </div>
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-black mb-1.5">员工手机号</label>
              <div className="relative">
                <Smartphone
                  className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-600"
                  strokeWidth={2.5}
                />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="请输入公司登记手机号"
                  className="w-full pl-9 pr-3 py-2.5 bg-white border-2 border-[#111111] rounded-xl font-bold text-sm focus:outline-none focus:bg-[#FFFCE0]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-black mb-1.5">短信验证码</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="6 位验证码"
                  className="flex-1 px-3 py-2.5 bg-white border-2 border-[#111111] rounded-xl font-bold text-sm tracking-widest focus:outline-none focus:bg-[#FFFCE0]"
                />
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleSendOtp}
                  className="neo-card-sm neo-press bg-[#FFE600] text-[#111111] px-3.5 py-2.5 rounded-xl text-xs font-black whitespace-nowrap disabled:opacity-50"
                >
                  {otpSent ? '重新获取' : '一键发码'}
                </button>
              </div>
            </div>
          </div>

          {hint && (
            <div className="text-xs font-bold bg-[#E6FFF0] border-2 border-[#111111] rounded-lg px-3 py-2">
              {hint}
            </div>
          )}
          {error && (
            <div className="text-xs font-bold bg-[#FFE5E5] text-[#B91C1C] border-2 border-[#111111] rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full neo-card neo-press bg-[#2B59FF] text-white py-3.5 rounded-xl font-black text-base flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <span>{loading ? '核验身份中...' : '进入员工手册'}</span>
            <ArrowRight className="w-5 h-5" strokeWidth={2.8} />
          </button>
        </form>
      </div>
    </div>
  );
}
