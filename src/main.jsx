import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  RefreshCw,
  ShieldCheck,
  UserRound,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Toaster } from '@/components/ui/sonner';
import { PortalAuthBrand } from './components/portal-auth-brand.jsx';
import './styles.css';
import './styles/portal-auth-plan-c.css';
import { savePortalAccount } from './pc/portal-session.js';

const screens = ['login', 'email', 'upgrade', 'forgot'];
const captchaSamples = ['YHJV', 'KR7M', 'NB4T'];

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

function FormField({ label, required = false, children }) {
  return (
    <label className="form-field">
      <span className="field-title">
        {required && <em>*</em>}
        {label}
      </span>
      {children}
    </label>
  );
}

function PasswordField({ value, onChange, placeholder = '请输入密码' }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="password-field">
      <Input
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete="current-password"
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

function LoginScreen({ go, onAccount }) {
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [captcha, setCaptcha] = useState('');
  const [captchaIndex, setCaptchaIndex] = useState(0);
  const captchaCode = captchaSamples[captchaIndex];

  const onSubmit = (event) => {
    event.preventDefault();
    const name = account.trim();
    const key = name.toLowerCase();
    if (!name || !password || !captcha) return toast.warning('请输入账号、密码和验证码。');
    if (captcha.trim().toUpperCase() !== captchaCode) return toast.warning('验证码不正确，请重新输入。');

    if (key === 'noemail') {
      toast.warning('当前账号未维护注册邮箱，暂时无法登录。', {
        description: '为保障账号安全，请联系搜狐业务对接人补充注册邮箱后重新登录。',
        duration: 5000,
      });
      return;
    }

    onAccount(name);
    if (key === 'oldpwd') {
      toast.warning('为保障账号安全，请先修改密码。');
      go('upgrade');
      return;
    }

    go('email');
  };

  return (
    <AuthShell
      title="用户登录"
      subtitle="Please login or register"
      planC
      icon={<UserRound size={20} />}
    >
      <form className="auth-form" onSubmit={onSubmit}>
        <FormField label="账号" required>
          <Input
            value={account}
            onChange={(event) => setAccount(event.target.value)}
            placeholder="请输入登录账号"
            autoComplete="username"
          />
        </FormField>

        <FormField label="密码" required>
          <PasswordField value={password} onChange={setPassword} placeholder="请输入登录密码" />
        </FormField>

        <FormField label="验证码" required>
          <div className="captcha-row">
            <Input
              value={captcha}
              onChange={(event) => setCaptcha(event.target.value)}
              placeholder="请输入验证码"
            />
            <div className="captcha-code">{captchaCode}</div>
            <Button type="button" variant="ghost" size="sm" className="captcha-refresh" onClick={() => {
              setCaptchaIndex((index) => (index + 1) % captchaSamples.length);
              setCaptcha('');
            }}>
              <RefreshCw size={14} />
              换一张
            </Button>
          </div>
        </FormField>

        <div className="form-tools">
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

function EmailScreen({ go, onVerified }) {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    if (!countdown) return undefined;
    const timer = window.setInterval(() => {
      setCountdown((current) => Math.max(current - 1, 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [countdown]);

  const [sentEmail, setSentEmail] = useState('');
  const sendCode = () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return toast.warning('请输入正确的注册邮箱。');
    setSentEmail(email.trim());
    setCountdown(60);
    toast.success('验证码已发送', { description: '演示验证码为 1234' });
  };

  const onSubmit = (event) => {
    event.preventDefault();
    if (!sentEmail || sentEmail !== email.trim() || code.trim() !== '1234') return toast.warning('请获取并填写正确的邮箱验证码。');
    onVerified();
  };

  return (
    <AuthShell
      title="安全验证"
      subtitle="请输入注册邮箱及邮箱验证码"
      planC
      icon={<ShieldCheck size={20} />}
    >
      <form className="auth-form" onSubmit={onSubmit}>
        <FormField label="注册邮箱" required>
          <div className="verify-row">
            <Input
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="请输入注册邮箱"
              type="email"
            />
            <Button
              type="button"
              variant="link"
              className="auth-send-code"
              disabled={countdown > 0}
              onClick={sendCode}
            >
              {countdown > 0 ? `${countdown}s 后重发` : '获取验证码'}
            </Button>
          </div>
        </FormField>

        <FormField label="邮箱验证码" required>
          <Input
            value={code}
            onChange={(event) => setCode(event.target.value)}
            placeholder="请输入验证码"
            maxLength={6}
          />
        </FormField>

        <div className="action-row">
          <Button type="button" variant="outline" size="lg" onClick={() => go('login')}>
            <ArrowLeft size={16} />
            返回
          </Button>
          <Button type="submit" size="lg" className="submit-button compact-submit">
            确定
          </Button>
        </div>
      </form>
    </AuthShell>
  );
}

function UpgradeScreen({ go }) {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    if (!countdown) return undefined;
    const timer = window.setInterval(() => {
      setCountdown((current) => Math.max(current - 1, 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [countdown]);

  const sendCode = () => {
    setCountdown(60);
    toast.success('验证码已发送');
  };

  const onSubmit = (event) => {
    event.preventDefault();
    toast.success('密码修改成功');
    window.setTimeout(() => go('login'), 600);
  };

  return (
    <AuthShell
      title="修改密码"
      subtitle="请完成密码修改后重新登录"
      icon={<LockKeyhole size={20} />}
    >
      <form className="auth-form" onSubmit={onSubmit}>
        <FormField label="账号" required>
          <Input value="oldpwd" readOnly className="read-only-input" />
        </FormField>

        <FormField label="注册邮箱" required>
          <Input
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="请输入注册邮箱"
            type="email"
          />
        </FormField>

        <FormField label="邮箱验证码" required>
          <div className="verify-row">
            <Input
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="请输入验证码"
              maxLength={6}
            />
            <Button
              type="button"
              variant="outline"
              disabled={countdown > 0}
              onClick={sendCode}
            >
              {countdown > 0 ? `${countdown}s 后重发` : '发送验证码'}
            </Button>
          </div>
        </FormField>

        <FormField label="新密码" required>
          <PasswordField value={password} onChange={setPassword} placeholder="请输入新密码" />
        </FormField>

        <FormField label="确认密码" required>
          <PasswordField value={confirm} onChange={setConfirm} placeholder="请再次输入新密码" />
        </FormField>

        <div className="action-row">
          <Button type="button" variant="outline" size="lg" onClick={() => go('login')}>
            返回
          </Button>
          <Button type="submit" size="lg" className="submit-button compact-submit">
            提交
          </Button>
        </div>
      </form>
    </AuthShell>
  );
}

function ForgotScreen({ go }) {
  const [account, setAccount] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    if (!countdown) return undefined;
    const timer = window.setInterval(() => {
      setCountdown((current) => Math.max(current - 1, 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [countdown]);

  const onSubmit = (event) => {
    event.preventDefault();
    toast.success('密码修改成功');
  };

  return (
    <AuthShell
      title="修改密码"
      subtitle="通过注册邮箱验证身份"
      icon={<LockKeyhole size={20} />}
    >
      <form className="auth-form" onSubmit={onSubmit}>
        <FormField label="账号" required>
          <Input
            value={account}
            onChange={(event) => setAccount(event.target.value)}
            placeholder="请输入登录账号"
          />
        </FormField>

        <FormField label="注册邮箱" required>
          <Input
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="请输入注册邮箱"
            type="email"
          />
        </FormField>

        <FormField label="邮箱验证码" required>
          <div className="verify-row">
            <Input
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="请输入验证码"
            />
            <Button
              type="button"
              variant="outline"
              disabled={countdown > 0}
              onClick={() => {
                setCountdown(60);
                toast.success('验证码已发送');
              }}
            >
              {countdown > 0 ? `${countdown}s 后重发` : '发送验证码'}
            </Button>
          </div>
        </FormField>

        <FormField label="新密码" required>
          <PasswordField value={password} onChange={setPassword} placeholder="请输入新密码" />
        </FormField>

        <FormField label="确认密码" required>
          <PasswordField value={confirm} onChange={setConfirm} placeholder="请再次输入新密码" />
        </FormField>

        <div className="action-row">
          <Button type="button" variant="outline" size="lg" onClick={() => go('login')}>
            返回
          </Button>
          <Button type="submit" size="lg" className="submit-button compact-submit">
            提交
          </Button>
        </div>
      </form>
    </AuthShell>
  );
}

function App() {
  const [screen, go] = useHashScreen();
  const [account, setAccount] = useState('');
  const verify = () => {
    if (!account) {
      go('login');
      return;
    }
    try { savePortalAccount(account); }
    catch { return toast.error('浏览器会话保存失败，请检查浏览器设置后重试。'); }
    go('portal/profile');
  };

  let page;
  if (screen === 'email') page = <EmailScreen go={go} onVerified={verify} />;
  else if (screen === 'upgrade') page = <UpgradeScreen go={go} />;
  else if (screen === 'forgot') page = <ForgotScreen go={go} />;
  else page = <LoginScreen go={go} onAccount={setAccount} />;

  return (
    <>
      <Toaster />
      {page}
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
