import { useEffect, useRef, useState } from 'react';
import { readMobileRoute, readMobileSearch } from './mobile-prototype-runtime.js';
import { exportSupplierRows } from './mobile-export.jsx';
import { canChangeSupplier, canRateSupplier, canDeleteSupplier, canSelectSupplierForBatch, deleteStatuses } from './mobile-rules.js';
import { mockSupplierViewer } from './mock-supplier-access.js';
import { useScrollAway } from './mobile-interaction.jsx';

export function useSupplierListController({
  scene, shot, views, mapParams, suppliers, management, notify, go, select, listReturn,
  setActiveRating, setRatingReturn, setConfirm, currentInviter,
}) {
  const mine = scene.startsWith('mine') || scene === 'export';
  const listScene = scene.startsWith('query') || mine;
  const filterMine = mine || mapParams.from === 'mine';

  // 此角色选择只用于原型演示；正式系统按登录身份授权。
  if (mapParams.map && mapParams.role) views.managementRole = mapParams.role;
  const viewer = mockSupplierViewer(views.managementRole);
  const adminScene = shot ? shot.index >= 25 : viewer.isAcpAdmin;
  const canBatchOperate = mine || adminScene;

  const [search, setSearch] = useState(views[scene]?.search || '');
  const [filters, setFilters] = useState(() => mapParams.map ? { return: mapParams.from } : readMobileRoute().includes('?') ? Object.fromEntries(new URLSearchParams(readMobileSearch())) : views[scene]?.filters || {});
  const [filtering, setFiltering] = useState(false);
  const [expanded, setExpanded] = useState(['query-add', 'query-export'].includes(scene));
  const [batch, setBatch] = useState(views[scene]?.batch ?? ['query-batch', 'mine-batch'].includes(scene));
  const [checked, setChecked] = useState(views[scene]?.checked || []);
  const [batchError, setBatchError] = useState(null);
  const firstBatchQuery = useRef(true);
  useEffect(() => { if (firstBatchQuery.current) { firstBatchQuery.current = false; return; } setChecked([]); }, [search, filters]);

  const [exportOpen, setExportOpen] = useState(scene === 'export');
  const [exportBusy, setExportBusy] = useState(false);

  views[scene] = { ...views[scene], search, filters, batch, checked };

  const showRegistrationActions = listScene && !(batch && canBatchOperate);
  const registrationBarHidden = useScrollAway(!shot && showRegistrationActions);
  const supplierQuery = { mine, scene, screenshot: !!shot, search, filters, viewer, inviterCode: mapParams.inviterCode };
  const { matching, records: list, activeFilters: appliedSupplierFilters } = management.querySuppliers(supplierQuery);
  const supplierFilterCount = Object.keys(appliedSupplierFilters).length;
  const supplierQueryKey = JSON.stringify([search, appliedSupplierFilters, views.managementRole, supplierQuery.inviterCode]);
  const selectableList = list.filter(x => canBatchOperate && canSelectSupplierForBatch(x, mine, currentInviter));
  const selectedRecords = list.filter(x => checked.includes(x.id));
  const canBatchDelete = canBatchOperate && selectedRecords.length === checked.length && selectedRecords.length > 0 && selectedRecords.every(x => canDeleteSupplier(x, mine) && (!mine || x.inviter === currentInviter));
  const canBatchInviter = selectedRecords.length === checked.length && selectedRecords.length > 0 && selectedRecords.every(x => x.inviter === currentInviter && canChangeSupplier(x));

  const requestBatchDelete = () => {
    if (selectedRecords.some(record => record.hasCooperation)) {
      return setBatchError({ title: '无法删除', text: '发生过合作的供应商不能删除，请重新选择。' });
    }
    if (!canBatchDelete) {
      return setBatchError({ title: '无法删除', text: '所选记录包含不可删除的状态，仅' + deleteStatuses(mine).join('、') + '可删除，请重新选择。' });
    }
    setConfirm({ type: 'delete', ids: [...checked], text: '确认删除所选供应商？' });
  };
  const requestBatchInviter = () => {
    if (!canBatchInviter) {
      return setBatchError({ title: '无法变更邀请人', text: '所选记录包含未审批或已拉黑的供应商，请重新选择已审批且未拉黑的供应商。' });
    }
    views.batchInviterIds = [...checked];
    listReturn.current = 'mine';
    go('inviter-batch');
  };

  const closeExport = () => { setExportOpen(false); if (scene === 'export') go('mine'); };
  const performExport = async dates => {
    if (exportBusy) return;
    setExportBusy(true);
    try {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const rows = management.exportSuppliers(supplierQuery, dates);
      exportSupplierRows(rows, mine);
      closeExport(); notify('已生成导出文件，共' + rows.length + '家供应商');
    } catch (error) {
      const message = error.message || '导出失败，请重试';
      if (!exportOpen) notify(message);
      return message;
    } finally { setExportBusy(false); }
  };
  const startExport = () => {
    if (exportBusy) return;
    if (!mine && (!filters.start || !filters.end || filters.start > filters.end)) setExportOpen(true);
    else performExport(filters);
  };

  const pick = (supplier, next) => { listReturn.current = mine ? 'mine' : 'query'; select(supplier.id); go(next); };
  const startScore = supplier => {
    if (!canRateSupplier(supplier)) return notify('当前状态不能评分');
    setActiveRating(null); setRatingReturn(mine ? 'mine' : 'query'); pick(supplier, 'rating-edit');
  };
  const openRegistration = destination => { listReturn.current = mine ? 'mine' : 'query'; go(destination); };
  const returnToList = () => mapParams.from || listReturn.current;
  const returnFromRatingFilter = (conditions = filters) => {
    const { return: source = filters.return || 'ratings', ...query } = conditions;
    go(source + '?' + new URLSearchParams(query).toString());
  };

  return {
    mine, listScene, filterMine, viewer, adminScene, canBatchOperate,
    showRegistrationActions, registrationBarHidden,
    search, setSearch, filters, setFilters, filtering, setFiltering,
    expanded, setExpanded, batch, setBatch, checked, setChecked, batchError, setBatchError,
    exportOpen, setExportOpen, exportBusy,
    matching, list, supplierFilterCount, supplierQueryKey, selectableList,
    requestBatchDelete, requestBatchInviter, closeExport, performExport, startExport,
    startScore, pick, openRegistration, returnToList, returnFromRatingFilter,
  };
}
