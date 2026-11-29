import { fieldIssue } from '../components/mobile/validation.js';
import { supplierTypes } from './mobile-data.js';
import { fieldsFor } from './mobile-form-schema.js';
import {
  bankAccountsError, personalCertificatePhotoFields, registrationEmailError,
  showRegistrationEmail, validEmail,
} from './mobile-edit-rules.js';

export const blankBank = name => ({
  accountType: '', bank: '', branch: '', country: '', province: '', city: '',
  name: name || '', number: '', currency: '', proof: '', note: '',
});

export function bankFieldError(bank, company = true, hasOtherBasicAccount = false) {
  if (company && !bank.accountType) return fieldIssue('账户类型', '请选择账户类型');
  if (bank.accountType === '基本账户' && hasOtherBasicAccount) return fieldIssue('账户类型', '基本账户只能有一个');
  if (!bank.bank?.trim()) return fieldIssue('开户银行', '请填写开户银行');
  if (!bank.branch?.trim()) return fieldIssue('银行分行', '请填写银行分行');
  if (!bank.country?.trim()) return fieldIssue('开户银行', '请选择开户银行以带出开户行所在国家/地区');
  if (!bank.province?.trim() || !bank.city?.trim()) return fieldIssue('银行分行', '请选择银行分行以带出开户所在省和市，缺少目录资料时请联系业务对接人');
  for (const [key, label] of [['name', '账户名称'], ['number', '银行账号'], ['currency', '币种']]) {
    if (!bank[key]?.trim()) return fieldIssue(label, '请填写' + label);
  }
  if (company && !bank.proof) return fieldIssue('开户证明', '请上传开户证明');
}

export const bankError = (bank, company) => bankFieldError(bank, company)?.message || '';

export function registrationBankError(banks, company, baseline) {
  if (!banks.length) return fieldIssue('添加银行账户', '请添加银行信息');
  const message = bankAccountsError(banks, company, baseline);
  const basic = banks.map((bank, index) => bank.accountType === '基本账户' ? index : -1).filter(index => index >= 0);
  const invalidType = message === '企业供应商必须有且只有一个基本账户' ? basic[1] ?? 0 : -1;
  for (const [index, bank] of banks.entries()) {
    const error = bankFieldError(bank, company);
    if (index === invalidType && error?.field !== '账户类型') return { ...fieldIssue('账户类型', message), index };
    if (error) return { ...error, index };
  }
  if (message) return fieldIssue('添加银行账户', message);
}

const registrationEmailField = ['registerEmail', '注册邮箱', true, 'email'];

// 渲染和校验共用基本信息字段顺序。
function registrationBasicFields(type, { shot, identityReadOnly }) {
  const fields = fieldsFor(type);
  return shot || !showRegistrationEmail(type, identityReadOnly) ? fields
    : fields.flatMap(field => field[0] === 'supplierName' ? [field, registrationEmailField] : [field]);
}

export function registrationBasicError(basic, { shot, identityReadOnly, duplicates, checkPersonalEmail = false } = {}) {
  const proofLabel = { [supplierTypes[0]]: '营业执照', [supplierTypes[3]]: '证书' }[basic.type];
  if (proofLabel && !basic.proof) return fieldIssue(proofLabel, '请上传' + proofLabel);

  for (const [key, label, required] of registrationBasicFields(basic.type, { shot, identityReadOnly })) {
    const error = key === 'registerEmail' ? registrationEmailError(basic[key])
      : required && !basic[key]?.trim() ? '请填写' + label : '';
    if (error) return fieldIssue(label, error);
    if (duplicates?.[key]) return fieldIssue(label, label + '已存在');
    if (key === 'certificateType' && basic.type === supplierTypes[1]) {
      const missing = personalCertificatePhotoFields(basic.certificateType).find(([photo]) => !basic[photo]);
      if (missing) return fieldIssue(missing[1], '请上传' + missing[1]);
    }
    if (key === 'email' && checkPersonalEmail && basic.email && !validEmail(basic.email)) return fieldIssue(label, '请输入正确的邮箱格式');
    if (key === 'capital' && basic.capital && !/^\\d+$/.test(basic.capital)) return fieldIssue(label, '注册资金只支持整数');
    if (key === 'companyPhone' && basic.companyPhone && !/^(1\\d{10}|\\d{3,4}-?\\d{8})$/.test(basic.companyPhone)) {
      return fieldIssue(label, '公司电话须为11位手机号或区号加8位号码');
    }
  }
}

export function contactFieldError(contact) {
  if (!contact.name?.trim()) return fieldIssue('姓名', '请填写姓名');
  if (!contact.phone?.trim()) return fieldIssue('电话', '请填写电话');
  if (!validEmail(contact.email)) return fieldIssue('邮箱', '请输入正确的邮箱格式');
}

export function registrationContactError(contacts, required = true) {
  if (required && !contacts.length) return fieldIssue('添加联系人', '请至少添加一名联系人');
  for (const [index, contact] of contacts.entries()) {
    const error = contactFieldError(contact);
    if (error) return { ...error, index };
  }
}

export function inviteFormError(data) {
  const email = data.email.trim();
  for (const [key, label] of [['type', '供应商类型'], ['name', '供应商名称'], ['contact', '联系人姓名'], ['email', '邮箱'], ['phone', '手机号']]) {
    const message = !data[key].trim() ? '请填写' + label
      : key === 'email' && !validEmail(email) ? '请输入正确的邮箱格式'
        : key === 'phone' && !/^1\\d{10}$/.test(data.phone) ? '请输入11位手机号' : '';
    if (message) return fieldIssue(label, message);
  }
}
