import { useEffect, useState } from 'react';
import { focusFormError } from '../components/mobile/validation.js';
import { useDirtyForm } from './mobile-interaction.jsx';
import { procurementNoticeRoute } from './mobile-portal-procurement.js';
import { readMobileSearch } from './mobile-prototype-runtime.js';
import { registrationPasswordError } from './mobile-registration-password.js';

const emptyReset = { account: '', email: '', code: '', password: '', confirm: '' };

function useCodeCountdown(initial = 0) {
  const [countdown, setCountdown] = useState(initial);
  useEffect(() => {
    if (!countdown) return;
    const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);
  return [countdown, setCountdown];
}

export function usePortalAuthController({ scene, shot, mapParams, portalApi, notify, go }) {
  const emailExample = scene === 'portal-email';
  const [portalErrors, setPortalErrors] = useState({});
  const [historicalEmail, setHistoricalEmail] = useState(Boolean(shot && emailExample));
  const [portal, setPortal] = useState(() => ({
    account: emailExample && !shot ? 'supplier-demo' : '',
    password: emailExample ? (shot ? 'prototype123' : '123456') : '',
    captcha: emailExample ? '39qq' : '',
    email: emailExample ? (shot ? '675756300@qq.com' : 'supplier@example.com') : '',
    code: '',
  }));
  const [countdown, setCountdown] = useCodeCountdown(emailExample ? 55 : 0);
  const [captcha, setCaptcha] = useState(emailExample ? '39qq' : 'cbvs');
  const [passwordScreen, setPasswordScreen] = useState(mapParams.panel === 'password');
  const [reset, setReset] = useState(emptyReset);
  const [resetChallenge, setResetChallenge] = useState(null);
  const [resetCountdown, setResetCountdown] = useCodeCountdown();
  const portalGuard = useDirtyForm(
    { portal, reset, passwordScreen },
    scene.startsWith('portal'),
  );

  function changePortal(key, value) {
    setPortal(current => ({ ...current, [key]: value }));
    setPortalErrors(current => ({ ...current, [key]: undefined }));
  }

  function changeReset(key, value) {
    setReset(current => ({ ...current, [key]: value }));
    setPortalErrors(current => ({
      ...current, [key]: undefined, ...(key === 'password' && { confirm: undefined }),
    }));
  }

  function showPortalError(key, message) {
    setPortalErrors({ [key]: message });
    notify('');
    focusFormError();
  }

  function sendPortalCode() {
    if (countdown) return;
    const credentials = portalApi.validateLogin(portal, captcha);
    if (credentials.message) return showPortalError(credentials.field, credentials.message);
    const result = portalApi.sendAuthCode(portal.email, credentials.account, { login: true });
    if (result.message) return showPortalError(result.field, result.message);
    setPortalErrors({});
    setCountdown(60);
    notify('演示验证码：' + result.code + '；未发送真实邮件');
  }

  function submitPortalLogin() {
    const credentials = portalApi.validateLogin(portal, captcha);
    if (credentials.message) return showPortalError(credentials.field, credentials.message);
    if (shot && !historicalEmail) {
      setPortal(current => ({ ...current, account: credentials.account, email: credentials.email }));
      setPortalErrors({});
      setHistoricalEmail(true);
      return;
    }
    const result = portalApi.verifyLogin({ ...portal, account: credentials.account });
    if (result.message) return showPortalError(result.field, result.message);
    portalGuard.accept();
    notify('');
    go(procurementNoticeRoute(readMobileSearch()) || 'workspace-home');
  }

  function enterPassword() {
    setReset({ ...emptyReset, account: portal.account });
    setPortalErrors({});
    setPasswordScreen(true);
  }

  function leavePassword() {
    setPasswordScreen(false);
    setReset(emptyReset);
    setResetChallenge(null);
    setResetCountdown(0);
    setPortalErrors({});
  }

  function sendResetCode() {
    if (resetCountdown) return;
    const account = reset.account.trim();
    if (!account) return showPortalError('account', '请输入登录账号');
    const result = portalApi.sendAuthCode(reset.email, account);
    if (result.message) return showPortalError(result.field, result.message);
    setResetChallenge({ account, email: reset.email.trim(), expiresAt: Date.now() + 5 * 60 * 1000 });
    setPortalErrors({});
    setResetCountdown(60);
    notify('演示验证码：' + result.code + '；未发送真实邮件');
  }

  function submitPassword() {
    const account = reset.account.trim();
    if (!account) return showPortalError('account', '请输入登录账号');
    if (!reset.email.trim()) return showPortalError('email', '请填写注册邮箱');
    if (resetChallenge?.account !== account || resetChallenge.email !== reset.email.trim()) {
      return showPortalError('code', '请先获取邮箱验证码');
    }
    if (Date.now() > resetChallenge.expiresAt) return showPortalError('code', '验证码已过期，请重新获取');
    const passwordError = registrationPasswordError(reset.password);
    if (passwordError) return showPortalError('password', passwordError);
    if (!reset.confirm) return showPortalError('confirm', '请再次输入密码');
    if (reset.confirm !== reset.password) return showPortalError('confirm', '两次输入的密码不一致');
    const result = portalApi.resetPassword(reset);
    if (result.message) return showPortalError(result.field || 'password', result.message);
    leavePassword();
    setPortal(current => ({ ...current, password: '', code: '' }));
    notify('原型演示：密码修改完成，未更新真实账号');
  }

  function refreshCaptcha() {
    setCaptcha(current => current === 'cbvs' ? '39qq' : 'cbvs');
    changePortal('captcha', '');
  }

  return {
    portalErrors, portalEmail: shot ? historicalEmail : emailExample, setHistoricalEmail, portal, changePortal, countdown, captcha, passwordScreen,
    enterPassword, leavePassword, refreshCaptcha, sendPortalCode, submitPortalLogin,
    reset, changeReset, resetCountdown, sendResetCode, submitPassword,
  };
}
