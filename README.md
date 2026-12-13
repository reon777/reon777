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
更新PRを作成する設定で、自動マージは設定していない。`.nvmrc` のNode.jsバージョンは別途更新する。
GitHub の Dependabot alerts / Secret scanning の有効化はリポジトリ設定で別途行う。

`hexo-toc` は使用せず、Icarus の目次ウィジェットを利用する。
既存記事の `<!-- toc -->` は `scripts/inline-toc.js` で Hexo 標準の目次に変換するため、記事本文の変更は不要。
Icarus 7 への更新に合わせて `_config.icarus.yml` を移行済み。

`package.json` の overrides は、Stylus とその glob 依存を修正版に揃えるためのもの。
上流の `hexo-renderer-stylus` が修正版に対応したら、overrides の削除を検討する。
更新後はビルドに加え、CSS、PC・スマホの目次、検索、画像拡大を確認する。

Cloudflare Pages の `NODE_VERSION` も `.nvmrc` と同じ値に更新する。
リポジトリ内の設定変更だけでは、管理画面で設定済みの環境変数は変更されない。

### 独自 CSS

見出しなどの独自 CSS は `source/css/custom.css` を編集する。  
`scripts/custom-css.js` で全ページに読み込む。

### 広告

AdSense の head script は `scripts/adsense.js` で挿入する。
