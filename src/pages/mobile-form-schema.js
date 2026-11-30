import { supplierTypes, supplierIndustries } from './mobile-data.js';
import { showRegistrationEmail } from './mobile-edit-rules.js';

const basicCompany = [
  ['supplierName', '供应商名称', true], ['creditCode', '统一社会信用代码', true],
  ['establishedAt', '成立日期', true, 'date'], ['licenseUntil', '证件有效期至', true, 'date'],
  ['legalRepresentative', '法人代表', true], ['companyPhone', '公司电话'],
  ['companyType', '企业类型', true, ['有限责任公司', '股份有限公司', '其他']],
  ['industry', '所属行业', true, supplierIndustries],
  ['capital', '注册资金', true], ['currency', '注册币种', true, ['人民币', '美元', '港币']],
  ['country', '国家', true, ['国内', '国外']], ['address', '注册地址', true, 'address'],
  ['invoiceAddress', '接收发票地址'], ['website', '公司网址'], ['taxpayer', '纳税人资格', false, ['一般纳税人', '小规模纳税人']],
  ['businessScope', '经营范围', true, 'textarea'], ['cooperation', '与搜狐合作事项', true, 'textarea'], ['businessAdvantage', '经营优势及业务优势', true, 'textarea'], ['remark', '备注', false, 'textarea'],
];

const personalFields = [
  ['certificateType', '证件类型', true, ['身份证', '港澳通行证', '护照']], ['supplierName', '姓名', true],
  ['gender', '性别', true, ['男', '女']], ['creditCode', '证件号码', true], ['establishedAt', '证件有效起始日期', true, 'date'], ['licenseUntil', '证件有效截止日期', true, 'date'],
  ['country', '国家', true, ['国内', '国外']], ['address', '注册地址', true, 'address'], ['email', '个人联系邮箱', true, 'email'], ['mobile', '手机', true], ['qq', 'QQ'], ['wechat', '微信'], ['cooperation', '与搜狐合作事项', true, 'textarea'], ['businessAdvantage', '经营优势及业务优势', true, 'textarea'], ['remark', '备注', false, 'textarea'],
];

const governmentFields = [
  ['supplierName', '供应商名称', true], ['country', '国家', true, ['国内', '国外']],
  ['address', '注册地址', true, 'address'], ['cooperation', '与搜狐合作事项', true, 'textarea'],
  ['remark', '备注', false, 'textarea'],
];

const foreignFields = [
  ['supplierName', '供应商名称', true], ['creditCode', '证件号码', true],
  ['establishedAt', '成立日期', true, 'date'], ['licenseUntil', '证件有效期至', true, 'date'],
  ['legalRepresentative', '法人代表', true], ['companyPhone', '公司电话'],
  ['capital', '注册资金', true], ['currency', '注册币种', true, ['人民币', '美元', '港币']],
  ['country', '国家', true, ['国内', '国外']], ['address', '注册地址', true],
  ['cooperation', '与搜狐合作事项', true, 'textarea'], ['businessAdvantage', '经营优势及业务优势', true, 'textarea'],
  ['remark', '备注', false, 'textarea'],
];

export const fieldsFor = type => type === supplierTypes[1] ? personalFields
  : type === supplierTypes[2] ? governmentFields
    : type === supplierTypes[3] ? foreignFields : basicCompany;

const registrationEmailField = ['registerEmail', '注册邮箱', true, 'email'];

export function registrationBasicFields(type, { shot, identityReadOnly } = {}) {
  const fields = fieldsFor(type);
  return shot || !showRegistrationEmail(type, identityReadOnly) ? fields
    : fields.flatMap(field => field[0] === 'supplierName' ? [field, registrationEmailField] : [field]);
}
