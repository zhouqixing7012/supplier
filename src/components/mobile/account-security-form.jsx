import React from 'react';
import { Actions, Field, Row, Section } from './index.js';

// 账户安全表单只负责展示；验证码、校验、API 和离开保护由页面 Controller 管理。
export function AccountSecurityForm({
  kind, email, step, data, errors, countdown,
  onChange, onSendCode, onSubmit, onCancel,
}) {
  const changingEmail = kind === 'email';
  const trimNewEmail = () => {
    const value = (data.newEmail || '').trim();
    if (value !== data.newEmail) onChange('newEmail', value);
  };

  return <>
    <Section title={changingEmail ? (step === 0 ? '验证原邮箱' : '设置新邮箱') : undefined} collapsible={false} className="m-supplier-form-fields">
      <div className="m-form-summary"><Row label="当前注册邮箱">{email}</Row></div>
      {changingEmail && step === 1 && <Field label="新邮箱" required type="email" inputMode="email" autoComplete="email"
        help="填完后自动去除首尾空格。" value={data.newEmail} error={errors.newEmail}
        onChange={value => onChange('newEmail', value)} onBlur={trimNewEmail} />}
      <Field label="邮箱验证码" required inputMode="text" placeholder="输入验证码" autoComplete="one-time-code"
        value={data.code} error={errors.code} onChange={value => onChange('code', value)}
        trailing={<button className="m-account-code-button" type="button" disabled={countdown > 0} onClick={onSendCode}>
          {countdown ? countdown + '秒后重发' : '获取验证码'}
        </button>} />
      {!changingEmail && <>
        <Field label="新密码" required type="password" autoComplete="new-password" value={data.password}
          error={errors.password} onChange={value => onChange('password', value)} />
        <Field label="确认新密码" required type="password" autoComplete="new-password" value={data.confirmation}
          error={errors.confirmation} onChange={value => onChange('confirmation', value)} />
      </>}
    </Section>
    <Actions items={[
      ...(onCancel ? [{ label: '取消', secondary: true, onClick: onCancel }] : []),
      { label: changingEmail && step === 0 ? '下一步' : '保存', onClick: onSubmit },
    ]} />
  </>;
}
