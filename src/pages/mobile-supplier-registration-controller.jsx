import { useLayoutEffect, useRef, useState } from 'react';
import { focusFormError } from '../components/mobile/validation.js';
import { createSessionId, useDirtyForm } from './mobile-interaction.jsx';
import { runMotion } from './mobile-motion.jsx';
import {
  blankBank, bankFieldError, registrationBasicError, registrationBankError, registrationContactError,
} from './mobile-form-rules.js';
import { filledBasic } from '../api/mobile/mock-registration-fixture.js';
import { exampleBank, supplierTypes } from './mobile-data.js';
import { canChangeSupplier } from './mobile-rules.js';
import {
  defaultSupplierCountry, effectiveBasicBankDeleteError, informationSteps,
  isEffectiveBasicBankAccount,
} from './mobile-edit-rules.js';

const clone = value => structuredClone(value);

export function useSupplierRegistrationController({
  scene, shot, mapParams, snapshot, supplier, selectedId, management, notify, go, select, ownSupplier,
  editingBank, setRegisterBankPicker, setEditingBank,
}) {
  const mappedStep = /^[0-3]$/.test(mapParams.step) ? Number(mapParams.step) : undefined;
  const editingRegistration = ['register-edit', 'register-edit-all'].includes(scene);
  const editingAll = scene === 'register-edit-all';
  const [editBaseline, setEditBaseline] = useState(() => (editingAll ? clone(supplier) : null));
  const [emailChangedNotice, setEmailChangedNotice] = useState(null);
  const registrationDraftId = useRef(editingRegistration && !editingAll ? selectedId : null);
  const portalRegistration = scene === 'register-supplier';
  const registrationDraft = portalRegistration ? snapshot.registrationDraft : null;
  const [accountRegistered, setAccountRegistered] = useState(mapParams.map ? mappedStep !== undefined : Boolean(snapshot.registrationAccount));
  const registrationInvitation = useRef(portalRegistration ? management.getRegistrationInvitation() : null).current;
  const isRegistration = scene.startsWith('register') || ['expiry', 'address', 'region'].includes(scene);

  const [returnPreview, setReturnPreview] = useState(false);
  const [previewTab, setPreviewTab] = useState(0);
  const [step, setStep] = useState(mappedStep ?? registrationDraft?.step ?? (scene.includes('contacts') ? 1 : scene.includes('banks') ? 2 : 0));
  const [stepsExpanded, setStepsExpanded] = useState(step === 0);
  const stepScroll = useRef({});
  const changeStep = next => {
    stepScroll.current[step] = window.scrollY;
    runMotion(() => {
      if (next === 3) setPreviewTab(0);
      setStep(next);
    }, next < step ? 'back' : 'forward', () => setStepsExpanded(next === 0));
  };
  useLayoutEffect(() => {
    if (isRegistration) window.scrollTo(0, stepScroll.current[step] || 0);
  }, [step, isRegistration]);

  const [basic, setBasic] = useState(() => registrationDraft ? clone(registrationDraft.basic)
    : portalRegistration && registrationInvitation ? {
      type: registrationInvitation.type,
      supplierName: registrationInvitation.name,
      registerEmail: registrationInvitation.email || '',
      country: defaultSupplierCountry(registrationInvitation.type),
    }
    : scene === 'expiry' ? {
      ...clone(filledBasic), supplierName: 'Gys', creditCode: 'qqq',
      establishedAt: '2026-10-14', licenseUntil: '2036-12-31',
      legalRepresentative: '', companyPhone: '', proof: '',
    }
    : shot || (mapParams.map && !editingRegistration && mappedStep === 3) ? clone(filledBasic)
    : editingRegistration ? {
      ...(supplier.basic || {}), type: supplier.type, supplierName: supplier.name,
      registerEmail: supplier.email || supplier.basic?.registerEmail || '', creditCode: supplier.code,
    }
    : { type: supplierTypes[0], supplierName: '', registerEmail: '', country: defaultSupplierCountry(supplierTypes[0]) });

  const [registerBankForm, setRegisterBankForm] = useState(() => blankBank(basic.supplierName));
  const editSteps = informationSteps(basic.type === supplierTypes[1]);
  const stepIndex = editSteps.indexOf(step);
  const previousStepActions = stepIndex > 0 ? [
    { label: '上一步', secondary: true, onClick: () => changeStep(editSteps[stepIndex - 1]) },
  ] : [];

  const legacyContacts = [supplier.contact, supplier.phone, supplier.email]
    .some(value => String(value || '').trim())
    ? [{ id: 'legacy-contact', name: supplier.contact || '', phone: supplier.phone || '', email: supplier.email || '' }]
    : [];
  const existingContacts = supplier.contacts?.length ? supplier.contacts : legacyContacts;
  const [contacts, setContacts] = useState(() => registrationDraft ? clone(registrationDraft.contacts) : editingRegistration ? clone(existingContacts) : []);
  const [invalidContact, setInvalidContact] = useState(null);
  const [registerBanks, setRegisterBanks] = useState(() => registrationDraft ? clone(registrationDraft.banks)
    : scene === 'register-banks' ? [{
      ...clone(exampleBank), accountType: '一般账户', name: '1', number: '1',
      country: '', province: '', city: '', proof: '开户证明.png',
    }]
    : editingRegistration ? clone(supplier.banks) : []);

  const [saving, setSaving] = useState(false);
  const registrationGuard = useDirtyForm(
    { basic, contacts, registerBanks },
    isRegistration && (!portalRegistration || accountRegistered),
  );

  function registrationStepError(target) {
    if (editingRegistration && (!ownSupplier || (editingAll ? !canChangeSupplier(supplier) : supplier.status !== '草稿'))) {
      return { message: '当前记录不支持修改，请返回我的邀请核对' };
    }
    if (target === 0) {
      return registrationBasicError(basic, {
        shot, identityReadOnly: portalRegistration, checkPersonalEmail: true,
        duplicates: management.registrationDuplicates(basic, registrationDraftId.current || selectedId),
      });
    }
    if (target === 1) return registrationContactError(contacts);
    if (target === 2) return registrationBankError(registerBanks, basic.type === supplierTypes[0], editingAll ? supplier.banks : []);
  }

  function showRegistrationError(target, error) {
    notify(error.message, false);
    if (!error.field) return;
    if (step !== target) changeStep(target);
    if (target === 1 && error.index !== undefined) {
      setInvalidContact(error);
      return;
    }
    if (target === 2 && error.index !== undefined) {
      setEditingBank(error.index);
      setRegisterBankForm(clone(registerBanks[error.index]));
      setRegisterBankPicker(true);
    }
    focusFormError(error);
  }

  function openInformationPreview() {
    for (const index of editSteps.slice(0, -1)) {
      const error = registrationStepError(index);
      if (error) return showRegistrationError(index, error);
    }
    changeStep(3);
  }

  function saveDraft() {
    if (editingRegistration && (!ownSupplier || supplier.status !== '草稿')) {
      notify('当前记录不支持修改草稿');
      return false;
    }
    const result = management.saveRegistrationDraft({ basic, contacts, banks: registerBanks, step }, {
      id: registrationDraftId.current, invited: portalRegistration, invitation: registrationInvitation,
    });
    if (result.error) {
      notify(result.error);
      return false;
    }
    if (!portalRegistration && !registrationDraftId.current) {
      registrationDraftId.current = result.id;
      select(result.id);
    }
    registrationGuard.accept();
    notify(portalRegistration ? '注册草稿保存成功' : '草稿已保存');
    return true;
  }

  function nextStep() {
    const error = registrationStepError(step);
    if (error) return showRegistrationError(step, error);
    if (!editingAll && !saveDraft()) return;
    const next = step === 0 && basic.type === supplierTypes[1] ? 2 : step + 1;
    if (editingAll && next === 3) {
      openInformationPreview();
      return;
    }
    if (returnPreview) {
      setReturnPreview(false);
      changeStep(3);
    } else changeStep(next);
  }

  function submitRegister() {
    if (editingAll && (!ownSupplier || !canChangeSupplier(supplier))) {
      return notify('当前状态不能修改全部信息，请返回列表核对');
    }
    for (const index of editSteps.slice(0, -1)) {
      const error = registrationStepError(index);
      if (error) return showRegistrationError(index, error);
    }
    if (saving) return;
    setSaving(true);
    const hadDraft = !!registrationDraftId.current;
    const result = management.submitRegistration({ basic, contacts, banks: registerBanks }, {
      id: portalRegistration ? registrationInvitation?.id : editingAll ? supplier.id : registrationDraftId.current,
      editingAll, invited: portalRegistration, before: editBaseline,
    });
    if (result.error) {
      setSaving(false);
      if (result.latestEmail !== undefined) {
        const latestEmail = result.latestEmail;
        setEditBaseline(previous => (previous
          ? { ...previous, email: latestEmail, basic: { ...(previous.basic || {}), registerEmail: latestEmail } }
          : previous));
        setBasic(previous => ({ ...previous, registerEmail: latestEmail }));
        setEmailChangedNotice({ title: result.title || '注册邮箱已更新', text: result.error });
        return;
      }
      return notify(result.error);
    }
    if (portalRegistration) {
      registrationGuard.accept();
      notify('');
      go('supplier-registration-result');
      return;
    }
    if (editingAll) notify('信息变更已提交，等待审批');
    else if (hadDraft) notify('草稿已提交，等待审批');
    else {
      select(result.id);
      notify('注册已提交，等待审批');
    }
    go(editingAll ? 'information-change' : 'mine');
  }

  function saveRegisterBank() {
    const hasOtherBasicAccount = registerBanks.some((bank, index) => index !== editingBank && bank.accountType === '基本账户');
    const error = bankFieldError(registerBankForm, basic.type === supplierTypes[0], hasOtherBasicAccount);
    if (error) {
      notify(error.message, false);
      focusFormError(error);
      return;
    }
    setRegisterBanks(editingBank < 0
      ? [...registerBanks, { ...registerBankForm, id: createSessionId() }]
      : registerBanks.map((bank, index) => index === editingBank ? { ...registerBankForm, id: bank.id } : bank));
    setRegisterBankPicker(false);
  }

  function removeRegisterBank(index) {
    const bank = registerBanks[index];
    if (editingAll && isEffectiveBasicBankAccount(bank, supplier.banks, supplier.type === supplierTypes[0])) {
      notify(effectiveBasicBankDeleteError);
      return;
    }
    setRegisterBanks(registerBanks.filter((_, current) => current !== index));
  }

  return {
    editingRegistration, editingAll, editBaseline, emailChangedNotice,
    dismissEmailChangedNotice: () => setEmailChangedNotice(null),
    portalRegistration, registrationInvitation,
    registerBankForm, setRegisterBankForm, editSteps,
    accountRegistered, setAccountRegistered, isRegistration,
    returnPreview, previewTab, setPreviewTab, step, stepsExpanded, setStepsExpanded, changeStep,
    basic, setBasic, stepIndex, previousStepActions,
    contacts, setContacts, invalidContact, setInvalidContact, registerBanks,
    saving, saveDraft, nextStep, submitRegister, saveRegisterBank, removeRegisterBank,
  };
}
