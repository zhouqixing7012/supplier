import React, { useState } from 'react';
import { Actions, DateRange, Field } from './index.js';

function FilterField(props) {
  const name = props.label.replace('（起）', '开始').replace('（止）', '结束');
  const placeholder = props.placeholder || (props.type === 'date' ? '选择' + name : props.options || props.onPick ? name : '输入' + name);
  const trim = props.type === 'email' || /名称|联系人|邮箱/.test(props.label);
  const help = [props.help, trim ? '填完后自动去除首尾空格。' : ''].filter(Boolean).join(' ');
  const onBlur = trim ? event => {
    const value = event?.target?.value;
    if (typeof value === 'string' && value !== value.trim()) props.onChange?.(value.trim());
    props.onBlur?.(event);
  } : props.onBlur;
  return <Field {...props} hideLabel placeholder={placeholder} help={help} onBlur={onBlur} />;
}

// 供应商与评分筛选共用同一表单；枚举数据由页面传入，应用条件由调用方保存。
export function FilterView({
  rating = false, mine = false, listMine = false, initial = {}, onApply,
  supplierStates = [], supplierTypes = [], supplierIndustries = [],
}) {
  const [data, setData] = useState(() => rating && mine
    ? Object.fromEntries(Object.entries(initial).filter(([key]) => !['person', 'department'].includes(key)))
    : initial);
  const [dateError, setDateError] = useState('');
  const update = (key, value) => setData({ ...data, [key]: value });
  const apply = () => {
    if (data.start && data.end && data.start > data.end) return setDateError('结束日期不能早于开始日期');
    onApply(data);
  };
  const institutionType = supplierTypes[2];
  const institutionLabel = '政府机构或社团';
  const supplierTypeFilterOptions = supplierTypes.map(type => type === institutionType ? institutionLabel : type);
  const fields = rating
    ? [['cooperationType', '合作类型', ['技术服务', '电子产品']], ...(!mine ? [['person', '业务线联系人'], ['department', '所属部门']] : []), ['start', '评分时间', 'date']]
    : [['type', '供应商类型', supplierTypeFilterOptions], ['status', '供应商状态', supplierStates], ['start', '邀请时间（起）', 'date'], ['recommended', '供应商推荐', supplierIndustries], ['inviter', '邀请人'], ...(!listMine ? [['certificate', '证件号码']] : [])];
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
  })}<Actions flat items={[
    { label: '重置', muted: true, onClick: () => { setData({}); setDateError(''); } },
    { label: '应用筛选', onClick: apply },
  ]} /></div>;
}
