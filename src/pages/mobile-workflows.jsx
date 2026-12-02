import { focusFormError } from '../components/mobile/validation.js';
export { RatingWorkspace, RatingEditor } from '../components/mobile/rating-workspace.jsx';
import { bankApplicationFields, bankApplicationRequired } from './bank-application.js';
import { Actions, AppliedFilters, AttachmentLink, BusinessCard, BusinessCardBody, DateRange, Empty, FilterButton, FullscreenPanel, QueryList, Row, Section, UploadField } from '../components/mobile/index.js';
import { useBackLayer } from './mobile-interaction.jsx';
import React, { useEffect, useState } from 'react';
import { Field, FilterField } from './mobile-ui.jsx';
import { queryRatingOperations } from '../api/mobile/mock-management.js';
import { useDirtyForm, attachmentName } from './mobile-interaction.jsx';

export { initialRatings, ratingDetailDemo } from '../api/mobile/mock-management.js';
const time = () => new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai' });
const emptyRatingFilters = { start: '', end: '', names: '' };

export function RatingOperations({ historical, queryRecords = queryRatingOperations }) {
  const [filterOpen, setFilterOpen] = useState(false);
  const [data, setData] = useState(emptyRatingFilters);
  const [applied, setApplied] = useState(emptyRatingFilters);
  const [dateError, setDateError] = useState('');
  const visible = queryRecords(applied);
  const filterCount = historical ? 0 : Object.values(applied).filter(value => value.trim()).length;
  useBackLayer(filterOpen, () => setFilterOpen(false));
  const apply = () => { if (data.start && data.end && data.start > data.end) return setDateError('结束日期不能早于开始日期'); setApplied({ ...data }); setFilterOpen(false); };
  const exportRows = () => {
    const safe = v => '"' + (/^[=+@-]/.test(String(v)) ? "'" : '') + String(v).replaceAll('"', '""') + '"';
    const fields = ['id', 'name', 'type', 'content', 'person', 'department', 'date', 'created'];
    const header = ['主键', '供应商名称', '合作类型', '合作内容', '业务线联系人', '所属部门', '合作时间', '创建时间'];
    const csv = '\uFEFF' + [header, ...visible.map(x => fields.map(k => x[k]))].map(r => r.map(safe).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); const a = document.createElement('a'); a.href = url; a.download = '评分查询-演示数据.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <>
    <QueryList records={visible} queryKey={JSON.stringify(applied)} enabled={!historical} header={
      <div className="m-filter-summary">
        <FilterButton label="筛选评分运维" active={filterCount > 0}
          onClick={() => { setData({ ...applied }); setDateError(''); setFilterOpen(true); }} />
        {historical && <button onClick={exportRows}>导出当前记录</button>}
      </div>
    }>
      {records => <>
        <AppliedFilters count={filterCount} onClear={() => setApplied(emptyRatingFilters)} />
        <p className="m-input-note" role="status">共 {visible.length} 条；创建时间：{applied.start || '不限'} 至 {applied.end || '不限'}；排除评分人：{applied.names.trim() || '无'}</p>
        <div className="m-record-actions"><button disabled>批量发起评分</button></div>
        <div className="m-rating-list">{records.length ? records.map(x => <BusinessCard className="m-rating-card" key={x.id}><h3>{x.name}</h3><BusinessCardBody>{[['主键', x.id], ['合作类型', x.type], ['合作内容', x.content], ['业务线联系人', x.person], ['所属部门', x.department], ['合作时间', x.date], ['创建时间', x.created]].map(([label, value]) => <Row label={label} compact key={label}>{value || '—'}</Row>)}</BusinessCardBody></BusinessCard>) : <Empty search={!!applied.start || !!applied.end || !!applied.names.trim()} text="暂无匹配记录" />}</div>
      </>}
    </QueryList>
    {filterOpen && <FullscreenPanel title="筛选评分运维" onBack={() => setFilterOpen(false)}><div className="m-filter-view"><DateRange label="创建时间" value={[data.start, data.end]} endError={dateError}
    onChange={([start, end]) => { setData({ ...data, start, end }); setDateError(''); }} /><FilterField label="排除评分人" value={data.names} multiline placeholder={'输入排除评分人，每行一项或用“#”分隔'} onChange={names => setData({ ...data, names: names.replaceAll('#', '\n') })} /><p className="m-input-note">日期按记录创建时间查询，结束日期包含当日；名单按评分人姓名排除。</p><Actions flat items={[{ label: '重置', muted: true, onClick: () => { setData(emptyRatingFilters); setDateError(''); } }, { label: '应用筛选', onClick: apply }]} /></div></FullscreenPanel>}
  </>;
}

export function BankApplicationForm({ notify, savedApplication, onComplete }) {
  const [data, setData] = useState(savedApplication || { bank: '', code: '', branch: '', country: '', province: '', city: '', explanation: '', attachment: '' });
  const [submitted, setSubmitted] = useState(!!savedApplication);
  const guard = useDirtyForm(data, !submitted);
  const [errors, setErrors] = useState({});
  const change = (key, value) => { setData({ ...data, [key]: value }); setErrors(old => ({ ...old, [key]: undefined })); notify(''); };
  if (submitted) return <Section title="银行信息申请"><p className="m-form-result" role="status">申请信息已暂存</p><Row label="银行名称">{data.bank}</Row><Row label="开户行(分行)名称">{data.branch}</Row>{[["code", "银行编码"], ["country", "国家/地区"], ["province", "开户行省"], ["city", "开户行市"], ["explanation", "申请说明"], ["attachment", "附件"]].map(([key, label]) => <Row key={key} label={label}>{key === 'attachment' && data[key] ? <AttachmentLink value={data[key]} /> : attachmentName(data[key]) || "—"}</Row>)}</Section>;
  return <><Section title="申请信息"><Row label="申请人员">陈才慧</Row><Row label="人员部门">集团总部.ERP部.平台技术部</Row><Row label="申请日期">{time().slice(0, 10)}</Row></Section><Section title="银行信息" className="m-supplier-form-fields">{bankApplicationFields.map(({ key, label, maxLength, options, placeholder, multiline }) =>
    <Field key={key} error={errors[key]} label={label} required maxLength={maxLength} options={options}
      placeholder={placeholder} multiline={multiline} value={data[key]} onChange={value => change(key, value)} />)}<UploadField variant="file-photo" label="附件" value={data.attachment} onChange={v => change('attachment', v)} /></Section><Actions items={[{ label: '提交', onClick: () => { const next = {}; for (const field of bankApplicationFields) if (!data[field.key]?.trim()) next[field.key] = bankApplicationRequired(field); setErrors(next); if (Object.keys(next).length) { notify(Object.values(next)[0], false); return focusFormError(); } guard.accept(); onComplete?.(data); setSubmitted(true); window.scrollTo(0, 0); } }]} /></>;
}




