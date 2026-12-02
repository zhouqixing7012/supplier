import React from 'react';
import { StatusBadge } from './feedback.jsx';

const statusTone = {
  '已拉黑': 'danger',
  '已移除': 'neutral',
  '草稿': 'neutral',
  '邀请中': 'info',
  '注册中': 'info',
  '审批中': 'warning',
  '待审批': 'warning',
  '变更中': 'warning',
  '已审批': 'success',
  '审批通过': 'success',
  '同意': 'success',
  '注册驳回': 'danger',
  '审批驳回': 'danger',
  '已驳回': 'danger',
  '驳回': 'danger',
};

export function ChangeTag({ value }) {
  if (!value) return null;
  const tone = value.includes('删除') ? 'danger' : /修改|变更/.test(value) ? 'warning' : 'info';
  return <StatusBadge tone={tone} label={'变更状态：' + value}>{value}</StatusBadge>;
}

export function StatusTag({ value }) {
  return value ? <StatusBadge tone={statusTone[value]}>{value}</StatusBadge> : <span>—</span>;
}

export function SupplierIdentityCard({ supplier, children, showMeta = true }) {
  return <div className="m-detail-summary">
    <div className="m-supplier-heading">
      <h2>{supplier.name}</h2>
      {supplier.status && <StatusTag value={supplier.status} />}
    </div>
    {showMeta && <p className="m-summary-meta"><span>{supplier.type || '—'} · {supplier.mode || '—'}</span></p>}
    {children}
  </div>;
}
