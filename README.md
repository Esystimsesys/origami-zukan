# おりがみずかん (origami-zukan)

おりがみの つくりかたを絵で さがして、つくった きろくと 作品の しゃしんを のこせる スマホ向けの ずかん（PWA）。

## できること

- **なかまから さがす**：むし・きょうりゅう・どうぶつ・うみ・でんとう など11のなかまから、写真で選べる。むしと きょうりゅうを多めに集めている
- **なまえで さがす**：ひらがな・カタカナの どちらでも見つかる
- **かんたんで しぼる**：元サイトの「かんたん」に載っている作品だけを出せる
- **つくりかたを ひらく**：作品ページから、元サイトの折り図・動画・紹介ページを開ける
- **★おきにいり**：一覧のカードの ☆ を押すだけで付け外しできる
- **✓つくった**：つくった日つきで記録。同じ作品を何度つくっても日付が増える
- **しゃしん**：つくった作品を撮って、作品ごとと全体の一覧で見返せる。マイライブラリのカードは、撮った写真で表示される
- **ほぞん・よみこみ**：記録と写真をファイルに保存し、機種変更のときなどに読み込める（今の記録に足される。中身が壊れたファイルは読み込まない）
- 元サイトから消えた作品も、記録と写真はマイライブラリから見られる

記録と写真は端末の中（IndexedDB）だけに保存し、外には送らない。

## つかう

```sh
npm install
npm run dev        # http://localhost:5173
```

| コマンド | すること |
|---|---|
| `npm run dev` | 開発サーバー |
| `npm run build` | 型チェック + 本番ビルド |
| `npm run build:pages` | GitHub Pages 用ビルド（`/origami-zukan/` 配下 + 404.html） |
| `npm run preview:pages` | GitHub Pages 用ビルドの確認 |
| `npm run lint` | oxlint |
| `npm test` | Vitest（分類ルール・検索・記録・バックアップ・データの整合性） |
| `npm run test:e2e` | Playwright（主要な操作と画面幅。`build:pages` の結果で動かす） |
| `npm run fetch:origami-club` | おりがみくらぶから作品データを取り込み直す |
| `npm run fetch:origaminojikan` | おりがみの時間から作品データを取り込み直す |
| `npm run fetch:ragnet` | RAG Music の恐竜・虫などのまとめ記事から取り込み直す |
| `npm run fetch:youtube` | YouTube から恐竜・虫の折り紙動画を探す（APIキーが必要。下の「YouTube」） |
| `npm run make:icons` | `public/favicon.svg` から PWA のアイコンを作る |

`main` に push すると、GitHub Actions が lint・テストを通したうえで GitHub Pages に公開する。YouTube の作品を新しくするため、毎週1回も公開し直す。

## 作品データ

`src/data/sources/*.json` は取り込みスクリプトの生成物なので、手で編集しない。
保存するのは作品名・説明・なかま・元ページと画像のURLだけで、画像は元サイトから表示する（一度見た画像は端末にキャッシュする）。

| ソース | 中身 | 生成コマンド |
|---|---|---|
| おりがみくらぶ（origami-club.com） | 一覧ページをたどって全作品を集める。作品ページの完成写真・折り図・動画へのリンク | `npm run fetch:origami-club` |
| おりがみの時間（origaminojikan.com） | WordPress の REST API（`/wp-json/wp/v2/work`）から、作品名・カテゴリ・完成写真・YouTube の動画 | `npm run fetch:origaminojikan` |
| YouTube | YouTube Data API v3 の検索で、恐竜・虫の折り紙動画。タイトルから作品名を作る | `npm run fetch:youtube` |
| RAG Music（ragnet.co.jp） | 恐竜・虫などのまとめ記事の構造化データ（JSON-LD）から、作品名と YouTube の動画 | `npm run fetch:ragnet` |

- 取得した HTML・JSON は `.cache/` に残し、30日たつと取り直す。`-- --refresh` を付けるとキャッシュを使わない。
- おりがみくらぶのページは Shift_JIS と UTF-8 が混在しているので、ページごとに meta の charset で読み分ける。
- なかまは各サイトの分類から決め、ほかの分類に散らばった虫・恐竜・のりものは名前でも拾う。名前のルールは全サイト共通で `scripts/category-rules.mjs`、おりがみくらぶの分類の対応は `scripts/origami-club-rules.mjs`、おりがみの時間は `scripts/fetch-origaminojikan.mjs` の `CATEGORY_RULES`。
  取り違えやすい名前（ダチョウ・ちょうちょううお・風船 など）は除外を足し、`scripts/origami-club-rules.test.mjs` にも例を加える。
- おりがみの時間は利用規約で折り方の工程の転載・再編集を禁止しているため、作品名・写真・リンクだけを持つ。
- RAG Music の記事を足すときは `scripts/fetch-ragnet.mjs` の `ARTICLES` に記事のスラッグと なかまを加える。なかまを `null` にした記事は、名前から なかま が分かる作品だけを取る。

### YouTube

- YouTube API の規約で、取得したタイトルなどは30日を超えて保存できない。そのため `src/data/sources/youtube.json` は Git に入れず、公開のたびに CI が取り直す。ファイルが無いときは YouTube の作品なしで動く。
- APIキーは Google Cloud のプロジェクトで YouTube Data API v3 を有効にして作り、使える API を YouTube Data API v3 だけに制限する。
- 手元ではキーチェーンに登録する（入力を求められたらキーを貼る）。

  ```sh
  security add-generic-password -a "$USER" -s origami-zukan-youtube -w
  ```

- CI ではリポジトリのシークレット `YOUTUBE_API_KEY` に登録する。
- 検索することばは `scripts/fetch-youtube.mjs` の `QUERIES`。search.list は1日100回までなので、その範囲で増やす。
- 折り紙でない動画（おもちゃの開封・ゲームなど）と、45秒未満・40分を超える動画は除く。ほかのサイトで取り込み済みの動画は重ねない。

## 構成

| 場所 | 中身 |
|---|---|
| `src/pages/` | ホーム・なかま・検索・作品・マイライブラリ・しゃしん・ほぞん の各画面 |
| `src/store/store.tsx` | 記録と写真の状態（IndexedDB と同期） |
| `src/lib/db.ts` | IndexedDB（`records`：作品ごとの★とつくった日、`photos`：長辺1600pxと400pxの JPEG） |
| `src/lib/backup.ts` | 保存ファイルの作成と、読み込み時の合わせ方 |
| `src/data/` | なかまの定義と作品データの読み込み・検索 |
| `src/components/shapes.ts` | なかまのタイルに使う折り紙風のイラスト |
