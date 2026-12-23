import { useEffect } from 'react';
import { SITE_NAME } from '../config/project';

/** 每頁各有自己的分頁標題，螢幕報讀與瀏覽記錄才分得出頁面（WCAG 2.4.2） */
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title}｜${SITE_NAME}`;
    return () => {
      document.title = SITE_NAME;
    };
  }, [title]);
}
