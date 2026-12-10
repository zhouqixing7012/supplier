import React from 'react';
import { PortalAuthBrand } from '../components/portal-auth-brand.jsx';
import { embeddedPrototype, mobileAsset } from '../runtime/mobile-prototype-runtime.js';
import { Field } from './mobile-ui.jsx';
import { registrationPasswordRequirement } from './mobile-registration-password.js';

export function MobilePortalLogin({ auth, planC, go }) {
  const {
    portalErrors, portalEmail, portal, changePortal, countdown, captcha, passwordScreen, enterPassword, leavePassword,
    refreshCaptcha, sendPortalCode, submitPortalLogin, reset, changeReset, resetCountdown, sendResetCode, submitPassword,
  } = auth;
  const form = passwordScreen ? reset : portal;
  const change = passwordScreen ? changeReset : changePortal;
  const secondsLeft = passwordScreen ? resetCountdown : countdown;
  const historicalEmail = !planC && portalEmail;
  const title = passwordScreen ? '修改密码' : historicalEmail ? '验证注册邮箱' : '用户登录';
  const intro = passwordScreen ? 'Reset your password'
    : historicalEmail ? '请使用注册邮箱完成身份验证'
    : planC ? 'Please login or register' : '使用供应商账号登录协同门户';
  const emailField = <Field label="注册邮箱" required type="email" error={portalErrors.email}
    placeholder={passwordScreen ? '请输入注册时邮箱' : '请输入注册邮箱'} showWhitespaceHelp={!planC || passwordScreen}
    value={form.email} onChange={value => change('email', value)} />;
  const codeField = <Field label={passwordScreen ? '验证码' : '邮箱验证码'} required inputMode="numeric"
    autoComplete="one-time-code" error={portalErrors.code} value={form.code}
    placeholder="请输入邮箱验证码" onChange={value => change('code', value)} />;
  const sendButton = <button type="button" className="m-send-code" disabled={secondsLeft > 0}
    onClick={passwordScreen ? sendResetCode : sendPortalCode}>
    {secondsLeft ? secondsLeft + ' s 后可重发' : '发送验证码'}
  </button>;
  const submitLabel = passwordScreen ? '提交' : !planC && !historicalEmail ? '下一步' : '登录';
  const submitButton = <button type="submit" className="m-login-button">{submitLabel}</button>;
  const onSubmit = event => {
    event.preventDefault();
    if (passwordScreen) submitPassword();
    else submitPortalLogin();
  };

  return <div className={'m-portal-login' + (planC ? ' portal-auth-plan-c' : '')}>
    {planC ? <PortalAuthBrand /> : <div className="m-portal-brand">
      <img className="m-portal-brand-mark" src={mobileAsset('sohu-logo.png')} alt="搜狐" />
      <span>供应商协同门户</span>
    </div>}
    <section className="m-portal-login-card" aria-labelledby="portal-login-heading">
      <h2 id="portal-login-heading">{title}</h2>
      <p className="m-portal-intro">{intro}</p>
      <form className="m-portal-form" onSubmit={onSubmit} noValidate>
        {!historicalEmail && <Field label="账号" required value={form.account} error={portalErrors.account}
          showWhitespaceHelp={!planC || passwordScreen} onChange={value => change('account', value)} placeholder="请输入登录账号" />}
        {!passwordScreen && !historicalEmail && <>
          <Field label="密码" required type="password" value={portal.password} error={portalErrors.password}
            onChange={value => changePortal('password', value)} placeholder="请输入登录密码" />
          <div className="m-captcha-field">
            <Field label="验证码" required value={portal.captcha} error={portalErrors.captcha}
              onChange={value => changePortal('captcha', value)} placeholder="请输入验证码" />
            <span className="m-captcha">{captcha}</span>
            <button type="button" onClick={refreshCaptcha}>换一张</button>
          </div>
          {planC && <div className="auth-email-divider" aria-hidden="true" />}
        </>}
        {planC ? <>
          <div className="m-login-email-code">{emailField}{sendButton}</div>
          {passwordScreen ? <div className="portal-reset-code">
            {codeField}<small className="portal-code-hint">有效期 5 分钟</small>
          </div> : codeField}
        </> : historicalEmail && <>
          {emailField}
          <div className="m-login-email-code">{codeField}{sendButton}</div>
        </>}
        {passwordScreen && <>
          <div>
            <Field label="新密码" required type="password" value={reset.password}
              error={portalErrors.password} onChange={value => changeReset('password', value)} />
            {!portalErrors.password && <p className="portal-reset-password-hint">{registrationPasswordRequirement}</p>}
          </div>
          <Field label="密码确认" required type="password" autoComplete="new-password" value={reset.confirm}
            error={portalErrors.confirm} onChange={value => changeReset('confirm', value)} placeholder="请再次输入密码" />
        </>}
        {planC ? <>
          {!passwordScreen && <div className="portal-login-links">
            {embeddedPrototype
              ? <button type="button" className="portal-register-link" onClick={() => go('register-supplier?map=1&view=mobile')}>受邀注册演示</button>
              : <a className="portal-register-link" href="#/mobile/register-supplier?map=1&view=mobile" target="_blank" rel="noopener">受邀注册演示</a>}
            <button type="button" className="m-forgot-link" onClick={enterPassword}>修改密码</button>
          </div>}
          <div className={'portal-auth-actions' + (passwordScreen ? ' portal-reset-actions' : '')}>
            {passwordScreen && <button type="button" className="portal-reset-back" onClick={leavePassword}>返回</button>}
            {submitButton}
          </div>
        </> : <>
          {!historicalEmail && <button type="button" className="m-forgot-link" onClick={enterPassword}>修改密码</button>}
          {submitButton}
        </>}
      </form>
    </section>
  </div>;
}
