import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { toast } from 'sonner';
import {
  Eye,
  EyeOff,
  LockKeyhole,
  RefreshCw,
  UserRound,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Toaster } from '@/components/ui/sonner';
import { PortalAuthBrand } from './components/portal-auth-brand.jsx';
import './styles.css';
import './styles/portal-auth-plan-c.css';
import { savePortalAccount } from './pc/portal-session.js';
import { registrationPasswordError, registrationPasswordRequirement } from './pages/mobile-registration-password.js';

const screens = ['login', 'upgrade', 'forgot'];
const captchaSamples = ['YHJV', 'KR7M', 'NB4T'];
const demoLoginPasswords = { normal: '123456', missingEmail: '456789', upgrade: '567890' };

function useHashScreen() {
  const read = () => {
    const value = window.location.hash.replace('#/', '').trim();
    return screens.includes(value) ? value : 'login';
  };

  const [screen, setScreen] = useState(read);

  useEffect(() => {
    const onHash = () => setScreen(read());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const go = (next) => {
    window.location.hash = `/${next}`;
  };

  return [screen, go];
}

function BrandPanel() {
  return (
    <section className="brand-panel" aria-label="搜狐供应商协同门户">
      <img className="sohu-badge" src={import.meta.env.BASE_URL + 'sohu-logo.png'} alt="搜狐" />

      <div className="brand-content">
        <h1>
          搜狐供应商
          <br />
          协同门户
        </h1>
        <p>安全、便捷地完成供应商账号验证与协同操作</p>
      </div>
    </section>
  );
}

function AuthShell({ title, subtitle, icon, planC = false, children }) {
  return (
    <main className={planC ? 'auth-shell portal-auth-plan-c portal-auth-desktop' : 'auth-shell'}>
      <BrandPanel />
      {planC && <PortalAuthBrand />}
      <section className={planC ? 'auth-panel portal-auth-glass' : 'auth-panel'}>
        <div className="auth-card">
          <header className="auth-card-header">
            <div className="auth-icon">{icon}</div>
            <div>
              <h2>{title}</h2>
              {subtitle && <p>{subtitle}</p>}
            </div>
          </header>
          {children}
        </div>
      </section>
    </main>
  );
}

function FormField({ label, required = false, children, error, errorId, hint }) {
  return (
    <label className="form-field">
      <span className="field-title">
        {required && <em>*</em>}
        {label}
        {hint && <small className="auth-field-hint">{hint}</small>}
      </span>
      {children}
      {error && <span className="auth-field-error" id={errorId}>{error}</span>}
    </label>
  );
}

function PasswordField({ value, onChange, placeholder = '请输入密码', errorId, autoComplete = 'current-password' }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="password-field">
      <Input
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={errorId ? true : undefined}
        aria-describedby={errorId}
      />
      <button
        className="password-toggle"
        type="button"
        aria-label={visible ? '隐藏密码' : '显示密码'}
        onClick={() => setVisible((current) => !current)}
      >
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

function useDesktopEmailCode() {
  const [countdown, setCountdown] = useState(0);
  const [challenge, setChallenge] = useState(null);

  useEffect(() => {
    if (!countdown) return undefined;
    const timer = window.setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [countdown]);

  const issue = (account, email) => {
    setChallenge({ account, email: email.trim(), expiresAt: Date.now() + 5 * 60 * 1000 });
    setCountdown(60);
    toast.success('验证码已发送', { description: '演示验证码为 1234' });
  };

  return { countdown, challenge, issue };
}

function emailIsValid(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function DesktopEmailFields({ form, errors, change, onSend, countdown, reset = false }) {
  const emailErrorId = errors.email ? 'portal-email-error' : undefined;
  const codeErrorId = errors.code ? 'portal-email-code-error' : undefined;
  return <>
    <FormField label="注册邮箱" required error={errors.email} errorId={emailErrorId}>
      <div className="verify-row">
        <Input value={form.email} onChange={event => change('email', event.target.value)}
          placeholder={reset ? '请输入注册时邮箱' : '请输入注册邮箱'} type="email" autoComplete="email"
          aria-invalid={emailErrorId ? true : undefined} aria-describedby={emailErrorId} />
        <Button type="button" variant="secondary" className="auth-send-code" disabled={countdown > 0} onClick={onSend}>
          {countdown > 0 ? `${countdown}s 后重发` : '发送验证码'}
        </Button>
      </div>
    </FormField>
    <FormField label={reset ? '验证码' : '邮箱验证码'} required error={errors.code} errorId={codeErrorId}
      hint={reset ? '有效期 5 分钟' : undefined}>
      <Input value={form.code} onChange={event => change('code', event.target.value)}
        placeholder="请输入邮箱验证码" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
        aria-invalid={codeErrorId ? true : undefined} aria-describedby={codeErrorId} />
    </FormField>
  </>;
}

function LoginScreen({ go, onVerified, onUpgrade }) {
  const [form, setForm] = useState({ account: '', password: '', captcha: '', email: '', code: '' });
  const [captchaIndex, setCaptchaIndex] = useState(0);
  const captchaCode = captchaSamples[captchaIndex];
  const [errors, setErrors] = useState({});
  const { countdown, challenge, issue } = useDesktopEmailCode();
  const change = (field, value) => {
    setForm(current => ({ ...current, [field]: value }));
    setErrors(current => ({ ...current, [field]: undefined }));
  };
  const accountErrorId = errors.account ? 'login-account-error' : undefined;
  const passwordErrorId = errors.password ? 'login-password-error' : undefined;
  const captchaErrorId = errors.captcha ? 'login-captcha-error' : undefined;

  const validateCredentials = () => {
    const name = form.account.trim();
    if (!name || !form.password || !form.captcha) {
      setErrors({
        account: !name ? '请输入登录账号' : undefined,
        password: !form.password ? '请输入登录密码' : undefined,
        captcha: !form.captcha ? '请输入图形验证码' : undefined,
      });
      toast.warning('请输入账号、密码和验证码。');
      return null;
    }
    if (form.captcha.trim().toUpperCase() !== captchaCode) {
      setErrors({ captcha: '图形验证码不正确' });
      toast.warning('验证码不正确，请重新输入。');
      return null;
    }
    if (form.password === demoLoginPasswords.missingEmail) {
      setErrors({ account: '当前账号未维护注册邮箱' });
      toast.warning('当前账号未维护注册邮箱，暂时无法登录。', {
        description: '为保障账号安全，请联系搜狐业务对接人补充注册邮箱后重新登录。',
        duration: 5000,
      });
      return null;
    }
    if (form.password === demoLoginPasswords.upgrade) {
      toast.warning('为保障账号安全，请先修改密码。');
      onUpgrade(name);
      return null;
    }
    if (form.password !== demoLoginPasswords.normal) {
      setErrors({ password: '密码错误' });
      return null;
    }
    return name;
  };

  const sendCode = () => {
    const name = validateCredentials();
    if (!name) return;
    if (!emailIsValid(form.email)) {
      setErrors({ email: '请输入正确的注册邮箱' });
      return toast.warning('请输入正确的注册邮箱。');
    }
    setErrors({});
    issue(name, form.email);
  };

  const onSubmit = (event) => {
    event.preventDefault();
    const name = validateCredentials();
    if (!name) return;
    if (!emailIsValid(form.email)) {
      setErrors({ email: '请输入正确的注册邮箱' });
      return;
    }
    if (challenge?.account !== name || challenge.email !== form.email.trim() || form.code.trim() !== '1234') {
      setErrors({ code: '请获取并填写正确的邮箱验证码' });
      return toast.warning('请获取并填写正确的邮箱验证码。');
    }
    onVerified(name);
  };

  return (
    <AuthShell
      title="用户登录"
      subtitle="Please login or register"
      planC
      icon={<UserRound size={20} />}
    >
      <form className="auth-form" onSubmit={onSubmit} noValidate>
        <FormField label="账号" required error={errors.account} errorId={accountErrorId}>
          <Input
            value={form.account}
            onChange={event => change('account', event.target.value)}
            placeholder="请输入登录账号"
            autoComplete="username"
            aria-invalid={accountErrorId ? true : undefined}
            aria-describedby={accountErrorId}
          />
        </FormField>

        <FormField label="密码" required error={errors.password} errorId={passwordErrorId}>
          <PasswordField value={form.password} onChange={value => change('password', value)}
            placeholder="请输入登录密码" errorId={passwordErrorId} />
        </FormField>

        <FormField label="验证码" required error={errors.captcha} errorId={captchaErrorId}>
          <div className="captcha-row">
            <Input
              value={form.captcha}
              onChange={event => change('captcha', event.target.value)}
              placeholder="请输入验证码"
              aria-invalid={captchaErrorId ? true : undefined}
              aria-describedby={captchaErrorId}
            />
            <div className="captcha-code">{captchaCode}</div>
            <Button type="button" variant="ghost" size="sm" className="captcha-refresh" onClick={() => {
              setCaptchaIndex((index) => (index + 1) % captchaSamples.length);
              change('captcha', '');
            }}>
              <RefreshCw size={14} />
              换一张
            </Button>
          </div>
        </FormField>

        <div className="auth-email-divider" aria-hidden="true" />
        <DesktopEmailFields form={form} errors={errors} change={change} onSend={sendCode} countdown={countdown} />

        <div className="form-tools portal-login-links">
          <a className="portal-register-link" href="#/mobile/register-supplier?map=1" target="_blank" rel="noopener">
            受邀注册演示
          </a>
          <Button type="button" variant="link" className="password-link" onClick={() => go('forgot')}>
            修改密码
          </Button>
        </div>

        <Button type="submit" size="lg" className="submit-button">
          登录
        </Button>
      </form>
    </AuthShell>
  );
}

function PasswordResetScreen({ go, upgrade, upgradeAccount }) {
  const [form, setForm] = useState({
    account: upgrade ? upgradeAccount || 'oldpwd' : '', email: '', code: '', password: '', confirm: '',
  });
  const [errors, setErrors] = useState({});
  const { countdown, challenge, issue } = useDesktopEmailCode();

  const change = (field, value) => {
    setForm(current => ({ ...current, [field]: value }));
    setErrors(current => ({ ...current, [field]: undefined, ...(field === 'password' && { confirm: undefined }) }));
  };
  const errorId = field => errors[field] ? 'reset-' + field + '-error' : undefined;
  const identityErrors = () => ({
    ...(!form.account.trim() && { account: '请输入登录账号' }),
    ...(!emailIsValid(form.email) && { email: '请输入正确的注册邮箱' }),
  });
  const sendCode = () => {
    const next = identityErrors();
    setErrors(next);
    if (!Object.keys(next).length) issue(form.account.trim(), form.email);
  };

  const onSubmit = (event) => {
    event.preventDefault();
    const next = identityErrors();
    if (challenge?.account !== form.account.trim() || challenge.email !== form.email.trim()) {
      next.code = '请先获取邮箱验证码';
    } else if (Date.now() > challenge.expiresAt) {
      next.code = '验证码已过期，请重新获取';
    } else if (form.code.trim() !== '1234') {
      next.code = '邮箱验证码错误';
    }
    const passwordError = registrationPasswordError(form.password);
    if (passwordError) next.password = passwordError;
    if (!form.confirm) next.confirm = '请再次输入密码';
    else if (form.confirm !== form.password) next.confirm = '两次输入的密码不一致';
    setErrors(next);
    if (Object.keys(next).length) return;
    toast.success('密码修改成功');
    if (upgrade) window.setTimeout(() => go('login'), 600);
  };

  return (
    <AuthShell title="修改密码" subtitle="Reset your password" planC icon={<LockKeyhole size={20} />}>
      <form className="auth-form auth-reset-form" onSubmit={onSubmit} noValidate>
        <FormField label="账号" required error={errors.account} errorId={errorId('account')}>
          <Input value={form.account} onChange={event => change('account', event.target.value)}
            placeholder="请输入登录账号" readOnly={upgrade} autoComplete="username"
            aria-invalid={errors.account ? true : undefined} aria-describedby={errorId('account')} />
        </FormField>

        <DesktopEmailFields form={form} errors={errors} change={change} onSend={sendCode} countdown={countdown} reset />

        <FormField label="新密码" required error={errors.password} errorId={errorId('password')}>
          <PasswordField value={form.password} onChange={value => change('password', value)}
            placeholder="请输入新密码" autoComplete="new-password" errorId={errorId('password')} />
          {!errors.password && <small className="auth-password-hint">{registrationPasswordRequirement}</small>}
        </FormField>
        <FormField label="密码确认" required error={errors.confirm} errorId={errorId('confirm')}>
          <PasswordField value={form.confirm} onChange={value => change('confirm', value)}
            placeholder="请再次输入密码" autoComplete="new-password" errorId={errorId('confirm')} />
        </FormField>

        <div className="action-row auth-reset-actions">
          <Button type="button" variant="outline" size="lg" onClick={() => go('login')}>返回</Button>
          <Button type="submit" size="lg" className="submit-button">提交</Button>
        </div>
      </form>
    </AuthShell>
  );
}

function App() {
  const [screen, go] = useHashScreen();
  const [upgradeAccount, setUpgradeAccount] = useState('');
  const openUpgrade = account => {
    setUpgradeAccount(account);
    go('upgrade');
  };
  const verify = (account) => {
    try { savePortalAccount(account); }
    catch { return toast.error('浏览器会话保存失败，请检查浏览器设置后重试。'); }
    go('portal/profile');
  };

  const page = screen === 'login'
    ? <LoginScreen go={go} onVerified={verify} onUpgrade={openUpgrade} />
    : <PasswordResetScreen key={screen} go={go} upgrade={screen === 'upgrade'} upgradeAccount={upgradeAccount} />;

  return (
    <>
      <Toaster />
      {page}
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
