# E2B内のe2eから公開Webアプリを探索する

記事のハンズオンで作成するコードの完成例です。e2e・Codex・ChromiumをE2B内で実行し、外部の公開TodoMVCを探索します。

```text
手元：E2Bを操作するSDK
  ↓
E2B：e2e explore → Codex → Chromium
                            ↓
外部：公開TodoMVC
```

## 実行する

Bun 1.4.3以降、E2B APIキー、Codexを利用できるChatGPTアカウントが必要です。リポジトリのルートで `bun install --frozen-lockfile` を実行してから、このディレクトリへ移動します。

`.env.example` を `.env` へコピーし、E2B APIキーを入力します。

```bash
bun run build-template.mts
bun run start.mts
bun run login.mts
bun run configure.mts
bun run explore.mts
bun run collect.mts
bun run stop.mts
```

ChatGPTのセキュリティ設定でデバイスコード認証を有効にしてください。`login.mts` がE2B内でログインを開始します。表示されたURLを開き、コードを入力します。`Logged in using ChatGPT` が成功の目印です。

探索の終了コード1は不具合の指摘でも返ります。結果回収と終了まで実行してください。サンドボックスは起動から30分で終了します。`collect.mts` が表示したディレクトリの `result.tgz` を展開すると、レポートを読めます。

`e2e.config.ts` の `app.url` を変更すれば、別のプレビュー環境やステージング環境も対象にできます。URLはE2Bからアクセス可能である必要があります。手元の `localhost` は利用できません。

## 検証範囲

外部アプリ向けに変更した構成です。ChatGPT認証を含む探索の通し実行は、この構成ではまだ行っていません。過去の `handson/` はアプリもE2B内で起動する構成、`official-integration/` はe2eを手元で動かす構成です。
