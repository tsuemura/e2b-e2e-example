# TodoMVCをE2Bで探索した完成例

ハンズオンで行う、E2Bの起動・TodoMVCの起動・AIの認証・e2e設定・探索・結果回収をまとめたコードです。アプリには自作コードではなく、[TodoMVCのVue版](https://github.com/tastejs/todomvc/tree/ff43b02e59dfa604386bb382034b2cd07c2bcd8a/examples/vue)を使います。

- `build-template.mts`：TodoMVCをコピーし、Bun・e2e・ChromiumをインストールしてE2B内でビルド
- `e2e.gateway.config.ts`：APIキーを使う設定
- `e2e.codex.config.ts`：ChatGPTのデバイスコード認証を使う設定
- `run-explore.mts`：ハンズオンで行った処理をまとめて再実行する完成例

## 完成例を再実行する

Bun 1.4.3以降が必要です（検証は1.4.5）。リポジトリのルートで依存関係をインストールし、`handson/` に移動します。

```bash
bun install --frozen-lockfile
cd handson
git clone --depth 1 https://github.com/tastejs/todomvc.git
git -C todomvc fetch --depth 1 origin ff43b02e59dfa604386bb382034b2cd07c2bcd8a
git -C todomvc checkout --detach ff43b02e59dfa604386bb382034b2cd07c2bcd8a
```

`handson/.env` に `E2B_API_KEY` を設定します。Gatewayを使う場合だけ `AI_GATEWAY_API_KEY` と `E2E_MODEL` も設定します。

```bash
bun run build-template.mts
```

どちらか一方を実行します。

```bash
bun run run-explore.mts gateway
bun run run-explore.mts codex
```

Codexでは、実行時に表示されるURLでコードを入力します。認証ファイルを手元からコピーする処理はありません。

終了コードとアーカイブの保存先が表示され、サンドボックスが終了します。ログは `artifacts/console.log`、探索レポートは `artifacts/report/` に含まれます。

## 検証

2026年12月20日にBun 1.4.5のみのE2B環境でTodoMVCのビルドと起動（HTTP 200）を確認しました。Codexのデバイスコード認証からTodoMVCの探索・結果回収・サンドボックス終了まで確認しました。探索は3ステップ・2分50秒で完了し、データ保持に関する指摘2件により終了コード1でした。指摘の独立した再現確認は行っていません。Gatewayでの探索完了は、利用アカウントのカード登録条件が未充足のため未確認です。
