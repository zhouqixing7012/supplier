import React, { useRef, useState } from 'react';
import { ActionSheet } from './dialogs.jsx';
import { Checkbox } from './fields.jsx';
import { CardActions } from './layout.jsx';
import { MotionPresence } from '../../pages/mobile-motion.jsx';
import { readMobileRoute } from '../../pages/mobile-prototype-runtime.js';
import { StatusTag } from '../../pages/mobile-ui.jsx';
import { canSelectSupplierForBatch, displayCertificateNumber, supplierListActions } from '../../pages/mobile-rules.js';

async function copySupplierName(name) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(name);
      return true;
    } catch {
      // 内嵌页面或浏览器权限可能限制剪贴板 API，继续尝试系统复制命令。
    }
  }
  const active = document.activeElement;
  const field = document.createElement('textarea');
  field.value = name;
  field.readOnly = true;
  field.tabIndex = -1;
  Object.assign(field.style, { position: 'fixed', top: '0', left: '0', opacity: '0' });
  document.body.appendChild(field);
  try {
    field.focus({ preventScroll: true });
    field.select();
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    field.remove();
    active?.focus({ preventScroll: true });
  }
}

function CopyableSupplierName({ name, notify }) {
  const press = useRef(null);
  const moved = point => Math.hypot(point.clientX - press.current.x, point.clientY - press.current.y) > 10;
  const begin = event => {
    const point = event.touches[0];
    press.current = event.touches.length === 1
      ? { id: point.identifier, x: point.clientX, y: point.clientY, time: performance.now() }
      : null;
  };
  const move = event => {
    if (press.current && (event.touches.length !== 1 || moved(event.touches[0]))) press.current = null;
  };
  const end = async event => {
    if (!press.current) return;
    const point = Array.from(event.changedTouches).find(touch => touch.identifier === press.current.id);
    const longPress = point && !event.touches.length && !moved(point) && performance.now() - press.current.time >= 500;
    press.current = null;
    if (longPress) notify(await copySupplierName(name) ? '已复制' : '复制失败，请重试', false);
  };
  return <span className="m-supplier-card-name m-copy-supplier-name" onTouchStart={begin} onTouchMove={move} onTouchEnd={end}
    onTouchCancel={() => { press.current = null; }}
    onContextMenu={event => { if (press.current || event.nativeEvent.pointerType === 'touch') event.preventDefault(); }}>
    {name}
  </span>;
}

export function SupplierSummary({ s, mine, batch, checked, setChecked, onDetail, onBank, onMore, onInviter, onReinvite, onEdit, onEditAll, onDelete, onScore, admin, currentInviter, copyFeedback }) {
  const [menu, setMenu] = useState(false);
  const historical = readMobileRoute().startsWith('shot/');
  const allowed = supplierListActions(s, { mine, inviter: currentInviter });
  const extraActions = [
    [mine && allowed.bank, '修改银行', onBank],
    [allowed.permissions, '分配权限', supplier => onMore(supplier, 'permissions')],
    [allowed.inviter, '变更邀请人', onInviter],
    [allowed.score, '评分', onScore],
    [allowed.reinvite, '重新邀请', onReinvite],
    [allowed.delete, '删除', onDelete, 'm-action-danger'],
    [allowed.approval, '查看审批进度', supplier => onMore(supplier, true)],
  ].filter(([visible]) => visible);
  const showMenu = extraActions.length > 1 || (historical && extraActions.length > 0);
  const extraActionButton = ([, label, execute, className]) => <button key={label} type="button"
    className={className} onClick={() => { setMenu(false); execute(s); }}>{label}</button>;
  const selectable = canSelectSupplierForBatch(s, mine, currentInviter);
  const fields = mine ? [['证件号码', displayCertificateNumber(s)], ['联系人姓名', s.contact], ['联系人邮箱', s.email], ['联系人电话', s.phone], ['邀请时间', s.date], ['更新时间', s.updated]] : [['注册方式', s.mode], ['更新时间', s.updated]];
  return <article data-motion-key={"supplier-" + s.id} className={'m-supplier-card' + (mine ? ' m-supplier-card-mine' : '')}>
    <div className="m-supplier-heading"><h3><MotionPresence show={batch} compact className="m-checkbox-presence"><Checkbox label={`选择${s.name}`} disabled={!selectable} checked={checked.includes(s.id)}
      onChange={value => setChecked(value ? [...checked, s.id] : checked.filter(x => x !== s.id))} /></MotionPresence><i className="m-blue-mark" aria-hidden="true" />{copyFeedback && s.name ? <CopyableSupplierName name={s.name} notify={copyFeedback} /> : <span className="m-supplier-card-name">{s.name}</span>}</h3>{!historical && <StatusTag value={s.status} />}</div>
    {!historical && <p className="m-supplier-kind">{s.type}<span>·</span>{s.mode}</p>}
    <dl>{(historical ? [['供应商类型', s.type], ['审批状态', s.status], ...(!mine ? [['邀请人', s.inviter], ['邀请时间', s.date]] : []), ...fields, ...(!mine ? [['评分', s.score]] : [])] : [...(!mine ? [['邀请人', s.inviter], ['邀请时间', s.date]] : []), ...fields.filter(([label]) => label !== '注册方式'), ...(!mine ? [['评分', s.score]] : [])]).map(([label, value]) => <div className={/时间|邮箱|证件|评分/.test(label) ? 'm-supplier-wide' : ''} key={label}><dt>{label}{historical ? '：' : ''}</dt><dd>{label === '审批状态' ? <StatusTag value={value} /> : value || '—'}</dd></div>)}</dl>

    {!batch && <CardActions split><button onClick={() => onDetail(s)}>查看详情</button>{allowed.editDraft ? <button onClick={() => onEdit(s)}>修改草稿</button> : allowed.bank ? mine ? <button onClick={() => onEditAll(s)}>修改全部信息</button> : <button onClick={() => onBank(s)}>修改银行</button> : null}{showMenu ? <button onClick={() => setMenu(true)}>更多操作</button> : extraActions.map(extraActionButton)}</CardActions>}
    {menu && showMenu && <ActionSheet title="更多操作" onClose={() => setMenu(false)}>
      {extraActions.map(extraActionButton)}
      <button className="cancel" onClick={() => setMenu(false)}>取消</button>
    </ActionSheet>}
  </article>;
}
