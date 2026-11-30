import React, { useState } from 'react';
import { AttachmentLink, BusinessCard, BusinessCardBody, CardActions, Empty, RecordCard, RecordCollection, Row, Section, Tabs } from '../components/mobile/index.js';
import { QualificationInfo } from './mobile-qualifications.jsx';
import { ChangeTag, StatusTag, SupplierIdentityCard } from './mobile-ui.jsx';
import { BankCard } from './mobile-forms.jsx';
import { fieldsFor } from './mobile-form-schema.js';
import { cooperation, supplierTypes } from './mobile-data.js';
import { SwipeArea } from './mobile-interaction.jsx';
import { canEditRating, canRateSupplier, displayCertificateNumber, supplierAccount } from './mobile-rules.js';
import { Approval } from './mobile-approval-view.jsx';

function SupplierRegistrationTab({ supplier, registration, historicalAccount, onHistoricalInvite }) {
  return <Section title="注册信息" collapsible={false}>{registration.map(([label, value]) => <Row key={label} label={label}>{value || '—'}</Row>)}{historicalAccount && <><p className="m-input-note">历史手工导入供应商，如需生成供应商账号请先变更邀请人，由邀请人重新邀请注册。</p>{onHistoricalInvite && <div className="m-record-actions"><button type="button" onClick={onHistoricalInvite}>重新邀请注册账号</button></div>}{onHistoricalInvite && supplier.historicalInvite && <p className="m-input-note"><a href={'#/mobile/historical-account?map=1&historyDemo=1&invitation=' + encodeURIComponent(supplier.historicalInvite.token)}>打开本次演示注册链接</a></p>}</>}</Section>;
}

function SupplierBasicTab({ supplier, basic, basicRows, personal, onPreview }) {
  return <><Section title="基本信息" collapsible={false}>{basicRows.map(([key, label]) => <Row key={key} label={label}>{key === 'creditCode' ? displayCertificateNumber(supplier) || '—' : basic[key] === '' ? '—' : basic[key] ?? '—'}</Row>)}{!personal && <Row label="证照附件">{basic.proof ? <AttachmentLink value={basic.proof} onPreview={onPreview} /> : '—'}</Row>}</Section>{supplier.type === supplierTypes[0] && <QualificationInfo records={basic.qualifications} onPreview={onPreview} />}</>;
}

function SupplierContactsTab({ supplier }) {
  return <RecordCollection showTitle={false} title="联系人信息" count={supplier.contacts?.length || (supplier.contact ? 1 : 0)} emptyText="暂无联系人信息">{(supplier.contacts?.length ? supplier.contacts : supplier.contact ? [{ id: 'legacy', name: supplier.contact, phone: supplier.phone, email: supplier.email }] : []).map(contact => <RecordCard key={contact.id} title={contact.name || '—'}>{[['phone', '电话'], ['email', '邮箱'], ['department', '部门'], ['job', '职位'], ['wechat', '微信'], ['note', '备注']].map(([key, label]) => <Row key={key} label={label}>{contact[key] || '—'}</Row>)}</RecordCard>)}</RecordCollection>;
}

function SupplierBanksTab({ supplier }) {
  return <RecordCollection showTitle={false} title="银行信息" count={supplier.banks.length} emptyText="暂无银行信息">{supplier.banks.map(bank => <BankCard key={bank.id} bank={bank} showProof={false} />)}</RecordCollection>;
}

function SupplierPermissionsTab({ supplier }) {
  return <RecordCollection showTitle={false} title="分配权限" count={supplier.permissions.length} emptyText="暂无权限记录">{supplier.permissions.map(p => <PermissionCard key={p.id} data={p} />)}</RecordCollection>;
}

function SupplierFinanceOuTab({ supplier }) {
  return <RecordCollection showTitle={false} title="财务OU" count={supplier.financeOus?.length || 0} emptyText="暂无财务OU">{supplier.financeOus?.map(record => <RecordCard key={record.id} title={record.orgName || '—'}>{[['负债账户', record.liabilityAccount], ['预付款账户', record.prepayAccount], ['地址', record.address]].map(([label, value]) => <Row key={label} label={label}><span className="m-finance-value">{value || '—'}</span></Row>)}</RecordCard>)}</RecordCollection>;
}

function SupplierBlacklistTab({ supplier }) {
  return <RecordCollection showTitle={false} title="黑名单操作记录" count={supplier.blacklistRecords?.length || 0} emptyText="暂无黑名单操作记录">{supplier.blacklistRecords?.map((record, index) => <RecordCard key={record.id} title={'黑名单记录 ' + (index + 1)} status={<StatusTag value={record.status} />}>{[['拉黑操作人', record.applyUser], ['拉黑操作时间', record.applyTime], ['拉黑原因', record.applyReason], ['移除操作人', record.removeUser], ['移除操作时间', record.removeTime], ['移除原因', record.removeReason]].map(([label, value]) => <Row key={label} label={label}>{value || '—'}</Row>)}</RecordCard>)}</RecordCollection>;
}

function SupplierApprovalTab({ supplier, approvalEmpty, approvalActions, onPreview }) {
  return <Approval supplier={supplier} actions={approvalActions} populated={!approvalEmpty} showSupplier={false} onPreview={onPreview} />;
}

