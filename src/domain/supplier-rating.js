// Shared supplier rating definitions used by mobile and PC experiences.
export const ratingTypes = ['技术服务', '电子产品'];

export const dimensionsFor = type => type === '电子产品'
  ? ['产品外观、质量', '售后质量（退换货及维护等）', '供货/服务及时性', '服务体验', '诚信/合规']
  : ['人员/服务质量', '供货/服务及时性', '产品质量', '服务体验', '诚信/合规'];
