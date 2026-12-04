import { useEffect, useRef, useState } from 'react';
import { focusFormError } from '../components/mobile/validation.js';
import { useDirtyForm } from './mobile-interaction.jsx';
import { registrationPasswordError } from './mobile-registration-password.js';

const validEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value || '');

// 页面层管理账户安全流程；表单 UI 只接收状态和回调。
export function useAccountSecurityController({ kind, email, onCancel, onComplete, onSuccess, initialStep = 0, api }) {
  const changingEmail = kind === 'email';
  const [step, setStep] = useState(initialStep);
  const [data, setData] = useState({ newEmail: '', code: '', password: '', confirmation: '' });
  const [errors, setErrors] = useState({});
  const [countdown, setCountdown] = useState(0);
  const issued = useRef(null);
  const oldVerified = useRef(false);
  const verifiedEmail = useRef((email || '').trim());
  const guard = useDirtyForm(data);
  const target = changingEmail && step === 1 ? data.newEmail.trim() : (email || '').trim();

  useEffect(() => {
    if (!countdown) return;
    const timer = setTimeout(() => setCountdown(value => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const change = (key, value) => {
    setErrors({});
    if (key === 'newEmail') {
      issued.current = null;
      setCountdown(0);
      setData(old => ({ ...old, newEmail: value, code: '' }));
    } else {
      setData(old => ({ ...old, [key]: value }));
    }
  };

  const emailError = () => !validEmail(target)
    ? '请输入正确的新邮箱'
    : changingEmail && step === 1 && target === (email || '').trim()
      ? '新邮箱不能与原邮箱相同'
      : '';

  const sendCode = () => {
    const error = emailError();
    if (error) { setErrors({ newEmail: error }); return focusFormError(); }
    issued.current = api.issueSecurityCode(target);
    setData(old => ({ ...old, code: issued.current.code }));
    setErrors({});
    setCountdown(60);
  };

  const submit = () => {
    const next = {};
    if (changingEmail && step === 1) {
      const error = emailError();
      if (error) next.newEmail = error;
    }
    const codeError = api.verifySecurityCode(issued.current, target, data.code);
    if (codeError) next.code = codeError;
    if (!changingEmail) {
      const passwordError = registrationPasswordError(data.password);
      if (passwordError) next.password = passwordError;
      if (!data.confirmation) next.confirmation = '请再次输入新密码';
      else if (data.confirmation !== data.password) next.confirmation = '两次输入的密码不一致';
    }
    setErrors(next);
    if (Object.keys(next).length) return focusFormError();

    if (changingEmail && step === 0) {
      oldVerified.current = true;
      verifiedEmail.current = target;
      issued.current = null;
      setCountdown(0);
      setData(old => ({ ...old, code: '' }));
      setStep(1);
      return;
    }
    if (changingEmail && !oldVerified.current) {
      setErrors({ code: '请先验证原邮箱' });
      return focusFormError();
    }
    if (onSuccess) {
      const error = onComplete(changingEmail ? target : data.password, verifiedEmail.current);
      if (error) { setErrors({ code: error }); return focusFormError(); }
      guard.accept();
      onSuccess();
    } else {
      guard.accept();
      onComplete(changingEmail ? target : undefined);
    }
  };

  return {
    kind, email, step, data, errors, countdown,
    onChange: change,
    onSendCode: sendCode,
    onSubmit: submit,
    onCancel: onCancel ? () => guard.leave(onCancel) : undefined,
  };
}
