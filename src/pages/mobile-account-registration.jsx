import React, { useState } from 'react';
import { Row } from '../components/mobile/index.js';
import { PortalAuthBrand } from '../components/portal-auth-brand.jsx';
import { embeddedPrototype } from '../runtime/mobile-prototype-runtime.js';
import { focusFormError } from '../components/mobile/validation.js';
import { Field } from './mobile-ui.jsx';
import { useDirtyForm } from './mobile-interaction.jsx';
import { registrationPasswordError, registrationPasswordRequirement } from './mobile-registration-password.js';

const demoPassword = '123456';

// 账号注册只演示前端校验，不保存密码或创建真实账号。
export function SupplierAccountRegistration({ invitation, accounts, onComplete, planC = false, desktop = true, allowDemoPassword = false }) {
  const [form, setForm] = useState({ account: '', password: '', confirmPassword: '', verification: '' });
  const [captcha, setCaptcha] = useState('cbvs');
  const [errors, setErrors] = useState({});
  const guard = useDirtyForm(form);
  const change = (key, value) => {
    setForm(current => ({ ...current, [key]: value }));
    setErrors(current => ({ ...current, [key]: '', ...(key === 'password' ? { confirmPassword: '' } : {}) }));
  };
  const submit = event => {
    event.preventDefault();
    const next = {};
    const account = form.account.trim();
    if (!account.trim()) next.account = '请输入账号';
    else if (accounts.some(value => value.trim() === account)) next.account = '该账号已存在，请更换账号';
    const passwordError = allowDemoPassword && form.password === demoPassword
      ? '' : registrationPasswordError(form.password);
    if (passwordError) next.password = passwordError;
    if (!form.confirmPassword) next.confirmPassword = '请再次输入密码';
    else if (form.password !== form.confirmPassword) next.confirmPassword = '两次输入的密码不一致';
    if (!form.verification.trim()) next.verification = '请输入验证码';
    else if (form.verification.toLowerCase() !== captcha) next.verification = '验证码错误，请重新输入';
    setErrors(next);
    if (Object.keys(next).length) return focusFormError();
    guard.accept();
    onComplete({ account });
  };
  const presentation = planC ? ' portal-auth-plan-c' + (desktop && !embeddedPrototype ? ' portal-auth-desktop' : '') : '';

  const submitButton = <button type="submit" className="m-login-button">提交</button>;

  return <div className={'m-portal-login m-supplier-account-registration' + presentation}>
    {planC ? <PortalAuthBrand /> : <div className="m-portal-brand"><img className="m-portal-brand-mark" src={import.meta.env.BASE_URL + 'sohu-logo.png'} alt="搜狐" /><span>供应商协同门户</span></div>}
    <section className={'m-portal-login-card' + (planC ? ' portal-auth-glass' : '')} aria-labelledby="supplier-account-heading">
      <h2 id="supplier-account-heading">账号注册</h2>
      {planC ? <>
        <p className="m-portal-intro">Register a supplier account</p>
        <h3 className="portal-auth-section-title">基本信息</h3>
        <dl className="portal-registration-identity">
          <div><dt>供应商类型</dt><dd>{invitation.type || '—'}</dd></div>
          <div><dt>供应商名称</dt><dd>{invitation.name}</dd></div>
        </dl>
      </> : <div className="m-form-summary"><Row label="供应商名称">{invitation.name}</Row></div>}
      <form className="m-portal-form" onSubmit={submit} noValidate>
        {planC && <h3 className="portal-auth-section-title portal-registration-account-title">账号信息</h3>}
        <Field label="账号" required value={form.account} onChange={v => change('account', v)} error={errors.account} autoComplete="username" showWhitespaceHelp={false} />
        <Field label="密码" required type="password" value={form.password} onChange={v => change('password', v)} error={errors.password} autoComplete="new-password" />
        {!errors.password && <p className="m-password-requirement">{allowDemoPassword ? `演示密码可填写 ${demoPassword}` : registrationPasswordRequirement}</p>}
        <Field label="确认密码" required type="password" value={form.confirmPassword} onChange={v => change('confirmPassword', v)} error={errors.confirmPassword} autoComplete="new-password" placeholder="请再次输入密码" />
        <div className="m-captcha-field"><Field label="验证码" required value={form.verification} onChange={v => change('verification', v)} error={errors.verification} autoComplete="off" /><span className="m-captcha" aria-label="图形验证码">{captcha}</span><button type="button" onClick={() => { setCaptcha(captcha === 'cbvs' ? '39qq' : 'cbvs'); change('verification', ''); }}>换一张</button></div>
        {planC ? <div className="portal-auth-actions">{submitButton}</div> : submitButton}
      </form>
    </section>
  </div>;
}

