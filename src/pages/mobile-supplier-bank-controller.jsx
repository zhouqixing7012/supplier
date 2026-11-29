import { useLayoutEffect, useRef, useState } from 'react';
import { bankChangeCounts } from './mobile-bank-changes.js';
import { exampleBank, supplierTypes } from './mobile-data.js';
import { useBackLayer, useDirtyForm } from './mobile-interaction.jsx';
import { effectiveBasicBankDeleteError, isEffectiveBasicBankAccount } from './mobile-edit-rules.js';
import { usePanelState } from './mobile-motion.jsx';
import { bankFieldError, blankBank } from './mobile-form-rules.js';
import { focusFormError } from '../components/mobile/validation.js';
import { canChangeSupplier } from './mobile-rules.js';

export function useSupplierBankController({
  scene, mapParams, supplier, management, notify, go, returnToList,
  setConfirm, createId, clone,
}) {
  const [banks, setBanks] = useState(() => management.getBankDraft(supplier.id));
  const bankCounts = bankChangeCounts(supplier.banks, banks);
  const isOriginalBasicBank = bank => isEffectiveBasicBankAccount(
    bank, supplier.banks, supplier.type === supplierTypes[0],
  );
  const savedBankCard = useRef(null);
  const [bankLeaving, setBankLeaving] = useState(false);
  const [editingBank, setEditingBank] = useState(-1);
  const [bankForm, setBankForm] = useState(() => scene === 'bank-form-selected'
    ? { ...clone(exampleBank), name: '', number: '', currency: '', proof: '' }
    : { ...blankBank(''), accountType: '基本账户' });
  const [showBankForm, setShowBankForm] = usePanelState(scene === 'bank' && mapParams.panel === 'bank');

  useLayoutEffect(() => {
    if (!showBankForm && savedBankCard.current) {
      const card = document.getElementById(savedBankCard.current);
      const change = card?.querySelector('[data-changed=true]') || card;
      change?.scrollIntoView({ block: 'nearest' });
      savedBankCard.current = null;
    }
  }, [showBankForm, banks]);

  const bankGuard = useDirtyForm(banks, false);
  const bankFormGuard = useDirtyForm(bankForm, showBankForm || scene.startsWith('bank-form'));
  useBackLayer(['bank', 'bank-tip'].includes(scene), leaveBank);
  useBackLayer(showBankForm, () => bankFormGuard.leave(() => setShowBankForm(false)));

  function notifyField(error) {
    notify(error.message, false);
    focusFormError(error);
  }

  function persistBanks(entries, message = '账户已保存，待提交审批') {
    const result = management.saveBankDraft(supplier.id, entries);
    if (result.error) {
      notify(result.error);
      return false;
    }
    const next = result.records;
    setBanks(next);
    bankGuard.accept();
    notify(next.some(bank => bank.change) ? message : '账户已保存，本次资料与原值一致');
    return true;
  }

  function openAddBank() {
    setEditingBank(-1);
    setBankForm(blankBank(supplier.name));
    setShowBankForm(true);
  }

  function openEditBank(bank, index) {
    setEditingBank(index);
    setBankForm(clone(bank));
    setShowBankForm(true);
  }

  function requestDeleteBank(index) {
    setConfirm({ type: 'delete-bank', index, text: '是否将该银行账户标记为待提交删除？' });
  }

  function deleteBank(index) {
    if (isOriginalBasicBank(banks[index])) return notify(effectiveBasicBankDeleteError);
    persistBanks(
      banks.flatMap((bank, current) => current !== index
        ? [bank]
        : bank.change === '新增' ? [] : [{ ...bank, change: '删除' }]),
      '账户删除已保存，待提交审批',
    );
  }

  function leaveBank() {
    if (bankCounts.total) setBankLeaving(true);
    else go(returnToList());
  }

  function cancelBankLeave() {
    setBankLeaving(false);
  }

  function confirmBankLeave() {
    setBankLeaving(false);
    bankGuard.accept();
    go(returnToList());
  }

  function submitBankChanges() {
    if (!bankCounts.total) return notify('请先修改银行信息');
    if (!canChangeSupplier(supplier)) return notify('当前供应商状态不能发起银行变更');
    for (const [index, bank] of banks.entries()) {
      if (bank.change === '删除') continue;
      const error = bankFieldError(bank, supplier.type === supplierTypes[0]);
      if (!error) continue;
      setEditingBank(index);
      setBankForm(clone(bank));
      setShowBankForm(true);
      return notifyField(error);
    }
    const result = management.submitBankChanges(supplier.id, banks);
    if (result.error) return notify(result.error);
    bankGuard.accept();
    notify('原型演示：银行变更已提交，等待审批');
    go(returnToList());
  }

  function saveBank() {
    const hasOtherBasicAccount = banks.some((bank, index) => index !== editingBank
      && bank.change !== '删除' && bank.accountType === '基本账户');
    const error = bankFieldError(bankForm, supplier.type === supplierTypes[0], hasOtherBasicAccount);
    if (error) return notifyField(error);
    const entry = {
      ...bankForm,
      id: editingBank < 0 ? createId() : banks[editingBank].id,
      change: editingBank < 0 || banks[editingBank].change === '新增' ? '新增' : '修改',
    };
    if (!persistBanks(editingBank < 0
      ? [entry, ...banks]
      : banks.map((bank, index) => index === editingBank ? entry : bank))) return;
    savedBankCard.current = 'mobile-bank-' + entry.id;
    bankFormGuard.accept();
    setShowBankForm(false);
    setEditingBank(-1);
  }

  function saveStandaloneBank() {
    const error = bankFieldError(bankForm, supplier.type === supplierTypes[0]);
    if (error) return notifyField(error);
    if (!persistBanks([{ ...bankForm, id: createId(), change: '新增' }, ...banks])) return;
    bankFormGuard.accept();
    go('bank');
  }

  function leaveBankForm() {
    bankFormGuard.leave(() => setShowBankForm(false));
  }

  return {
    banks, bankCounts, isOriginalBasicBank, effectiveBasicBankDeleteError, bankLeaving, editingBank, setEditingBank,
    bankForm, setBankForm, showBankForm, openAddBank, openEditBank,
    requestDeleteBank, deleteBank, leaveBank, cancelBankLeave, confirmBankLeave,
    submitBankChanges, saveBank, saveStandaloneBank, leaveBankForm,
  };
}
