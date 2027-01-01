# Harnavel Static

**AI エージェントと静的サイトを作り、Cloudflare Workers で無料で配信する。**

Harnavel Static は、Astro と React で静的サイトを作るためのテンプレートです。Laravel アプリ用のテンプレート [Harnavel](https://github.com/lefmarna/harnavel) から、自動検査やデプロイなど、静的サイトにも役立つ仕組みを取り出しました。作者個人の開発基盤として随時更新しているため、互換性や安定性は保証しません。

ログインやデータベースが必要なアプリには、Harnavel を使ってください。

## 特徴

- **軽いページを配信できます。** ページはビルド時に HTML になります。ブラウザに JavaScript を送るのは、操作が必要な React の部品を置いたページだけです。
- **AI エージェントの誤りを自動で見つけます。** エージェントが作業を終えるときとコミットするときに検査が動き、失敗するとエージェントに直させます。
- **検査したビルドをそのまま公開します。** `main` にマージすると、GitHub Actions が検査を通ったビルドを Cloudflare Workers にデプロイします。

## 技術構成

| 役割                                           | 使うもの                                   |
| ---------------------------------------------- | ------------------------------------------ |
| ページ                                         | Astro 7                                    |
| 操作のある部品                                 | React 19                                   |
| スタイル                                       | Tailwind CSS v4                            |
| Lint、フォーマット、単体テスト、コミットフック | Vite+（`vp`）                              |
| ブラウザでの動作確認                           | Playwright                                 |
| デプロイ                                       | Cloudflare Workers、Cloudflare CLI（`cf`） |

## 新しいサイトを作る

### 前提

- [mise](https://mise.jdx.dev/) と [GitHub CLI](https://cli.github.com/)（`gh`）を使えること
- 公開に使うドメインを Cloudflare で管理していること

### 1. ローカルで動かす

GitHub の「Use this template」ではなく、`git clone` で作ります。履歴を共有しておくと、テンプレートの更新をあとから取り込めます。

```bash
git clone -o template https://github.com/lefmarna/harnavel-static.git my-site
cd my-site
mise trust
mise run setup
mise exec -- pnpm dev
```

表示された URL を開き、ボタンを押して回数が増えれば成功です。

### 2. サイトに合わせて書き換える

| ファイル                                         | 書き換える内容                                               |
| ------------------------------------------------ | ------------------------------------------------------------ |
| `src/site.ts`                                    | URL、サイト名、説明                                          |
| `cloudflare.config.ts`                           | `name`（Worker の名前）と `domains`（公開するドメイン）      |
| `src/pages/index.astro`                          | トップページ                                                 |
| `src/components/counter.tsx`、`counter.test.tsx` | 見本の部品です。不要になったら消します                       |
| `e2e/smoke.spec.ts`                              | 見本の部品を使っている確認を、サイトの主な操作に置き換えます |
| `public/favicon.svg`                             | アイコン                                                     |
| `README.md`                                      | サイトの説明                                                 |

書き換えたら、すべての検査を実行します。

```bash
mise exec -- pnpm verify
```

### 3. 公開する

1. Cloudflare のダッシュボードで API トークンを作ります。権限は「Edit Cloudflare Workers」を選び、対象を公開に使うアカウントとドメインだけに絞ります。
2. GitHub にリポジトリを作り、シークレットにトークンとアカウント ID を登録します。`gh secret set` は値の入力を求めるので、トークンはコマンドに直接書かないでください。

   ```bash
   gh repo create my-site --private --source . --remote origin
   gh secret set CLOUDFLARE_API_TOKEN
   gh secret set CLOUDFLARE_ACCOUNT_ID
   ```

3. 変更をコミットし、`main` をプッシュします。

   ```bash
   git push -u origin main
   ```

GitHub Actions の `delivery` が成功し、`domains` に書いたドメインでサイトが開けば完了です。

`domains` が `example.com` のままだと、デプロイは失敗します。自分のドメインに書き換えてから、もう一度プッシュしてください。

## 開発で使うコマンド

`mise` をシェルで有効にしていない場合は、先頭に `mise exec --` を付けます。

| コマンド                             | 内容                                                                                             |
| ------------------------------------ | ------------------------------------------------------------------------------------------------ |
| `pnpm dev`                           | 開発サーバーを起動します                                                                         |
| `pnpm fix`                           | Lint で直せる問題とフォーマットを直します                                                        |
| `pnpm verify`                        | フォーマット、Lint、型、未使用ファイル、単体テスト、ビルド、ブラウザでの動作をまとめて確かめます |
| `pnpm build` のあとに `pnpm preview` | ビルド結果を確認します                                                                           |

CSP（読み込めるスクリプトやスタイルを制限する仕組み）は、開発サーバーでは働きません。表示が本番と違うときは、ビルド結果で確かめてください。

## テンプレートの更新を取り込む

```bash
git pull --no-rebase template main
```

衝突したときの直し方は [docs/template-sync.md](docs/template-sync.md) にあります。取り込んだら `pnpm verify` を実行します。

## ドキュメント

- [AGENTS.md](AGENTS.md): AI エージェント向けのルール
- [docs/testing-as-spec.md](docs/testing-as-spec.md): テストの役割分担
- [docs/template-sync.md](docs/template-sync.md): テンプレートの更新を取り込む手順
- [docs/adr/README.md](docs/adr/README.md): 設計判断の記録

## ライセンス

[MIT License](LICENSE)
