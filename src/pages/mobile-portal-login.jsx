import React from 'react';
import { PortalAuthBrand } from '../components/portal-auth-brand.jsx';
import { mobileAsset } from '../runtime/mobile-prototype-runtime.js';
import { Field } from './mobile-ui.jsx';

export function MobilePortalLogin({ auth, planC }) {
  const {
    portalErrors, portalEmail, portal, changePortal, countdown,
    captcha, passwordScreen, setPasswordScreen, newPassword, setNewPassword,
    refreshCaptcha, sendPortalCode, submitPortalLogin,
  } = auth;
  const firstStep = !portalEmail && !passwordScreen;
  const title = passwordScreen ? '修改密码' : portalEmail ? '验证注册邮箱' : '用户登录';
  const intro = passwordScreen ? '验证注册邮箱后，设置新的登录密码'
    : portalEmail ? '请使用注册邮箱完成身份验证'
    : planC ? 'Please login or register' : '使用供应商账号登录协同门户';
  const emailField = <Field label="注册邮箱" required type="email" error={portalErrors.email}
    value={portal.email} onChange={email => changePortal('email', email)} />;
  const codeField = <Field label="邮箱验证码" required error={portalErrors.code}
    value={portal.code} onChange={code => changePortal('code', code)} />;
  const sendButton = <button className="m-send-code" disabled={countdown > 0} onClick={sendPortalCode}>
    {countdown ? countdown + ' s 后可重发' : '发送验证码'}
  </button>;
  const submitButton = <button className="m-login-button" onClick={submitPortalLogin}>
    {passwordScreen ? '提交' : portalEmail ? '登录' : '下一步'}
  </button>;

  return <div className={'m-portal-login' + (planC ? ' portal-auth-plan-c' : '')}>
    {planC ? <PortalAuthBrand /> : <div className="m-portal-brand">
      <img className="m-portal-brand-mark" src={mobileAsset('sohu-logo.png')} alt="搜狐" />
      <span>供应商协同门户</span>
    </div>}
    <section className="m-portal-login-card" aria-labelledby="portal-login-heading">
      <h2 id="portal-login-heading">{title}</h2>
      <p className="m-portal-intro">{intro}</p>
      <div className="m-portal-form">
        {firstStep && <>
          <Field label="账号" required value={portal.account} error={portalErrors.account}
            onChange={account => changePortal('account', account)} placeholder="请输入登录账号" />
          <Field label="密码" required type="password" value={portal.password} error={portalErrors.password}
            onChange={password => changePortal('password', password)} placeholder="请输入登录密码" />
          <div className="m-captcha-field">
            <Field label="验证码" required value={portal.captcha} error={portalErrors.captcha}
              onChange={value => changePortal('captcha', value)} placeholder="请输入验证码" />
            <span className="m-captcha">{captcha}</span>
            <button onClick={refreshCaptcha}>换一张</button>
          </div>
        </>}
        {!firstStep && (planC ? <>
          <div className="m-login-email-code">{emailField}{sendButton}</div>
          {codeField}
        </> : <>
          {emailField}
          <div className="m-login-email-code">{codeField}{sendButton}</div>
        </>)}
        {passwordScreen && <Field label="新密码" required type="password" value={newPassword} onChange={setNewPassword} />}
        {firstStep && <button className="m-forgot-link" onClick={() => setPasswordScreen(true)}>修改密码</button>}
        {planC ? <div className="portal-auth-actions">{submitButton}</div> : submitButton}
      </div>
    </section>
  </div>;
}
