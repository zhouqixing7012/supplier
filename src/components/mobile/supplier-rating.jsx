import React from 'react';
import { BusinessCard, BusinessCardBody, CardActions, Empty, Row } from './index.js';
import './supplier-rating.css';

export function RatingList({ entries = [], onOpen, onEdit, canEditRecord = () => false }) {
  return <div className="m-rating-list">{entries.length ? entries.map(record => <BusinessCard className="m-rating-card" key={record.id}><h3>{record.name}</h3><BusinessCardBody>{[['记录编号', record.id], ['供应商名称', record.name], ['合作类型', record.type], ['合作内容', record.content], ['业务线联系人', record.person], ['所属部门', record.department], ['合作时间', record.date], ['评分时间', record.rated], ['评分', record.score]].map(([label, value]) => <Row compact key={label} label={label}>{value}</Row>)}{onOpen && <CardActions>{record.status === '未评分' ? <button onClick={() => onEdit(record)}>评分</button> : <><button onClick={() => onOpen(record)}>评分详情</button>{canEditRecord(record) && <button onClick={() => onEdit(record)}>修改评分</button>}</>}</CardActions>}</BusinessCardBody></BusinessCard>) : <Empty />}</div>;
}
