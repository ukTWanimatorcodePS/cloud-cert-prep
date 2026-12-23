/**
 * 講義與題庫檔案的實際位置。
 * 單元測試與 E2E 不讀這裡：vite.config.ts 會把 `#content-files` 換成 tests/fixtures/content/files.ts，
 * 其他對話寫到一半的內容才不會影響測試結果。
 * 題庫以純文字載入、執行時才解析：某個檔案寫到一半或格式錯誤時，只會少掉那個檔案，網站照常運作。
 */
export const lessonFiles = import.meta.glob<string>('./lessons/*/*.md', { query: '?raw', import: 'default' });
export const questionFiles = import.meta.glob<string>('./questions/*/*.json', { query: '?raw', import: 'default', eager: true });
