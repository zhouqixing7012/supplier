import React from 'react';
import { BusinessCard, BusinessCardBody, CardActions, Row } from './index.js';
import { ChangeTag } from './supplier-primitives.jsx';

export function PermissionCard({ data, onEdit, onDelete }) {
  return <BusinessCard className="m-permission-card" change={data.change}><div className="m-record-heading"><h3>{data.group || '供应商权限'}</h3><ChangeTag value={data.change} /></div><BusinessCardBody><Row compact label="权限分类">{data.category}</Row><Row compact label="备注">{data.note}</Row>{(onEdit || onDelete) && <CardActions>{onEdit && <button type="button" onClick={onEdit}>修改</button>}{onDelete && <button className="m-action-danger" onClick={onDelete}>删除</button>}</CardActions>}</BusinessCardBody></BusinessCard>;
}
