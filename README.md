# 言い訳エレベーター

上司と乗り合わせた30秒で、遅刻の言い訳を言い切るコメディゲーム。

遊ぶ: https://gunsou-git.github.io/elevetor/

## 遊び方

1. ヒントから、上司の好きな話と苦手な話を読む
2. 「誰が」「どうして」「結果」から1枚ずつカードを選ぶ
3. 30階に着く前に言い切る。納得度70点以上で成立

水曜からは、前についた嘘を上司が問い詰めてくる。失敗やつじつまの合わない答えがあると、翌日の合格ラインが5点ずつ上がる（上限90点）。

## 構成

| 場所 | 内容 |
|---|---|
| `index.html` `css/` | 画面 |
| `js/data.js` | カード120枚、上司、せりふ |
| `js/logic.js` | 手札、採点、追及のルールと点数（`RULE`） |
| `js/art.js` `js/sound.js` | 絵と効果音 |
| `js/main.js` | 進行 |
| `android/` | 同じファイルを同梱するAndroidアプリ |

Web版はビルド不要。`main` に入れた内容がそのままGitHub Pagesに出る。

## 開発

```sh
python3 -m http.server          # http://localhost:8000 で遊ぶ
node --test test/logic.test.js  # ルールのテスト
node tools/balance.js           # 難しさの見積もり
cd android && ./gradlew assembleDebug  # APKを作る（JDK 17とAndroid SDKが必要）
```

`main` に入れるとGitHub ActionsがテストとAPKの作成を行う。APKはActionsの実行結果にある `iiwake-elevator-debug` から取れる。

Android 8とAndroid 16のエミュレーターでも起動し、1日分を遊べるかを確かめる（`tools/smoke.py`）。

### Google Playに出すファイル（AAB）

`iiwake-elevator-play` がストア用のAAB。リポジトリの Settings > Secrets and variables > Actions に次の4つを登録すると署名される。未登録なら未署名で、ストアには出せない。

| 名前 | 内容 |
|---|---|
| `KEYSTORE_BASE64` | 鍵ファイルをBase64にした文字列 |
| `KEYSTORE_PASSWORD` | 鍵ファイルのパスワード |
| `KEY_ALIAS` | 鍵の名前 |
| `KEY_PASSWORD` | 鍵のパスワード |

### 広告（AdMob）

普段のビルドはすべてGoogleのテスト用広告になる。本番の広告を入れるのは、ActionsのAndroidを「Run workflow」で動かし、`live_ads` にチェックを入れたときだけ。できたファイルの名前は `iiwake-elevator-play-LIVE-ADS` になる。本番の広告を自分で押すとAdMobのアカウントが止められるので、試すときはテスト用広告の版を使う。

鍵とパスワードはリポジトリに入れない。更新を出すたびに `android/app/build.gradle` の `versionCode` を1つ増やす。

文章を変えて新しい漢字を使ったら、`tools/subset_fonts.py` でフォントを作り直す。

カードには病気、事故、不幸を題材にしない。

## フォント

Dela Gothic One、M PLUS Rounded 1c（SIL Open Font License 1.1、`fonts/OFL-*.txt`）
