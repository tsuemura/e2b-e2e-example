# TodoMVCをE2Bで探索した完成例

ハンズオンで行う、E2Bの起動・TodoMVCの起動・AIの認証・e2e設定・探索・結果回収をまとめたコードです。アプリには自作コードではなく、[TodoMVCのVue版](https://github.com/tastejs/todomvc/tree/ff43b02e59dfa604386bb382034b2cd07c2bcd8a/examples/vue)を使います。

- `build-template.mts`：TodoMVC・Bun・e2e・Chromium入りのテンプレートを作成
- `start.mts` / `sandbox.mts`：E2Bの起動と同じ環境への再接続
- `login.mts`：Codexのインストールとデバイスコード認証
- `app.mts`：TodoMVCの起動とHTTP応答確認
- `e2e.config.ts` / `configure.mts`：Codexを使うe2e設定と転送
- `explore.mts` / `collect.mts` / `stop.mts`：探索、結果回収、E2Bの終了

## 完成例を再実行する

Bun 1.4.3以降が必要です（検証は1.4.5）。リポジトリのルートで依存関係をインストールし、`handson/` に移動します。

```bash
bun install --frozen-lockfile
cd handson
git clone --depth 1 https://github.com/tastejs/todomvc.git
git -C todomvc fetch --depth 1 origin ff43b02e59dfa604386bb382034b2cd07c2bcd8a
git -C todomvc checkout --detach ff43b02e59dfa604386bb382034b2cd07c2bcd8a
```

`handson/.env` に `E2B_API_KEY` を設定します。

```bash
bun run build-template.mts
```

同じディレクトリで、各コマンドの結果を確認しながら順に実行します。

```bash
bun run start.mts
bun run login.mts
bun run app.mts
bun run configure.mts
bun run explore.mts
bun run collect.mts
bun run stop.mts
```

`login.mts` で表示されたURLを開き、コードを入力します。`Logged in using ChatGPT` が表示されたら次へ進みます。`app.mts` は `200` と `true` を表示します。

`.sandbox-id` に保存したIDで各スクリプトが同じ環境へ接続します。探索の終了コードが1でも、結果回収と終了のコマンドを実行してください。途中で作業をやめる場合も `stop.mts` を実行します。サンドボックスの有効期限は起動から30分です。

従来の一括実行例 `run-explore.mts` とGateway用設定も参考として残しています。

## 検証

2026年12月20日にBun 1.4.5のみのE2B環境でTodoMVCのビルドと起動（HTTP 200）を確認しました。Codexのデバイスコード認証からTodoMVCの探索・結果回収・サンドボックス終了まで確認しました。探索は3ステップ・2分50秒で完了し、データ保持に関する指摘2件により終了コード1でした。指摘の独立した再現確認は行っていません。Gatewayでの探索完了は、利用アカウントのカード登録条件が未充足のため未確認です。

2026年12月22日に、ファイルごとに実行する手順でE2Bの起動、別プロセスからの再接続、TodoMVCのHTTP応答、ACPのインストールと設定転送、E2Bの終了を確認しました。ファイル分割後のデバイス認証とAI探索の再実行は行っていません。
