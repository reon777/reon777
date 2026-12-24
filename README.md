# 概要

reon777 の個人ブログ（静的サイト）  
https://reon777.com

Repository: https://github.com/reon777/reon777

## 利用技術

| Key | Value |
| :-- | :-- |
| フレームワーク | Hexo 8 |
| テーマ | Icarus（npm package） |
| Hosting | Cloudflare Pages |
| Repository | GitHub |
| ドメイン | Route53 at AWS |
| Node.js | 26.15.0 |

## 開発

```bash
npm run server
```

## CI

GitHub Actions で `npm run build` を実行する。
Cloudflare Pages と同じ Node.js 26.15.0 を使う。

## 初期設定

```bash
nvm install
npm install
```

### 新しい記事を作成

```bash
npx hexo new "AndroidBeaconCrash"
```

### キャッシュを削除

```bash
npm run clean
npm run build
```

### デプロイ

Cloudflare Pages でホスティングする。
GitHub の `master` に push するとデプロイされる構成にする。

Cloudflare Pages の設定:

| Key | Value |
| :-- | :-- |
| Repository | `reon777/reon777` |
| Branch | `master` |
| Framework preset | Hexo |
| Build command | `npm run build` |
| Build output directory | `public` |
| Environment variables | `NODE_VERSION=26.15.0`, `TZ=Asia/Tokyo` |

検証済みのLTS版に揃えるため、Cloudflare Pages では `NODE_VERSION=26.15.0` でビルドする。

### テーマ設定

Icarus は `themes/icarus` に vendoring せず、`hexo-theme-icarus` npm package を使う。
テーマ設定は `_config.icarus.yml` に置く。

### テーマを最新化する

```bash
npm install hexo-theme-icarus@latest
npm run build
```

### 依存関係のセキュリティ更新

`npm audit` で既知の脆弱性を確認する。CI は High 以上の指摘で失敗する。
Dependabot は npm を毎週、GitHub Actions を毎月チェックする設定。
公開から3日たっていない版は待つ。脆弱性の修正は待たない。
npm の patch と minor の更新は、CI の `build` が通れば自動でマージされ、そのまま公開される。major、0.x の minor、GitHub Actions の更新、コミットを足した PR は手動でマージする。
自動マージには、リポジトリ設定の「Allow auto-merge」と、`master` のブランチ保護で `build` を必須にする設定が要る。
`.nvmrc` のNode.jsバージョンは別途更新する。
GitHub の Dependabot alerts / Secret scanning の有効化はリポジトリ設定で別途行う。

`hexo-toc` は使用せず、Icarus の目次ウィジェットを利用する。
既存記事の `<!-- toc -->` は `scripts/inline-toc.js` で Hexo 標準の目次に変換するため、記事本文の変更は不要。
Icarus 7 への更新に合わせて `_config.icarus.yml` を移行済み。

`package.json` の overrides は、Stylus とその glob 依存を修正版に揃えるためのもの。
上流の `hexo-renderer-stylus` が修正版に対応したら、overrides の削除を検討する。
更新後はビルドに加え、CSS、PC・スマホの目次、検索、画像拡大を確認する。

Cloudflare Pages の `NODE_VERSION` も `.nvmrc` と同じ値に更新する。
リポジトリ内の設定変更だけでは、管理画面で設定済みの環境変数は変更されない。

### 配信時のセキュリティヘッダー

`npm run build` は `deployment/_headers` のハッシュ欄を展開して `public/_headers` に出力し、Cloudflare Pages が配信時に適用する。
`deployment/csp-script-hashes.json` は確認済みインラインスクリプトのSHA-256許可リスト。HTML内のスクリプトを自動で全許可しない。
テーマや設定の更新時は生成HTML内の変更を確認し、必要なスクリプト本文（タグを除き、空白を保持、改行はブラウザー同様LF）からハッシュを再計算してPRで更新する。
ハッシュはReport-Onlyの `script-src` にだけ追加する。イベント属性や `javascript:` URL、外部通信の許可は別途検証が必要で、強制適用の準備完了を意味しない。
ヘッダー生成はCloudflareの1行2000バイト以内であることを検査し、上限超過時はビルドを失敗させる。
HSTS は1日（86400秒）のみで、サブドメインや preload は対象外。
`frame-ancestors 'self'` と `X-Frame-Options: SAMEORIGIN` は、他サイトからこのブログを iframe に埋め込むことを制限する。ブログ内の広告や動画 iframe の読み込みは制限しない。

`object-src 'none'` と `base-uri 'self'` は強制適用し、不要な埋め込みオブジェクトと外部への基準URL変更を制限する。生成HTMLに object/embed/base 要素がないことを確認済み。

スクリプト・スタイル・通信先など、その他のリソース読み込みの CSP は Report-Only の検証用で、通信をブロックしない。MathJax 4.1.3 の blob Worker と、テーマのアニメーション失敗時の再表示ハンドラー（完全一致のSHA-256ハッシュ）を許可候補に含める。任意のインラインJavaScriptを許可する設定ではない。
レポート収集サービスは設けていないため、自動収集・通知は行わない。ブラウザーの開発者ツールで Report-Only 違反を確認し、インラインスクリプトや広告・解析・Twitter 等の実際の通信を調査してから強制適用を検討する。
許可リストは検証開始時の候補であり、安全性を確認済みの送信先一覧ではない。

実際の違反を確認するには、対象ページを `?csp-debug=1` 付きで開き、開発者ツールのConsoleで `[CSP report-only]` を絞り込む。
診断はこのURLでのみ有効となり、違反ディレクティブ、送信先・発生元のオリジン（HTTP以外はスキームのみ）、発生元の行番号を重複排除して出力する。URLパス・クエリ・拡張機能ID・スクリプト本文は記録せず、レポートを外部送信しない。
通常URLではイベント監視もログ出力も行わない。診断JS自体は早期の違反を捕捉するため各ページで読み込む。

### 独自 CSS

見出しなどの独自 CSS は `source/css/custom.css` を編集する。  
`scripts/custom-css.js` で全ページに読み込む。

### 広告

AdSense の head script は `scripts/adsense.js` で挿入する。
