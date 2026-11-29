import { useState } from 'react';
import { useDirtyForm } from './mobile-interaction.jsx';
import { usePanelState } from './mobile-motion.jsx';
import { readMobileSearch } from './mobile-prototype-runtime.js';
import { supplierTypes } from './mobile-data.js';

const clone = value => structuredClone(value);

export function useSupplierInvitationController({
  scene, initialPeoplePicker, historicalDemo, supplier, selectedId, management,
  notify, go, select, listReturn, returnToList, views, setBatchError,
}) {
  const [newInviter, setNewInviter] = useState(scene === 'inviter-selected' ? '周辉' : '');
  const [peoplePicker, setPeoplePicker] = usePanelState(initialPeoplePicker);
  const [reinvitePrompt, setReinvitePrompt] = useState(null);
  const inviterGuard = useDirtyForm(newInviter, scene.startsWith('inviter'));

  const historicalToken = scene === 'historical-account'
    ? new URLSearchParams(readMobileSearch()).get('invitation')
    : null;
  const historicalTarget = historicalDemo && scene === 'historical-account'
    ? management.historicalInviteTarget(historicalToken)
    : null;

  function sendHistoricalInvite(data, accept) {
    if (!historicalDemo) return notify('当前记录不能重新邀请注册账号');
    const result = management.sendHistoricalInvite(selectedId, data);
    if (result.error) return notify(result.error);
    accept();
    notify('演示链接已生成，未发送邮件');
    go('detail');
  }

  function registerHistoricalAccount({ account }) {
    const result = management.registerHistoricalAccount(historicalToken, account);
    if (result.error) return notify(result.error);
    notify('演示账号已注册');
    go('portal');
  }

  function submitInvitation(data, target) {
    const result = management.invite(data, target?.id);
    if (result.error) return notify(result.error);
    select(result.id);
    setReinvitePrompt(null);
    notify(target ? '已重新邀请' : '邀请已提交');
    go(scene === 'invite-again' ? listReturn.current : 'mine');
  }

  function submitNewInvitation(data) {
    if (scene === 'invite-again') return submitInvitation(data, supplier);
    const candidate = data.type === supplierTypes[1] ? undefined : management.findReinvite(data.name);
    if (candidate) {
      setReinvitePrompt({ data: clone(data), recordId: candidate.id });
      return;
    }
    submitInvitation(data);
  }

  function confirmReinvite() {
    if (!reinvitePrompt) return;
    const candidate = management.findReinvite(reinvitePrompt.data.name);
    if (!candidate || candidate.id !== reinvitePrompt.recordId) {
      setReinvitePrompt(null);
      return notify('该供应商状态或归属已变化，请重新提交邀请信息');
    }
    submitInvitation(reinvitePrompt.data, candidate);
  }

  function selectInviter(value) {
    setNewInviter(value);
    setPeoplePicker(false);
  }

  function submitSingleInviter() {
    const result = management.changeInviters([supplier.id], newInviter);
    if (result.error) return notify(result.error);
    notify('原型演示：邀请人变更已提交');
    go(returnToList());
  }

  function confirmBatchInviter(action) {
    const result = management.changeInviters(action.ids, action.inviter, { batch: true });
    if (result.error) {
      return result.title
        ? setBatchError({ title: result.title, text: result.error })
        : notify(result.error);
    }
    inviterGuard.accept();
    views.mine = { ...views.mine, batch: false, checked: [] };
    views.batchInviterIds = [];
    notify('已更新' + result.count + '家供应商的邀请人');
    go('mine');
  }

  return {
    newInviter, peoplePicker, setPeoplePicker, reinvitePrompt, setReinvitePrompt,
    historicalTarget, sendHistoricalInvite, registerHistoricalAccount,
    submitNewInvitation, confirmReinvite,
    selectInviter, submitSingleInviter, confirmBatchInviter,
  };
}
