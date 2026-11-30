import React from 'react';
import { Actions, Field, FullscreenPanel, MultiAttachmentField, Row, Section } from './index.js';

// 明细编辑 UI 只接收草稿、字段描述、状态和回调；业务流程由页面 Controller 管理。
export function PricingLineEditor({
  draft, quote, summaryFields, editFields, calculationError, saving,
  onBack, onChange, onSave, onPreview, children,
}) {
  return <FullscreenPanel className="m-pricing-editor" title={quote ? '编辑报价明细' : '编辑价税明细'} onBack={onBack}>
    <Section title={quote ? draft.material : draft.name} collapsible={false}>
      {summaryFields.map(([key, label]) => <Row key={key} label={label}>{draft[key] || '—'}</Row>)}
    </Section>
    <Section title={quote ? '报价信息' : '价税信息'} className="m-supplier-form-fields" collapsible={false}>
      {editFields.map(([key, label]) => <Field key={key} label={label} required inputMode="decimal" value={draft[key]} onChange={value => onChange(key, value)} />)}
      {calculationError && <p className="m-field-error" role="alert">{calculationError}</p>}
      {quote && <>
        <MultiAttachmentField label="报价附件" value={draft.attachment} onChange={attachment => onChange('attachment', attachment)} onPreview={onPreview} />
        <Field label="报价说明" multiline value={draft.note} onChange={note => onChange('note', note)} />
      </>}
    </Section>
    {children}
    <Actions items={[{ label: '确定', disabled: saving, onClick: onSave }]} />
  </FullscreenPanel>;
}
