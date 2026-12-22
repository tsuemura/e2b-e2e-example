# e2eの公式E2B連携でTodoMVCを探索する

ハンズオンを進めた結果のコードです。e2eとCodexを手元で実行し、`e2bBrowsers()` がE2B上にChromiumを起動します。テスト対象には[公開TodoMVC](https://todomvc.com/examples/vue/dist/)を使います。

```text
手元のe2e + Codex → E2BのChromium → 公開TodoMVC
```

## 準備

Bun 1.4.3以降、E2B APIキー、Codexを利用できるChatGPTアカウントが必要です。

このディレクトリで実行します。

```bash
bun install --frozen-lockfile
cp .env.example .env
```

`.env` にE2BのAPIキーを入力します。次に手元のCodexへログインします。すでにログイン済みなら状態確認だけで進めます。

```bash
bun ./node_modules/@openai/codex/bin/codex.js login
bun ./node_modules/@openai/codex/bin/codex.js login status
```

`Logged in using ChatGPT` が成功の目印です。Codexの認証情報は手元で使い、E2Bへ転送しません。

## ブラウザ用テンプレートを作る

```bash
bun run build-template.mts
```

Chromium入りのPlaywrightイメージから、`e2e-chromium` というテンプレートを一度作ります。固定した `@e2e-dev/web@0.17.2` のPlaywrightに合わせてイメージも `1.65.1` を使います。

## 探索する

```bash
bunx --bun e2e explore 'タスクの追加・完了・削除を確認し、不具合があれば報告して' --target e2b-web --max-steps 3 --timeout 300000 --output artifacts/report
cat artifacts/report/summary.md
```

ブラウザ用サンドボックスの起動と終了は連携機能が行います。プロセスの強制終了で削除できなくても、既定では起動から1時間でE2B側が終了させます。

`app.url` を変更する場合はE2Bからアクセスできる公開URLを指定してください。手元の `localhost` にはアクセスできません。終了コード1は不具合の検出でも返ります。レポートを確認してください。

## 成功したステップのスクリーンショットも保存する

`e2e.screenshots.config.ts` は、Codexの各操作ステップが終わった時点の画面をPNGで保存します。保存にはe2eの `observe({ pixels: true })` と `attachScreenshot()` を使い、`report.json` の成果物一覧にも登録します。

```bash
bunx --bun e2e explore 'タスクを2件追加し、片方を完了にして、表示と未完了件数が正しいか確認して' --config e2e.screenshots.config.ts --target e2b-web --max-steps 1 --timeout 300000 --output artifacts/screenshots-report
```

`artifacts/screenshots-report/results/` にPNGと `trace.md` が保存されます。通常の設定では、成功した探索の画面が自動で保存されるとは限りません。

実際に生成された [レポート一式](sample-output/) を保存しています。スクリーンショット付きの再実行は1ステップ成功、終了コード0、所要時間1分47秒でした。

![タスク2件のうち1件が完了したTodoMVC](sample-output/results/explore-2-736046c75658b862/attempt-1/after-step.png)

## 検証

2026年12月22日、Bun 1.4.5と実アカウントでテンプレート作成から探索、レポート出力、サンドボックス解放まで確認しました。ChatGPTでログイン済みの手元のCodexを使用しました。タスクの追加・完了・削除、フィルター内の操作の2ステップが成功し、検出された不具合は0件、終了コードは0でした。所要時間は3分19秒で、終了理由は時間予算到達です。上限3ステップのうち3ステップ目は未実行です。

TypeScriptの型チェックも通過しました。Slack経由の実行は検証していません。

## 公式資料

- [e2eのE2B連携](https://e2e.com/docs/ja/integrations/e2b#browser-options)
- [Codex executor](https://e2e.com/docs/subscriptions#use-your-coding-agent)
