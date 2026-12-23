/** 用 tests/fixtures/ 的測試資料開啟開發伺服器（題庫還沒寫完時，仍能操作所有功能） */
import { createServer } from 'vite';

process.env.CONTENT_SOURCE = 'fixtures';
const server = await createServer({ server: { port: 25175, strictPort: true } });
await server.listen();
server.printUrls();
