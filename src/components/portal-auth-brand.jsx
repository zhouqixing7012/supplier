import React from 'react';
import sohuMark from '../assets/portal/sohu-mark.png';

export function PortalAuthBrand() {
  return (
    <div className="portal-auth-brand">
      <img src={sohuMark} alt="搜狐" />
      <p className="portal-auth-brand-title">搜狐供应商<span>协同门户</span></p>
      <p className="portal-auth-brand-copy">欢迎登录供应商协同门户<br />请您注册账号，并妥善保管账号和密码。</p>
    </div>
  );
}
