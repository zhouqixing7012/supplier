import React from 'react';
import { Button } from 'antd-pc';

const labels = { query: '查询', reset: '重置', export: '导出' };

export default function QueryActionButton({ action, children, className = '', ...props }) {
  return <Button {...props} type={action === 'query' ? 'primary' : 'default'} autoInsertSpace={false}
    className={`pc-query-action ${className}`.trim()} data-query-action={action}>
    {children ?? labels[action]}
  </Button>;
}
