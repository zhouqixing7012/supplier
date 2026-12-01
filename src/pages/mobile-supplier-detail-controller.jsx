import { useState } from 'react';
import { useBackLayer, useDirtyForm } from './mobile-interaction.jsx';
import { usePanelState } from './mobile-motion.jsx';

export function useSupplierDetailController({
  scene, supplier, management, notify, go, returnToList, setConfirm, createId,
  setActiveRating, ratingReturn, setRatingReturn,
}) {
  const [permissions, setPermissions] = useState(() => scene === 'permissions-added'
    ? [{ id: 'p2', group: '集团权限', category: '集团其他业务', note: '', change: '新增' }, ...structuredClone(supplier.permissions)]
    : structuredClone(supplier.permissions));
  const [permissionForm, setPermissionForm] = usePanelState(false);
  const [changePreviewTab, setChangePreviewTab] = useState(0);

  useDirtyForm(permissions, scene.startsWith('permissions'));
  useBackLayer(!!permissionForm, () => window.dispatchEvent(new CustomEvent('mobile-close-permission')));

  function addPermission() {
    setPermissionForm({ index: -1 });
  }

  function editPermission(data, index) {
    setPermissionForm({ data, index });
  }

  function requestDeletePermission(index) {
    setConfirm({ type: 'delete-permission', index, text: '是否删除该权限？提交后生效。' });
  }

  function deletePermission(index) {
    setPermissions(current => current.flatMap((permission, i) => i !== index
      ? [permission]
      : permission.change === '新增' ? [] : [{ ...permission, change: '删除' }]));
  }

  function savePermission(permission) {
    if (permissions.some((item, index) => index !== permissionForm?.index
      && item.change !== '删除' && item.group === permission.group && item.category === permission.category)) {
      return notify('该权限已存在');
    }
    const next = {
      ...permission,
      id: permissionForm?.data?.id || createId(),
      change: permissionForm?.index >= 0 && permissionForm?.data?.change !== '新增' ? '修改' : '新增',
    };
    setPermissions(permissionForm?.index >= 0
      ? permissions.map((item, index) => index === permissionForm.index ? next : item)
      : [next, ...permissions]);
    if (permissionForm) setPermissionForm(false);
    else go('permissions-added');
  }

  function cancelPermissionForm() {
    if (permissionForm) setPermissionForm(false);
    else go('permissions');
  }

  function closePermissionForm() {
    window.dispatchEvent(new CustomEvent('mobile-close-permission'));
  }

  function submitPermissions() {
    const result = management.submitPermissions(supplier.id, permissions, { mine: returnToList() === 'mine' });
    if (result.error) return notify(result.error);
    notify('原型演示：权限分配已提交，等待审批');
    go(returnToList());
  }

  function resolveInformation(approved) {
    const result = management.resolveInformation(supplier.id, approved, supplier.profileChange.number);
    notify(result.error || (approved ? '演示审批已通过' : '演示审批已驳回'), false);
  }

  function openRating(record, readOnly, returnRoute = scene) {
    setActiveRating(record);
    setRatingReturn(returnRoute);
    go(readOnly ? 'rating-detail' : 'rating-edit');
  }

  function addRating(returnRoute = scene) {
    setActiveRating(null);
    setRatingReturn(returnRoute);
    go('rating-edit');
  }

  function openDetailRating(record, readOnly) {
    openRating(record, readOnly, 'detail-ratings');
  }

  function addDetailRating() {
    addRating('detail-ratings');
  }

  function saveRating(record) {
    const result = management.saveRating(record);
    if (result.error) {
      notify(result.error);
      return false;
    }
    notify('演示评分已保存');
    go(ratingReturn);
    return true;
  }

  function returnFromRating() {
    go(ratingReturn);
  }

  return {
    permissions, permissionForm, changePreviewTab, setChangePreviewTab,
    addPermission, editPermission, requestDeletePermission, deletePermission,
    savePermission, cancelPermissionForm, closePermissionForm, submitPermissions,
    resolveInformation, openRating, addRating, openDetailRating, addDetailRating,
    saveRating, returnFromRating,
  };
}
