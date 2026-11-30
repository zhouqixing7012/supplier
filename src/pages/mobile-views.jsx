import { bankApplicationNotice } from './bank-application.js';
import { Empty } from '../components/mobile/index.js';
import React from 'react';
import { SupplierSummary } from '../components/mobile/supplier-summary.jsx';

export { SupplierDetail, RatingList, PermissionCard } from './mobile-supplier-detail.jsx';

export function SupplierList({ suppliers, mine = false, batch = false, checked, setChecked, onDetail, onBank, onMore, onInviter, onReinvite, onEdit, onEditAll, onDelete, onScore, currentInviter = '', historical = false, filtered = false, copyFeedback }) {
  return <div className="m-supplier-list">{suppliers.length ? suppliers.map(s => <SupplierSummary key={s.id} {...{ s, mine, batch, checked, setChecked, onDetail, onBank, onMore, onInviter, onReinvite, onEdit, onEditAll, onDelete, onScore, currentInviter, historical, copyFeedback }} />) : <Empty search={filtered} text={filtered ? '暂无匹配结果，请调整搜索或筛选条件' : '暂无供应商记录'} />}</div>;
}

export function BankApplication({ onApply }) {
  return <div className="m-bank-application"><h2>申请须知</h2><p>{bankApplicationNotice}</p><button onClick={onApply}>确认申请</button></div>;
}




