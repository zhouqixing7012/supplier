import React from 'react';
import { Field } from './index.js';

export function QuoteRateField({ value, onChange }) {
  return <div className="m-quote-rate">
    <Field label="税率（%）" layout="inline" inputMode="decimal" value={value} onChange={onChange} />
  </div>;
}
