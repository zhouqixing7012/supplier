import test from 'node:test';
import assert from 'node:assert/strict';
import * as supplierDomain from '../src/domain/mobile-supplier-domain.js';
import * as supplierRatingDomain from '../src/domain/supplier-rating.js';
import * as pageSupplierRules from '../src/pages/mobile-rules.js';
import { supplierTypes as pageSupplierTypes } from '../src/pages/mobile-data.js';
import { mockSupplierUser } from '../src/pages/mock-supplier-access.js';

const { canChangeSupplier, canEditRating, canRateSupplier, canReinviteSupplier, canDeleteSupplier, isRatingOwner, supplierListActions } = supplierDomain;

test('评分合作类型与维度定义集中在共享领域模块', () => {
  assert.deepEqual(supplierRatingDomain.ratingTypes, ['技术服务', '电子产品']);
  assert.deepEqual(supplierRatingDomain.dimensionsFor('技术服务'), ['人员/服务质量', '供货/服务及时性', '产品质量', '服务体验', '诚信/合规']);
  assert.deepEqual(supplierRatingDomain.dimensionsFor('电子产品'), ['产品外观、质量', '售后质量（退换货及维护等）', '供货/服务及时性', '服务体验', '诚信/合规']);
  assert.deepEqual(supplierRatingDomain.dimensionsFor('未知类型'), supplierRatingDomain.dimensionsFor('技术服务'));
});

test('评分归属按工号优先，兼容没有工号的历史记录', () => {
  assert.equal(isRatingOwner({ person: mockSupplierUser.name, personCode: 'OTHER-CODE' }, mockSupplierUser), false);
  assert.equal(isRatingOwner({ person: '改名后的评分人', personCode: mockSupplierUser.userCode }, mockSupplierUser), true);
  assert.equal(isRatingOwner({ person: mockSupplierUser.name }, mockSupplierUser), true);
  assert.equal(isRatingOwner({ person: '其他人' }, mockSupplierUser), false);
  assert.equal(isRatingOwner(null, mockSupplierUser), false);
});

test('页面兼容出口与领域规则保持同一实现，供应商类型枚举不分叉', () => {
  assert.deepEqual(pageSupplierRules.supplierTypes, supplierDomain.supplierTypes);
  assert.deepEqual(pageSupplierTypes, supplierDomain.supplierTypes);
  for (const [name, value] of Object.entries(supplierDomain)) assert.equal(pageSupplierRules[name], value);
});
const states = ['草稿', '邀请中', '注册中', '审批中', '注册驳回', '变更中', '已审批'];

test('评分在七种状态中仅支持变更中、已审批，拉黑不额外扩大限制', () => {
  for (const blacklisted of [false, true]) assert.deepEqual(states.filter(status => canRateSupplier({status, blacklisted})), ['变更中', '已审批']);
});
test('已评分记录仅允许当前评分人修改，优先按工号校验并兼容旧记录', () => {
  const own = { status: '已评分', person: mockSupplierUser.name, personCode: mockSupplierUser.userCode };
  assert.equal(canEditRating(own, mockSupplierUser), true);
  assert.equal(canEditRating({ ...own, personCode: 'OTHER-CODE' }, mockSupplierUser), false);
  assert.equal(canEditRating({ ...own, person: '李雨思', personCode: 'OTHER-CODE' }, mockSupplierUser), false);
  assert.equal(canEditRating({ ...own, status: '未评分' }, mockSupplierUser), false);
  assert.equal(canEditRating(own, null), false);
  assert.equal(canEditRating({ status: '已评分', person: mockSupplierUser.name }, mockSupplierUser), true);
  assert.equal(canEditRating({ status: '已评分', person: '李雨思' }, mockSupplierUser), false);
});

test('变更操作同时要求已审批、未拉黑，兼容两种拉黑字段', () => {
  assert.deepEqual(states.filter(status => canChangeSupplier({status})), ['已审批']);
  for (const flags of [{blacklisted:true},{blackFlag:1},{blackFlag:'1'}]) for (const status of states) assert.equal(canChangeSupplier({status,...flags}),false);
});
test('两个列表删除范围独立，重新邀请仅支持草稿及邀请中', () => {
  assert.deepEqual(states.filter(status => canDeleteSupplier({status})), ['草稿','注册驳回']);
  assert.deepEqual(states.filter(status => canDeleteSupplier({status},true)), ['草稿','邀请中','注册中','注册驳回']);
  assert.deepEqual(states.filter(status => canReinviteSupplier({status})), ['草稿','邀请中']);
});

test('供应商查询全部状态可查看审批，修改草稿、重邀和单删属于我的邀请', () => {
  for (const status of states) {
    const action = supplierListActions({ status, inviter: '本人' }, { inviter: '本人' });
    assert.equal(action.detail, true);
    assert.equal(action.approval, true);
    for (const key of ['editDraft', 'reinvite', 'delete', 'editAll']) assert.equal(action[key], false);
  }
});
test('我的邀请按归属及状态开放操作，已审批可分配权限', () => {
  for (const status of states) {
    assert(Object.values(supplierListActions({ status, inviter: '他人' }, { mine: true, inviter: '本人' })).every(value => !value));
    const own = supplierListActions({ status, inviter: '本人' }, { mine: true, inviter: '本人' });
    assert.equal(own.permissions, status === '已审批');
    assert.equal(own.reinvite, ['草稿', '邀请中'].includes(status));
    assert.equal(own.editDraft, status === '草稿');
    assert.equal(own.score, false);
  }
});
test('已合作与拉黑记录分别执行删除和变更限制', () => {
  assert.equal(supplierListActions({status:'草稿',inviter:'本人',hasCooperation:true},{mine:true,inviter:'本人'}).delete,false);
  const action = supplierListActions({status:'已审批',inviter:'本人',blacklisted:true},{mine:true,inviter:'本人'});
  for (const key of ['editAll','bank','permissions','inviter']) assert.equal(action[key], false);
});
