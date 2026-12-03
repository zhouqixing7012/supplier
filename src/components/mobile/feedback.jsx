import React from 'react';
import emptyWarningUrl from '../../assets/mobile/empty-warning.svg';
import emptyClipUrl from '../../assets/mobile/empty-clip.svg';
import emptyDotsUrl from '../../assets/mobile/empty-dots.svg';
import emptyDecorationUrl from '../../assets/mobile/empty-decoration.svg';
import emptyDetailUrl from '../../assets/mobile/empty-detail.png';
import emptyApplicationUrl from '../../assets/mobile/empty-application.webp';

export function StatusBadge({ children, tone = 'neutral', label }) {
  return <span className="m-status" data-tone={tone} aria-label={label}>{children}</span>;
}

// 搜索与业务空态插画已内联打包，避免首次进入无数据态时产生并发图片请求。
function SearchEmptyArt({ search = false }) {
  return <span className={search ? "m-search-empty-art" : "m-search-empty-art m-record-empty-art"} aria-hidden="true"><span className="m-empty-art-group"><span className="m-empty-art-board" /><span className="m-empty-art-mask"><span /></span>{search && <img className="m-empty-art-warning" src={emptyWarningUrl} alt="" />}<img className="m-empty-art-clip" src={emptyClipUrl} alt="" />{search && <><span className="m-empty-art-bar" /><img className="m-empty-art-dots" src={emptyDotsUrl} alt="" /></>}<img className="m-empty-art-detail" src={emptyDetailUrl} width="34.909" height="46.545" alt="" /></span><span className="m-empty-art-decoration"><img src={emptyDecorationUrl} alt="" /></span></span>;
}

export function Empty({ text = '暂无数据', illustration = false, search = false, variant = 'bare' }) {
  return <div className={`m-empty m-empty-${variant} ${illustration ? 'm-empty-illustrated' : ''} ${search ? 'm-empty-search' : !illustration ? 'm-empty-neutral' : ''}`} role="status">{search || !illustration ? <span className="m-empty-art-frame"><SearchEmptyArt search={search} /></span> : illustration && <span className="m-empty-plate"><img src={emptyApplicationUrl} width="260" height="230" alt="" /></span>}<span>{text}</span></div>;
}
