import { bankApplicationNotice } from './bank-application.js';
import { Actions, DateRange, Empty } from '../components/mobile/index.js';
import React, { useState } from 'react';
import { FilterField } from './mobile-ui.jsx';
import { supplierStates, supplierTypes, supplierIndustries } from './mobile-data.js';
import { SupplierSummary } from '../components/mobile/supplier-summary.jsx';

export { SupplierDetail, RatingList, PermissionCard } from './mobile-supplier-detail.jsx';

export function SupplierList({ suppliers, mine = false, batch = false, checked, setChecked, onDetail, onBank, onMore, onInviter, onReinvite, onEdit, onEditAll, onDelete, onScore, currentInviter = '', historical = false, filtered = false, copyFeedback }) {
  return <div className="m-supplier-list">{suppliers.length ? suppliers.map(s => <SupplierSummary key={s.id} {...{ s, mine, batch, checked, setChecked, onDetail, onBank, onMore, onInviter, onReinvite, onEdit, onEditAll, onDelete, onScore, currentInviter, historical, copyFeedback }} />) : <Empty search={filtered} text={filtered ? '暂无匹配结果，请调整搜索或筛选条件' : '暂无供应商记录'} />}</div>;
}

// 筛选项使用完整名称，查询仍按已有类型值匹配。
const institutionType = supplierTypes[2];
const institutionLabel = '政府机构或社团';
const supplierTypeFilterOptions = supplierTypes.map(type => type === institutionType ? institutionLabel : type);

export function FilterView({ rating = false, mine = false, listMine = false, initial = {}, onApply }) {
  const [data, setData] = useState(() => rating && mine ? Object.fromEntries(Object.entries(initial).filter(([key]) => !['person', 'department'].includes(key))) : initial);
  const [dateError, setDateError] = useState('');
  const update = (key, value) => setData({ ...data, [key]: value });
  const apply = () => {
    if (data.start && data.end && data.start > data.end) return setDateError('结束日期不能早于开始日期');
    onApply(data);
  };
  const fields = rating ? [['cooperationType', '合作类型', ['技术服务', '电子产品']], ...(!mine ? [['person', '业务线联系人'], ['department', '所属部门']] : []), ['start', '评分时间', 'date']] : [['type', '供应商类型', supplierTypeFilterOptions], ['status', '供应商状态', supplierStates], ['start', '邀请时间（起）', 'date'], ['recommended', '供应商推荐', supplierIndustries], ['inviter', '邀请人'], ...(!listMine ? [['certificate', '证件号码']] : [])];
  return <div className="m-filter-view">{fields.map(([key, label, kind]) => {
    if (key === 'start') return <DateRange key={key} label={rating ? '评分时间' : '邀请时间'} value={[data.start || '', data.end || '']}
      startLabel={rating && !mine ? '评分开始时间' : undefined} endLabel={rating && !mine ? '评分结束时间' : undefined} endError={dateError}
      onChange={([start, end]) => { setData({ ...data, start, end }); setDateError(''); }} />;
    const currentValue = data[key] || '';
    const value = key === 'type' && currentValue === institutionType ? institutionLabel : currentValue;
    return <FilterField key={key} label={label}
      selectionMode="immediate" searchable={['recommended', 'status'].includes(key)} value={value}
      options={kind}
      onChange={v => update(key, key === 'type' && v === institutionLabel ? institutionType : v)}
      placeholder={rating && ['person', 'department'].includes(key) ? '请输入' + label : undefined} />;
  })}<Actions flat items={[{ label: '重置', muted: true, onClick: () => { setData({}); setDateError(''); } }, { label: '应用筛选', onClick: apply }]} /></div>;
}

export function BankApplication({ onApply }) {
  return <div className="m-bank-application"><h2>申请须知</h2><p>{bankApplicationNotice}</p><button onClick={onApply}>确认申请</button></div>;
}




