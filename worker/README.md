# SlackからE2Bの探索を呼び出す

先にルートのREADMEでE2Bテンプレートを作成してください。モデルIDとキーは同じものを使います。

## 1. Slack連携ではWorkersに受付と実行管理を任せる

ここからは追加の実装例です。前半のテンプレートを再利用し、WorkersはSlackのリクエストを受け、Cloudflare Queuesへジョブを送ります。QueueのコンシューマーがE2Bを起動し、結果を回収してSlackへ返します。

```text
Slack → Workerのfetch → Queue → Workerのqueue → E2B
                                      ├─ 結果をR2に保存
                                      └─ Slackへ結果を返信
```

HTTP応答後の `waitUntil()` だけで数分の探索を完走させる設計にはしません。この例は探索を5分に制限し、Queueのコンシューマーで処理します。Queueコンシューマーの実行時間には上限があるため、さらに長い処理や完了待機を再開したい場合はWorkflowsなどで管理します。

## 2. Workerプロジェクトを作る

[Cloudflare CLIの公式手順](https://developers.cloudflare.com/cf/get-started/first-worker/)に従ってプロジェクトを作ります。以下は新規プロジェクト向けです。既存のWranglerプロジェクトへ追記するときは、そのプロジェクトの設定方法に合わせてください。

```bash
# リポジトリのルートから
npm --prefix worker ci
cd worker
npx cf auth login
```

`src/index.ts` と `cloudflare.config.ts` は配置済みです。

`cloudflare.config.ts` を次の構成にします。`ALLOWED_TEAM` と `ALLOWED_USER` はSlackのワークスペースIDと、実行を許可する自分のユーザーIDに置き換えます。

```ts
import { bindings, defineConfig, triggers } from 'cf/config';
import * as entrypoint from './src/index.ts' with { type: 'cf-worker' };

export default defineConfig({
  worker: {
    name: 'e2e-slack',
    compatibilityDate: '2026-12-18',
    entrypoint,
    env: {
      JOBS: bindings.queue({ name: 'e2e-explore-jobs' }),
      RESULTS: bindings.r2({ name: 'e2e-explore-results' }),
      E2B_API_KEY: bindings.secret(),
      AI_GATEWAY_API_KEY: bindings.secret(),
      SLACK_SIGNING_SECRET: bindings.secret(),
      ALLOWED_TEAM: bindings.text('Txxxxxxxx'),
      ALLOWED_USER: bindings.text('Uxxxxxxxx'),
      E2E_MODEL: bindings.text('openai/gpt-6-luna-fast'),
    },
    triggers: [triggers.queue({
      name: 'e2e-explore-jobs',
      maxBatchSize: 1,
      maxConcurrency: 1,
      maxRetries: 0,
    })],
  },
});
```

QueueとR2は[cfのリソース作成手順](https://developers.cloudflare.com/cf/get-started/resources/)に従って作成・関連付けします。R2のバケットは非公開のまま使います。この例では同時実行を1件にし、失敗した探索の自動再試行を止めています。Queuesは重複配信され得るため、本運用で実行の重複を確実に抑えるなら、ジョブIDによる実行状態管理も追加します。

## 3. Slackアプリを作る

[Slackのアプリ管理画面](https://api.slack.com/apps)からアプリを作成し、対象ワークスペースを選びます。

1. 「Basic Information」でSigning Secretを確認する。
2. 「Slash Commands」で `/e2e` を追加する。
3. Request URLは後でデプロイする `https://<WorkerのURL>/slack/commands` にする。
4. 説明に「E2BでWebアプリを探索する」、Usage Hintに「検索機能を試して」などを設定する。
5. アプリをワークスペースにインストールする。管理者の承認が必要な場合は承認を受ける。

この例はコマンドに含まれる `response_url` で実行者に返信します。任意のチャンネルへ投稿するBot Tokenは使用しません。`response_url` も投稿権限を持つ情報なので、ログに出さないようにします。

## 実装ファイル

署名検証、実行者の制限、キュー投入、E2Bの実行、R2保存、Slack返信は[src/index.ts](src/index.ts)にあります。

## 4. キーを登録してデプロイする

Cloudflareに以下の3つをSecretとして登録します。E2Bは前半でテンプレートを作ったチームのキーを使います。

| Secret名 | 値 |
|---|---|
| `E2B_API_KEY` | E2BのAPIキー |
| `AI_GATEWAY_API_KEY` | Vercel AI GatewayのAPIキー |
| `SLACK_SIGNING_SECRET` | SlackアプリのSigning Secret |

[cfのSecret設定手順](https://developers.cloudflare.com/cf/wrangler/reference/)に従い、手元のGit管理外のJSONファイルから `cf deploy --secrets-file <ファイル>` で設定できます。ファイルの中身はSecret名と値のJSONオブジェクトです。Slackや記事本文へ実際のキーを貼らないでください。

```bash
npx cf build
npx cf deploy --secrets-file ./secrets.local.json
```

`secrets.local.json` は先に `.gitignore` へ追加しておきます。ビルドで型エラーやSDKの互換性エラーが出た場合は、解消してからデプロイします。このWorkers版の実アカウントでの通し実行はまだ確認していません。

デプロイ後、SlackのSlash CommandのRequest URLを確認して保存します。Slackには3秒以内に受付を返す必要があるため、探索は `fetch` の中で待たずQueueへ送っています。

## 5. Slackから呼び出す

Slackのメッセージ入力欄で次を実行します。

```text
/e2e 本の検索を試して、空入力や日本語入力、該当なしの表示に不具合がないか調べて
```

次の順に確認します。

1. 自分にだけ「探索を受け付けました」とジョブIDが返る。
2. E2B側で `e2e-explore-demo` のサンドボックスが起動する。
3. 数分後、Slackに終了コードと探索結果の抜粋が届く。
4. Cloudflare R2の該当ジョブの `result.tgz` をダウンロードし、全文と証拠を確認できる。
5. E2Bのサンドボックスが終了している。

この例はレポートを公開しません。SlackにクリックできるレポートURLを返したい場合は、保存した結果を認証付きで配信する仕組みを追加します。また `response_url` には有効期間があるため、キュー待ちが長くなる運用ではBot Tokenを使った完了通知などに切り替えます。

自分のアプリへ置き換える場合も、まずは手元の `run-explore.mts` で動かし、その後Workers側の処理に反映すると、Slack連携の問題とテスト環境の問題を切り分けやすくなります。
