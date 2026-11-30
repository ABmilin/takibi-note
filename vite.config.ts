import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// 本番ビルドのときだけ Content-Security-Policy を埋め込む。
// 開発サーバーはホットリロード用の通信があるので入れない。
// 「自分のサイト以外からは何も読み込まない・送らない」設定。
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  // 本物の天気（設定でオンにした人だけ）のために、Open-Meteo の天気のアドレスにだけ通信を許可する
  "connect-src 'self' https://api.open-meteo.com",
  "worker-src 'self'",
  "manifest-src 'self'",
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ')

function cspPlugin(): Plugin {
  return {
    name: 'inject-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        '<!--CSP-->',
        `<meta http-equiv="Content-Security-Policy" content="${CSP}" />`,
      )
    },
  }
}

export default defineConfig({
  // GitHub Pages の /リポジトリ名/ 配下でも動くように相対パスにする
  base: './',
  plugins: [react(), cspPlugin()],
  build: {
    target: 'es2022',
    sourcemap: false,
    // 使っている部品（React など）のライセンスの一覧を、公開するファイルに一緒に入れる
    license: { fileName: 'licenses.md' },
  },
})
