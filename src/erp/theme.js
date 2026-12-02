// ERP 语义主题：业务组件通过 ConfigProvider 继承，页面不重复声明颜色。
const erpTheme = {
  token: {
    colorPrimary: '#145CFF', colorLink: '#145CFF', colorPrimaryActive: '#0D42D2',
    colorSuccess: '#14AE5C', colorWarning: '#F27D0C', colorError: '#EC221F',
    colorText: '#1D2126', colorTextSecondary: '#545B66', colorTextTertiary: '#848B99',
    colorBorder: '#D3D9E5', colorBorderSecondary: '#E2E6F0',
    colorBgLayout: '#F2F5FA', colorBgContainer: '#FFFFFF',
    motionDurationFast: '0.1s', motionDurationMid: '0.16s', motionDurationSlow: '0.22s',
    motionEaseOut: 'cubic-bezier(0.23, 1, 0.32, 1)',
    motionEaseInOut: 'cubic-bezier(0.65, 0, 0.35, 1)',
    fontSize: 14, fontFamily: 'var(--pc-font-family)',
  },
  components: {
    Table: {
      headerBg: '#E8EDF5',
      headerBorderRadius: 6,
      headerSortActiveBg: '#E2E6F0',
      headerSortHoverBg: '#E2E6F0',
      fixedHeaderSortActiveBg: '#E2E6F0',
      headerSplitColor: 'transparent',
      rowHoverBg: '#F5F8FF',
    },
  },
};
export default erpTheme;
