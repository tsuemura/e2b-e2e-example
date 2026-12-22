# E2Bでe2e exploreを動かす

e2e・Codex・ChromiumをE2B内で動かし、外部の公開TodoMVCを探索するハンズオンの完成例は [remote-runner/](remote-runner/) にあります。

ブラウザだけをE2Bに置き、e2eとCodexを手元で動かす公式連携の例は [official-integration/](official-integration/) にあります。

以下は従来の本の検索アプリを使った検証例です。アプリ・e2e・CodexもE2B内に配置する旧ハンズオンは [handson/](handson/) に残しています。

Webアプリ・e2e・Chromiumを同じE2Bサンドボックスに置き、ビルド済みアプリを探索するサンプルです。Slackから呼び出すCloudflare Workers版も含みます。

```text
手元のCLI または Slack → Workers + Queue
                           ↓
                   E2Bサンドボックス
                   ├─ 検索アプリ（Vite preview）
                   ├─ e2e explore
                   └─ Chromium
```

## 必要なもの

- Node.js 24.8以降とnpm
- [E2B APIキー](https://console.e2b.dev/?tab=keys)（`e2b_`から始まる値）
- [Vercel AI Gateway](https://vercel.com/ai-gateway)のAPIキーとモデル利用枠

E2BとAIモデルの料金は別々に発生します。探索は最大3ステップ・5分、サンドボックスは15分に制限しています。

## セットアップ

```bash
git clone https://github.com/tsuemura/e2b-e2e-example.git
cd e2b-e2e-example
npm ci
npm --prefix demo ci
cp .env.example .env
```

`.env` の `E2B_API_KEY` と `AI_GATEWAY_API_KEY` を入力します。`.env` は公開・コミットしません。`E2E_MODEL` は自分のGatewayで利用可能なモデルIDに変更できます。

## E2Bの接続を確認

```bash
npm run verify:e2b
```

`hello from e2b` と `Sandbox terminated` が表示されれば接続と終了処理を確認できています。

## テンプレートをビルド

```bash
npm run build:template
```

Node.js 24、npm依存関係、ChromiumとOSライブラリを用意し、検索アプリをビルドします。テンプレート名は `e2e-explore-demo`。モデルキーはテンプレートへコピーしません。アプリや設定を変えたら再ビルドしてください。

## 探索を実行

```bash
npm run explore -- '本の検索を操作し、空入力や日本語入力、該当なしの表示に不具合がないか調べて'
```

e2eがプレビューサーバーを起動し、同じ環境のChromiumから `http://127.0.0.1:4173` を操作します。この構成では `e2bBrowsers()` は不要です。

## 結果を見る

実行ごとに表示される `artifacts/<時刻>/result.tgz` を展開します。

```bash
cd artifacts/<表示された時刻>
tar -xzf result.tgz
cat artifacts/console.log
cat artifacts/report/summary.md
```

- `artifacts/report/report.json`：評価、検出内容、終了理由（`run.explore.ended`）
- `artifacts/report/results/`：スクリーンショット等の証拠
- `artifacts/console.log`：起動エラーも含むコンソール出力
- `artifacts/exit-code.txt`：e2eの終了コード

終了コード1は問題の検出でも返ります。0でも予算内にすべての操作を網羅した保証はありません。レポートがない場合はコンソールログから確認します。結果回収後、成功・失敗にかかわらずサンドボックスを終了します。接続断やコマンドのタイムアウトでは結果を回収できない場合があります。

## ChatGPTサブスクでE2B内のCodexに探索させる

アプリ・Chromium・e2e・CodexをE2B内で動かします。E2BのAPIキーとCodexを利用できるChatGPTアカウントが必要です。

ChatGPTのセキュリティ設定でデバイスコード認証を有効にし、テンプレート作成後に実行します。

```bash
npm run verify:subscription
```

スクリプトはE2B内で `codex login --device-auth` を実行します。表示されたURLをブラウザで開き、コードを入力してください。`Logged in using ChatGPT` が表示されると探索が始まります。認証情報はE2B内で保存され、探索後にサンドボックスごと破棄されます。

この検証は1回の実行を対象にしています。長期運用の認証更新・更新後の認証情報の保存・複数ジョブでの共有は別途設計が必要です。現行のSlack Workerは引き続きAPI Gateway方式で、サブスク方式への切り替えは含みません。Claude Codeでの実行も未検証です。

- [e2eのCodex executor](https://e2e.com/docs/subscriptions#use-your-coding-agent)
- [OpenAI公式：ヘッドレスデバイスでのログイン](https://learn.chatgpt.com/ja-JP/docs/auth?surface=cli#cli-ヘッドレスデバイスでのログイン)

## Bunで実行する

Bun 1.4.3以降が必要です。検証にはBun 1.4.5を使用しています。既存のNode.js版を残したまま、Bun用のスクリプトを追加しています。

```bash
bun install --frozen-lockfile
cd demo
bun install --frozen-lockfile
cd ..
bun run verify-e2b-bun.mts
bun run build-template-bun.mts
bun run verify-subscription-bun.mts
```

Bun版は `dotenv` をimportせず、`.env` の自動読み込みを使います。TypeScriptもBunが直接実行するため、`tsx` は使いません。既存のNode.js版を併用できるように、これらの依存パッケージ自体はpackage.jsonに残しています。

E2Bのベースイメージには `oven/bun:1.4.5-debian` を使い、`bun install`、`bun --bun run build`、`bunx --bun e2e explore` を使います。通常の `bun run` はCLIのshebangに従ってNode.jsを使うことがあるため、e2eとViteでは `--bun` を指定します。e2e設定のログに `e2e runtime: Bun 1.4.5` が出ることで実ランタイムを確認できます。

Node.jsをインストールしていないE2B環境で、3ステップすべて成功、終了コード0、所要時間1分43秒を確認しました。手元のSDKスクリプトとE2B内のe2eの両方でBun 1.4.5を確認し、結果回収・サンドボックス終了も成功しています。

Bun版のE2B環境にはNode.jsをインストールしません。テンプレート作成前後とCodex/ACPのインストール前後で `command -v node` が失敗することを確認します。Codex CLIはshebang経由ではなく、JavaScriptの起動ファイルをBunで直接実行します。ACPアダプターはe2eと同じ `process.execPath`（Bun）で起動します。

Cloudflare CLIの手順は別で、Node.jsが必要です。上記のE2B・e2e・Codexの実行には使いません。

## Bunで認証方法を選んで実行する

`build-template-bun.mts` でテンプレートを作成した後、どちらかを実行します。

```bash
bun run run-explore-bun.mts gateway
bun run run-explore-bun.mts codex
```

`gateway` は `.env` の `AI_GATEWAY_API_KEY` と `E2E_MODEL` をE2Bへ渡します。`codex` はE2B内でデバイスコード認証を開始するので、表示されたURLでコードを入力してください。結果は `artifacts/gateway-<時刻>/` または `artifacts/codex-<時刻>/` に保存します。

Gateway分岐はE2B内のアプリ起動・モデル呼び出し・ログ回収・終了を確認しました。アカウントのカード登録条件で `MODEL_PROVIDER_FAILED` となるため、探索完了は未確認です。Codexのデバイス認証による探索は前述の専用スクリプトで確認済みです。

## ローカル確認（APIキー不要）

```bash
npm run check
npm run build:demo
cd demo
npx e2e-web install chromium
npm test
```

検索アプリのスモークテストは日本語検索・該当なし・空入力の結果を決められた操作で確認します。モデルは呼び出しません。探索の実アカウント検証は別です。

## Slackから呼び出す

[worker/README.md](worker/README.md)を参照してください。Cloudflare Workersが受付、Queuesがバックグラウンド実行、R2が結果保存を担当します。Workers内でCLIを起動するのではなくE2Bのコマンド実行APIを使います。

## 自分のアプリに置き換える

1. `demo/` をアプリのソースに置き換える。
2. `build-template.mts` のコピー対象・インストール・ビルドを変更する。
3. `e2e.config.ts` のURLと起動コマンドを変更する。
4. 必要に応じてテスト専用のDBと環境変数を用意する。
5. テンプレートを再ビルドし、探索する。

ブランチごとに動かすなら共通ツールだけをテンプレート化し、実行時にソース取得とビルドを行います。モデルキー・GitHubトークンをテンプレートへ埋め込まないでください。同じサンドボックス内のアプリとブラウザはlocalhostで接続できますが、別のサンドボックス同士ではlocalhostを共有できません。

## バージョンと検証

依存関係は各package-lock.jsonで固定しています。NodeのDockerイメージは更新されるタグなので、完全な再現が必要ならdigestも固定してください。

ローカルで型チェック、Viteのビルド、Chromiumによる日本語検索・該当なし・空入力のスモークテスト1件が通ることを確認しました。

2026-12-18に実アカウントで以下を確認しました。

- E2Bへの接続、コマンド実行、サンドボックス終了
- テンプレート作成とE2B内でのアプリビルド（約50秒）
- E2B内のChromiumとアプリの起動
- モデル呼び出し失敗時のログ回収とサンドボックス終了

AI探索はVercel AI Gatewayのアカウント条件（無料クレジットを使うためのクレジットカード登録）が未充足だったため、計画開始時に `MODEL_PROVIDER_FAILED` で停止しました。キーの発行だけでは利用できない場合があるので、Gatewayの利用枠と請求設定も確認してください。その後、CodexのChatGPT認証を利用して、E2B内の `e2e explore` が3ステップすべて成功し、終了コード0で完了することを確認しました（1分47秒、上限3ステップで終了）。空入力・日本語検索・該当なしの表示と空白の境界値を確認し、検出された不具合は0件でした。この過去の検証では認証キャッシュをコピーしました。2026年12月20日には、E2B内でのデバイスコード認証から探索・結果回収・サンドボックス終了まで確認しました（3ステップ成功、終了コード0、不具合0件、1分44秒）。OpenAI APIキーもVercel AI Gatewayも使用していません。結果回収とサンドボックス終了も確認済みです。

Claude CodeとSlack経由のサブスク実行、および長期間の認証更新は未検証です。

## 公式資料

- [e2e explore](https://e2e.com/docs/explore)
- [e2e Webアプリの起動](https://e2e.com/docs/web)
- [E2Bテンプレート](https://docs.e2b.dev/template/quickstart)
- [E2Bコマンド実行](https://docs.e2b.dev/commands)
