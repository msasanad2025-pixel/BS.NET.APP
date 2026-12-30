import React, { useState } from 'react';
import { Eye, EyeOff, ArrowLeft, Router, Palette, ShieldCheck, AlertCircle } from 'lucide-react';
import type { RouterConfig, RouterOsVersion, SessionState } from '../types/app';
import { testRouterConnection } from '../utils/generator';
import { saveRouter } from '../utils/storage';

interface LoginScreenProps {
  initialRouter: RouterConfig | null;
  onEnterSession: (session: SessionState) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ initialRouter, onEnterSession }) => {
  const [host, setHost] = useState(initialRouter?.host ?? '');
  const [port, setPort] = useState(initialRouter?.port ?? '');
  const [username, setUsername] = useState(initialRouter?.username ?? '');
  const [password, setPassword] = useState(initialRouter?.password ?? '');
  const [routerOsVersion, setRouterOsVersion] = useState<RouterOsVersion>(
    initialRouter?.routerOsVersion ?? 'v7'
  );
  const [remember, setRemember] = useState(Boolean(initialRouter?.remember));
  const [showPassword, setShowPassword] = useState(false);

  const [testing, setTesting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [canProceedOffline, setCanProceedOffline] = useState(false);

  const buildConfig = (): RouterConfig => {
    const rawHost = host.trim();
    const detectedProtocol: 'http' | 'https' =
      /^https:\/\//i.test(rawHost) || port.trim() === '443' ? 'https' : 'http';
    return {
      host: rawHost.replace(/^https?:\/\//i, ''),
      port: port.trim(),
      username: username.trim(),
      password,
      protocol: detectedProtocol,
      routerOsVersion,
      remember,
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setCanProceedOffline(false);

    if (!host.trim()) {
      setErrorMsg('الرجاء إدخال عنوان الراوتر (IP أو Domain).');
      return;
    }
    if (!username.trim()) {
      setErrorMsg('الرجاء إدخال اسم المستخدم للراوتر.');
      return;
    }

    const cfg = buildConfig();
    if (remember) {
      saveRouter(cfg);
    } else {
      saveRouter(null);
    }

    setTesting(true);
    const result = await testRouterConnection(cfg);
    setTesting(false);

    if (result.ok) {
      onEnterSession({
        mode: 'live',
        routerOsVersion,
        router: cfg,
        connectedAt: new Date().toISOString(),
      });
    } else if (result.isV6Info) {
      // RouterOS v6 has no REST API: let user enter cleanly in v6 local/export mode
      onEnterSession({
        mode: 'demo',
        routerOsVersion: 'v6',
        router: cfg,
        connectedAt: new Date().toISOString(),
        lastError: result.error,
      });
    } else {
      setErrorMsg(result.error ?? 'تعذر الاتصال بالراوتر.');
      setCanProceedOffline(true);
    }
  };

  const handleContinueOfflineWithRouterInfo = () => {
    const cfg = buildConfig();
    if (remember) {
      saveRouter(cfg);
    }
    onEnterSession({
      mode: 'demo',
      routerOsVersion,
      router: cfg.host ? cfg : null,
      connectedAt: new Date().toISOString(),
      lastError: errorMsg ?? undefined,
    });
  };

  const handleDemoMode = () => {
    setErrorMsg(null);
    onEnterSession({
      mode: 'demo',
      routerOsVersion,
      router: null,
      connectedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-[#0F172A] flex flex-col justify-center px-4 py-8 sm:py-12">
      <div className="w-full max-w-5xl mx-auto grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Right column (in RTL): Brand overview */}
        <div className="lg:col-span-5 space-y-5 text-center lg:text-start">
          <div className="inline-flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#0B6E7D] text-white flex items-center justify-center shadow-sm">
              <Router className="w-6 h-6" strokeWidth={2} />
            </div>
            <span className="text-2xl font-extrabold tracking-tight text-[#0F172A]" dir="ltr">
              BS.NET
            </span>
          </div>

          <h1
            className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] leading-snug"
            style={{ textWrap: 'balance' }}
          >
            إدارة وتوليد وطباعة كروت MikroTik User Manager v6 / v7
          </h1>

          <p className="text-[15px] text-[#475569] leading-relaxed max-w-md mx-auto lg:mx-0">
            أداة ويب عربية متجاوبة لإدارة الباقات وتوليد حتى 1000 كرت فريد وتخصيص التصميم وحفظ ملفات PDF جاهزة للطباعة بمقاس A4.
          </p>

          <div className="hidden lg:grid gap-3 pt-2 text-sm text-[#334155]">
            <div className="flex items-start gap-2.5">
              <span className="font-mono text-[#0B6E7D] font-bold tabular-nums">60</span>
              <span>كرتاً في كل صفحة A4 (شبكة 5 أعمدة × 12 صفاً) بدون انقسام.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#0B6E7D] shrink-0 mt-1" />
              <span>لا توجد أي بيانات راوتر أو شبكة ثابتة داخل الكود — خصوصيتك محفوظة على جهازك فقط.</span>
            </div>
          </div>
        </div>

        {/* Left column (in RTL): Login form */}
        <div className="lg:col-span-7">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-8 shadow-sm">
            <div className="flex items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-lg font-bold text-[#0F172A]">تسجيل الدخول للراوتر</h2>
                <p className="text-xs text-[#64748B] mt-1">
                  أدخل بيانات راوترك للاتصال عبر REST API أو ابدأ في وضع التصميم مباشرة
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* RouterOS Version Selector (v7 / v6) */}
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#334155]">
                  إصدار نظام الراوتر (MikroTik RouterOS)
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRouterOsVersion('v7')}
                    className={`min-h-[44px] px-3 rounded-xl border text-xs sm:text-sm font-bold transition-all ${
                      routerOsVersion === 'v7'
                        ? 'border-[#0B6E7D] bg-[#E6F4F6] text-[#0B6E7D]'
                        : 'border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    نظام 7 (RouterOS v7)
                  </button>
                  <button
                    type="button"
                    onClick={() => setRouterOsVersion('v6')}
                    className={`min-h-[44px] px-3 rounded-xl border text-xs sm:text-sm font-bold transition-all ${
                      routerOsVersion === 'v6'
                        ? 'border-[#0B6E7D] bg-[#E6F4F6] text-[#0B6E7D]'
                        : 'border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    نظام 6 (RouterOS v6)
                  </button>
                </div>
                {routerOsVersion === 'v6' && (
                  <p className="text-[11px] text-[#64748B]">
                    في نظام 6 يتم توليد وتصميم الكروت وتصدير PDF و CSV مباشرة للعمل مع User Manager v6.
                  </p>
                )}
              </div>

              {/* Host + Port */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-8">
                  <label htmlFor="router-host" className="block text-xs font-semibold text-[#334155] mb-1.5">
                    عنوان الراوتر (IP أو Domain)
                  </label>
                  <input
                    id="router-host"
                    type="text"
                    value={host}
                    onChange={(e) => setHost(e.target.value)}
                    placeholder="مثال: router.example.net"
                    autoComplete="off"
                    dir="ltr"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] bg-white text-sm font-mono text-[#0F172A] placeholder:text-[#94A3B8] placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
                  />
                </div>

                <div className="sm:col-span-4">
                  <label htmlFor="router-port" className="block text-xs font-semibold text-[#334155] mb-1.5">
                    البورت (Port)
                  </label>
                  <input
                    id="router-port"
                    type="text"
                    inputMode="numeric"
                    value={port}
                    onChange={(e) => setPort(e.target.value.replace(/[^\d]/g, ''))}
                    placeholder="80 / 443"
                    autoComplete="off"
                    dir="ltr"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] bg-white text-sm font-mono tabular-nums text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
                  />
                </div>
              </div>

              {/* Username & Password */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="router-user" className="block text-xs font-semibold text-[#334155] mb-1.5">
                    اسم المستخدم
                  </label>
                  <input
                    id="router-user"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="أدخل اسم مستخدم الراوتر"
                    autoComplete="off"
                    dir="ltr"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#CBD5E1] bg-white text-sm font-mono text-[#0F172A] placeholder:text-[#94A3B8] placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
                  />
                </div>

                <div>
                  <label htmlFor="router-pass" className="block text-xs font-semibold text-[#334155] mb-1.5">
                    كلمة المرور
                  </label>
                  <div className="relative">
                    <input
                      id="router-pass"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="أدخل كلمة المرور"
                      autoComplete="off"
                      dir="ltr"
                      className="w-full h-11 ps-11 pe-3.5 rounded-xl border border-[#CBD5E1] bg-white text-sm font-mono text-[#0F172A] placeholder:text-[#94A3B8] placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-[#0B6E7D]/30 focus:border-[#0B6E7D]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                      className="absolute inset-y-0 start-0 w-11 flex items-center justify-center text-[#64748B] hover:text-[#0F172A] transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Remember checkbox */}
              <label className="flex items-center gap-2.5 min-h-[40px] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="w-4 h-4 rounded border-[#CBD5E1] text-[#0B6E7D] accent-[#0B6E7D]"
                />
                <span className="text-sm text-[#334155]">
                  تذكر بيانات الاتصال على هذا الجهاز فقط
                </span>
              </label>

              {errorMsg && (
                <div className="rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-3.5 text-sm text-[#991B1B] flex flex-col gap-2.5">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <p className="leading-relaxed">{errorMsg}</p>
                  </div>
                  {canProceedOffline && (
                    <button
                      type="button"
                      onClick={handleContinueOfflineWithRouterInfo}
                      className="self-start h-10 px-4 rounded-lg bg-[#991B1B] text-white text-xs font-semibold hover:bg-[#7F1D1D] transition-colors"
                    >
                      متابعة في وضع التصميم والطباعة بدون اتصال
                    </button>
                  )}
                </div>
              )}

              <div className="pt-1 flex flex-col sm:flex-row gap-3">
                <button
                  type="submit"
                  disabled={testing}
                  className="flex-1 h-12 px-5 rounded-xl bg-[#0B6E7D] text-white text-sm font-bold hover:bg-[#095965] active:scale-[0.99] transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  <span>{testing ? 'جاري فحص الاتصال بالراوتر...' : 'اتصال بالراوتر'}</span>
                  {!testing && <ArrowLeft className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={handleDemoMode}
                  className="flex-1 h-12 px-5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] text-sm font-semibold hover:bg-[#EEF2F6] active:scale-[0.99] transition-all flex items-center justify-center gap-2"
                >
                  <Palette className="w-4 h-4 text-[#0B6E7D]" />
                  <span>وضع التجربة / التصميم بدون راوتر</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
