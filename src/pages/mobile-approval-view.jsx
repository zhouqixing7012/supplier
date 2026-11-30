import { ChevronDown } from 'lucide-react';
import { Empty, Row, Section } from '../components/mobile/index.js';
import { StatusTag } from './mobile-ui.jsx';
import { ChangeComparison } from './mobile-changes.jsx';
import { MotionDetails } from './mobile-motion.jsx';

function ApprovalTimeline({ nodes = [] }) {
  return nodes.length ? <ol className="m-approval-timeline">{nodes.map((entry, i) => <li key={entry.id || i} className={entry.status === '已审批' ? 'is-complete' : 'is-pending'}><h3 className="m-approval-heading">{entry.name || '—'}<StatusTag value={entry.status} /></h3><div className="m-approval-node"><Row label="审批时间">{entry.time ? <time dateTime={entry.time}>{entry.time}</time> : '—'}</Row><Row label="审批人">{entry.person || '—'}</Row><Row label="代理人">{entry.agent || '—'}</Row><Row label="审批意见">{entry.opinion || '—'}</Row></div></li>)}</ol> : <Empty text="暂无审批节点" />;
}

function ApprovalHistory({ records, onPreview, compare }) {
  // 同一审批单号归为一张卡片；缺少单号的占位记录彼此独立。
  const groups = new Map();
  records.forEach((record, i) => {
    const key = record.number || 'missing-' + i;
    const existing = groups.get(key);
    if (existing) existing.nodes.push(...(record.nodes || []));
    else groups.set(key, { ...record, key, nodes: [...(record.nodes || [])] });
  });
  return groups.size ? <div className="m-approval-history">{[...groups.values()].map(record => <MotionDetails className="m-approval-history-card" key={record.key}><summary><span className="m-history-title"><strong>{record.type || '—'}</strong><span className="m-history-number">审批单号：{record.number || '—'}</span></span><StatusTag value={record.status} /><ChevronDown className="m-history-chevron" aria-hidden="true" /></summary><div className="m-history-content"><Row label="发起时间">{record.startedAt || '—'}</Row><Row label="发起人">{record.initiator || '—'}</Row>{compare && record.before && record.after && <ChangeComparison before={record.before} after={record.after} onPreview={onPreview} />}</div></MotionDetails>)}</div> : <Empty text="无数据" />;
}

export function Approval({ supplier, populated = true, history = false, showSupplier = true, number = 'SUP202610140004', type = '注册', onPreview, compare = true, actions }) {
  const currentNodes = populated ? (supplier.approvalNodes || [['陈才慧(208660)', '开始'], ['陈才慧(208660)', '业务审批'], ['史小曼(110933)', '部门领导审批'], ['许丽(111505)', '财务审批']].map(([person, name], i) => ({ person, name, status: i === 3 ? '待审批' : '已审批', time: '2026-10-14' }))) : [];
  const records = supplier.approvalHistory || (history ? [{ number: '', nodes: [] }] : []);
  return <div className="m-approval">{compare && supplier.pendingInformation && supplier.status === '变更中' && <ChangeComparison ordinaryDetail before={supplier} after={supplier.pendingInformation} onPreview={onPreview} />}{showSupplier && <Row label="供应商名称">{supplier.name}</Row>}<Section title="当前审批进度" collapsible={false}><Row label="审批类型">{supplier.currentApprovalType || type}</Row><Row label="审批单号">{populated ? supplier.approvalNumber || number : ''}</Row><ApprovalTimeline nodes={currentNodes} /></Section>{actions}<Section title="审批历史" collapsible={false}><ApprovalHistory records={records} onPreview={onPreview} compare={compare} /></Section></div>;
}