function SupplierRatingsTab({ supplier, ratings, onScore, onRatingOpen, currentUser }) {
  return <>{canRateSupplier(supplier) && <div className="m-record-actions"><button onClick={onScore}>新增评分</button></div>}<RatingList entries={ratings.filter(x => x.name === supplier.name)} currentUser={currentUser} onOpen={record => onRatingOpen(record, true)} onEdit={record => onRatingOpen(record, false)} /></>;
}

export function SupplierDetail({ supplier, initialTab = 0, approvalEmpty = false, approvalActions, onPreview, ratings = [], onScore, onRatingOpen, onHistoricalInvite, historicalDemo = false, currentUser = null }) {
  const personal = supplier.type === supplierTypes[1];
  const [requestedTab, setTab] = useState(initialTab);
  const tab = personal && requestedTab === 2 ? 1 : requestedTab;
  const registration = [['供应商账号', supplierAccount(supplier)], ['邀请人', supplier.inviter], ['邀请时间', supplier.date], ['曾用名', supplier.supplierFormerName || supplier.formerName], ['注册邮箱', supplier.email]];
  const basic = { ...supplier.basic, type: supplier.type, supplierName: supplier.name, creditCode: supplier.basic?.creditCode || supplier.code, businessAdvantage: supplier.basic?.businessAdvantage || supplier.businessAdvantage };
  const basicRows = fieldsFor(supplier.type).filter(([key]) => personal
    ? ['certificateType', 'creditCode', 'supplierName', 'gender'].includes(key)
    : key !== 'supplierName');
  const historicalAccount = historicalDemo && supplier.mode === '历史供应商' && !supplierAccount(supplier);
  const tabLabels = ['注册信息', '基本信息', '联系人信息', '银行信息', '分配权限', '财务OU', '黑名单操作记录', '审批记录', '合作信息及评分'];
  const visibleTabs = tabLabels.map((label, index) => ({ label, index })).filter(item => !personal || item.index !== 2);
  const visibleTab = visibleTabs.findIndex(item => item.index === tab);
  const changeTab = index => setTab(visibleTabs[index].index);
  return <div className="m-detail m-supplier-detail"><SupplierIdentityCard supplier={supplier} /><Tabs variant="pill" items={visibleTabs.map(item => item.label)} active={visibleTab} onChange={changeTab} /><SwipeArea active={visibleTab} count={visibleTabs.length} onChange={changeTab}>
    {tab === 0 && <SupplierRegistrationTab supplier={supplier} registration={registration} historicalAccount={historicalAccount} onHistoricalInvite={onHistoricalInvite} />}
    {tab === 1 && <SupplierBasicTab supplier={supplier} basic={basic} basicRows={basicRows} personal={personal} onPreview={onPreview} />}
    {tab === 2 && <SupplierContactsTab supplier={supplier} />}
    {tab === 3 && <SupplierBanksTab supplier={supplier} />}
    {tab === 4 && <SupplierPermissionsTab supplier={supplier} />}
    {tab === 5 && <SupplierFinanceOuTab supplier={supplier} />}
    {tab === 6 && <SupplierBlacklistTab supplier={supplier} />}
    {tab === 7 && <SupplierApprovalTab supplier={supplier} approvalEmpty={approvalEmpty} approvalActions={approvalActions} onPreview={onPreview} />}
    {tab === 8 && <SupplierRatingsTab supplier={supplier} ratings={ratings} onScore={onScore} onRatingOpen={onRatingOpen} currentUser={currentUser} />}
  </SwipeArea></div>;
}

export function RatingList({ entries = cooperation, onOpen, onEdit, currentUser }) {
  return <div className="m-rating-list">{entries.length ? entries.map(x => <BusinessCard className="m-rating-card" key={x.id}><h3>{x.name}</h3><BusinessCardBody>{[['记录编号', x.id], ['供应商名称', x.name], ['合作类型', x.type], ['合作内容', x.content], ['业务线联系人', x.person], ['所属部门', x.department], ['合作时间', x.date], ['评分时间', x.rated], ['评分', x.score]].map(([label, value]) => <Row compact key={label} label={label}>{value}</Row>)}{onOpen && <CardActions>{x.status === '未评分' ? <button onClick={() => onEdit(x)}>评分</button> : <><button onClick={() => onOpen(x)}>评分详情</button>{canEditRating(x, currentUser) && <button onClick={() => onEdit(x)}>修改评分</button>}</>}</CardActions>}</BusinessCardBody></BusinessCard>) : <Empty />}</div>;
}

export function PermissionCard({ data, onEdit, onDelete }) {
  return <BusinessCard className="m-permission-card" change={data.change}><div className="m-record-heading"><h3>{data.group || '供应商权限'}</h3><ChangeTag value={data.change} /></div><BusinessCardBody><Row compact label="权限分类">{data.category}</Row><Row compact label="备注">{data.note}</Row>{(onEdit || onDelete) && <CardActions>{onEdit && <button type="button" onClick={onEdit}>修改</button>}{onDelete && <button className="m-action-danger" onClick={onDelete}>删除</button>}</CardActions>}</BusinessCardBody></BusinessCard>;
}
