import { useEffect, useState } from 'react';
import { focusFormError } from '../components/mobile/validation.js';
import { useDirtyForm } from './mobile-interaction.jsx';
import { procurementNoticeRoute } from './mobile-portal-procurement.js';
import { readMobileSearch } from './mobile-prototype-runtime.js';

export function usePortalAuthController({ scene, mapParams, portalApi, notify, go }) {
  const [portalErrors, setPortalErrors] = useState({});
  const [portalEmail, setPortalEmail] = useState(scene === 'portal-email');
  const [portal, setPortal] = useState(() => ({
    account: '',
    password: scene === 'portal-email' ? 'prototype123' : '',
    captcha: scene === 'portal-email' ? '39qq' : '',
    email: scene === 'portal-email' ? '675756300@qq.com' : '',
    code: '',
  }));
  const [countdown, setCountdown] = useState(scene === 'portal-email' ? 55 : 0);
  const [captcha, setCaptcha] = useState(scene === 'portal-email' ? '39qq' : 'cbvs');
  const [passwordScreen, setPasswordScreen] = useState(mapParams.panel === 'password');
  const [newPassword, setNewPassword] = useState('');
  const portalGuard = useDirtyForm(
    { portal, newPassword, passwordScreen },
    scene.startsWith('portal'),
  );

  useEffect(() => {
    if (!countdown) return;
    const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  function changePortal(key, value) {
    setPortal(current => ({ ...current, [key]: value }));
    setPortalErrors(current => ({ ...current, [key]: undefined }));
  }

  function showPortalError(key, message) {
    setPortalErrors({ [key]: message });
    notify('');
    focusFormError();
  }

  function sendPortalCode() {
    const result = portalApi.sendAuthCode(
      portal.email,
      passwordScreen ? undefined : portal.account,
    );
    if (result.message) return showPortalError(result.field, result.message);
    setPortalErrors({});
    setCountdown(60);
    notify('演示验证码：' + result.code + '；未发送真实邮件');
  }

  function submitPortalLogin() {
    if (passwordScreen) {
      const result = portalApi.resetPassword({
        email: portal.email,
        code: portal.code,
        password: newPassword,
      });
      if (result.message) {
        return result.field
          ? showPortalError(result.field, result.message)
          : notify(result.message);
      }
      notify('原型演示：密码修改完成，未更新真实账号');
      setPasswordScreen(false);
    } else if (!portalEmail) {
      const result = portalApi.validateLogin(portal, captcha);
      if (result.message) return showPortalError(result.field, result.message);
      setPortal(current => ({
        ...current,
        account: result.account,
        email: result.email,
      }));
      setPortalErrors({});
      setPortalEmail(true);
    } else {
      const result = portalApi.verifyLogin(portal);
      if (result.message) return showPortalError(result.field, result.message);
      portalGuard.accept();
      notify('');
      go(procurementNoticeRoute(readMobileSearch()) || 'workspace-home');
    }
  }

  function leavePassword() {
    setPasswordScreen(false);
    setNewPassword('');
  }

  function refreshCaptcha() {
    setCaptcha(current => current === 'cbvs' ? '39qq' : 'cbvs');
    setPortal(current => ({ ...current, captcha: '' }));
  }

  return {
    portalErrors,
    portalEmail,
    setPortalEmail,
    portal,
    changePortal,
    countdown,
    captcha,
    passwordScreen,
    setPasswordScreen,
    newPassword,
    setNewPassword,
    leavePassword,
    refreshCaptcha,
    sendPortalCode,
    submitPortalLogin,
  };
}
