# laiyenju.github.io

Yen Lai 的個人網站：<https://laiyenju.github.io>

純 Jekyll，由 GitHub Pages 建置（`main` 分支、根目錄）。沒有主題、外掛、`Gemfile`。

| 自動 | 手動 |
|---|---|
| GitHub Pages 建置網站 | 改了天色 → 重畫天色圖（2.5.1） |
| Action 一天重畫 11 次分享卡片（3.2） | 改了 `assets/favicon.svg` → 重做點陣版（2.5.3） |
| Action 記錄打卡（3.5） | |

## 我想要…

| 我想要 | 看這裡 |
|---|---|
| 發布一篇文章 | 3.1、2.2 |
| 加一件作品 | 2.3.1 |
| 開放一件施工中的作品（或先關起來） | 2.3.1 的 `wip` |
| 分享一件作品、改分享卡片 | 3.2 |
| 加一個去過的地方 | 2.3.2 |
| 加一棟新的建築模型 | 3.6 |
| 改自我介紹（首頁兩句、`whoami` 的長版）、社群連結 | 2.4 |
| 出國時改所在城市 | 2.4 |
| 改顏色 | 2.5.1 |
| 改字型、字級、按鈕、分頁圖示 | 2.5.3 |
| 改文章和作品的排版：欄寬、行距、圖片、邊註 | 2.5.4 |
| 在本機看網站 | 3.4 |
| 設定或修理打卡 | 3.5、[docs/checkin-setup.md](docs/checkin-setup.md) |

章節：**1** 檔案 · **2** 設定和設計規則 · **3** 流程 · **4** 待處理

---

## 1. 資料夾結構

**內容**

| 檔案 | 處理什麼 |
|---|---|
| `published/` | 已發布的文章。放進這裡就是發布（3.1） |
| `_data/works.yml` | 作品集（2.3.1） |
| `_data/days.yml` | 去過的地方：往年今日、Timeline 的每一天（2.3.2） |
| `_data/little.yml` | 小事，在今天的建築旁出現一週（2.3.3） |
| `assets/images/` | 文章的圖片、自我介紹的照片（`whoami-*.jpg`） |
| `_config.yml` | 網站資訊、哪些檔案要建置（2.1） |

**版面**

| 檔案 | 處理什麼 |
|---|---|
| `index.md`、`_layouts/home.html` | 首頁。`home.html` 把文章清單和 `_data/` 寫成 JSON 放進頁面，畫面全部由 `day.js` 畫 |
| `_layouts/default.html` | 文章頁。首頁的閱讀畫面也從這一頁拿文章（2.4「閱讀畫面」） |
| `_includes/` | `about.md`（`whoami` 的自我介紹，2.4）、`head.html`（文章頁的 `<head>`）、`fonts.html`（首頁和文章頁共用的字型載入）、`seo.html`（SEO 標籤）、`work.md`（把一件作品的三段組成一篇）、`arrow.html`（返回的箭頭） |
| `notes/index.html`、`works/index.html` | `/notes/`、`/works/` 轉到首頁的 `?view=notes`、`?view=works` |
| `works/<slug>.html` | 每件作品自己的網址 `/works/<slug>/`：同一個首頁（`home.html`），一打開就是那件作品，有自己的標題和分享卡片（3.2） |
| `sitemap.xml`、`robots.txt` | 給搜尋引擎 |

**程式和樣式**

| 檔案 | 處理什麼 |
|---|---|
| `assets/js/sky.js` | 全站共用：所在城市、太陽位置、天空和頁面的顏色、分頁圖示、翻牌時鐘 |
| `assets/css/type.css`、`assets/js/read.js` | 首頁和文章頁共用的一套：字型和字級（`:root`）、頂部那一條的外框、閱讀畫面的樣式（`.read`、`.post-prose`）、邊註、放大圖片。`read.js` 分辨中英文、放邊註、算閱讀時間（2.5.4） |
| `assets/js/day.js`、`assets/css/day.css` | 首頁：今天的建築、弧形刻度、Timeline、指令盒、terminal、作品清單。由墨色混出來的線、邊寫在 `day.css` 開頭 |
| `assets/js/scenes.js` | 建築模型 `SCENES`、影子的方向（`lightFor`）。分享卡片也用它 |
| `assets/js/iso-svg.js`、`assets/css/iso.css` | 等角向量畫法（墨線＋淡彩）：`iso-svg.js` 把模型畫成 SVG，`iso.css` 管白天、晚上、線稿三種狀態的顏色（3.3） |
| `assets/js/post.js`、`assets/css/site.css` | 只有獨立的文章頁才需要的：時鐘、每分鐘換紙色、列印 |
| `assets/fonts/` | Source Serif 4 的正體和斜體（只含拉丁字母、數字、符號）和授權 `OFL.txt`。其他字型從 Google Fonts 載入 |
| `assets/paper.png` | 紙紋：透明的細顆粒，可以無縫接續。全站以 3% 的濃度鋪在最上層 |
| `assets/grid.svg` | 晚上地面的製圖方格線，當遮罩用（顏色由頁面給） |
| `assets/favicon.svg` | 分頁圖示（等角屋頂和天空）的靜態版。程式跑起來後，`sky.js` 換成現在的天色（2.5.3「分頁圖示」） |
| `favicon.ico`、`assets/apple-touch-icon.png` | 同一個圖示的點陣版：舊瀏覽器、iOS 主畫面 |

**自動流程和文件**

| 檔案 | 處理什麼 |
|---|---|
| `scripts/og/`、`.github/workflows/og.yml`、`og` 分支 | 分享卡片（3.2）：`card.html` 是版面，`build.js` 截圖 |
| `.github/workflows/checkin.yml`、`scripts/checkin/`、`checkin` 分支 | 打卡（3.5）、外出那天的建築（3.6） |
| `scripts/sky/` | `draw.js` 從 `sky.js` 畫出天色圖 `sky.svg`（2.5.1） |
| `scripts/icon/` | `build.js` 從 `assets/favicon.svg` 產生兩個點陣版的圖示（2.5.3） |
| `scripts/sheet/` | `draw.js` 把一棟建築的三種狀態畫成一張圖（3.3） |
| `scripts/check-days/` | `check.js` 檢查 `days.yml` 的一天在每個畫面都對（3.6） |
| `docs/checkin-setup.md` | iPhone 打卡捷徑的設定步驟（只做一次） |
| `CLAUDE.md` | 給 Claude 的工作規則 |

### 注意事項

| 項目 | 規則 |
|---|---|
| 產生的檔案 | `scripts/sky/sky.svg`（2.5.1）、`favicon.ico` 和 `assets/apple-touch-icon.png`（2.5.3）：改來源，再重新產生 |
| `og` 分支 | 只有分享卡片的圖，每次重畫都整個換掉（3.2）。不要手動改，不要合併進 `main`，不要刪 |
| `checkin` 分支 | 只有一個 `location.json`。今天和平常不一樣時，Action 才整個覆寫（3.5）。不要手動改，不要合併進 `main` |
| 打卡會寫進 `main` | 外出打卡選「當成今天的建築」時，Action 直接 commit「Today at …（check-in）」到 `main`。本機改東西前先 `git pull` |
| 草稿 | 放根目錄，檔名結尾 `.draft.md`，不會上線 |
| 不會上線的檔案 | `_config.yml` 的 `exclude`：`*.draft.md`、`README.md`、`CLAUDE.md`、`docs/`、`scripts/`。新增根目錄的檔案時，確認要不要加進去 |
| 樣式測試頁 | `published/2026-10-29-markdown-styles.md`（和 `assets/images/markdown-sample*.svg`）：`sitemap: false`，不在清單和 sitemap，網址 `/published/2026-10-29-markdown-styles.html` 可直接打開，改 Markdown 樣式（2.5.4）時用 |
| 文章網址 | `published/2026-10-29-題目.md` → `/published/2026-10-29-題目.html`。改檔名會讓舊連結失效 |

### 首頁網址

分享這些網址會直接打開那個畫面。點進作品或文章時，網址列就是它自己的網址，直接複製就對了（`day.js` 的 `PAGES`）。

| 網址 | 畫面 |
|---|---|
| `#timeline` | Timeline，停在今天 |
| `#day-YYYY-MM-DD` | Timeline 停在那天。同一天第二棟以後加 `-2`、`-3` |
| `#past-YYYY-MM-DD` | 首頁換成那天的建築 |
| `/works/<slug>/` | 一件作品，連結預覽是這件作品的卡片（3.2） |
| `#work-<slug>` | 舊的作品網址，仍可打開，會自動換成上面那個。已經貼出去的，預覽是首頁的卡片 |
| `/published/<檔名>.html` | 一篇文章，連結預覽是這篇的卡片。從首頁點進來是首頁裡的閱讀畫面，直接打開或重新整理是獨立的文章頁，兩個看起來一樣 |
| `#note-<檔名>` | 舊的文章網址，仍可打開，會自動換成上面那個（`sitemap: false` 的文章不在清單裡，只能用上面那個） |
| `?view=notes`、`?view=works` | 首頁打開 terminal 並執行 `ls notes`／`ls works` |

---

## 2. 可以調整的設定

只列要自己動手改的。字數、sitemap、分享卡片自動產生。

### 2.1 網站資訊：`_config.yml`

| 設定 | 預設 | 說明 |
|---|---|---|
| `title` | `Yen Lai` | 文章頁標題的後半段（「標題 · Yen Lai」） |
| `description` | 一句英文 | 首頁的搜尋摘要。和 `whoami` 的第一段（2.4）說同一件事 |
| `url` | `https://laiyenju.github.io` | 換網域時改 |
| `author.name` | `Yen Lai` | 結構化資料的作者 |
| `author.twitter` | `theYenLai` | X 分享卡片的帳號 |
| `og_cards` | `https://raw.githubusercontent.com/laiyenju/laiyenju.github.io/og/` | 分享卡片放在哪裡（3.2）。改 repo 名稱時一起改 |
| `lang` | `zh-Hant` | 頁面語言。單一頁面用 front matter 的 `lang` 覆蓋（`index.md` 是 `en`） |

### 2.2 文章：front matter

| 欄位 | 必填 | 預設 | 說明 |
|---|---|---|---|
| `title` | 是 | — | 標題 |
| `subtitle` | 否 | 無 | 標題下面那一行（日期 · 副標題 · 閱讀時間），也是 `ls notes` 清單的第二行（兩個地方都是沒有就用 `description`） |
| `date` | 是 | — | `YYYY-MM-DD`。決定排序和顯示的日期（不看檔名的日期） |
| `description` | 否 | 內文前 120 字 | 搜尋摘要、分享連結時圖片下面的文字 |
| `lang` | 否 | `zh-Hant` | 英文文章填 `en`：換成英文的字級和行距。文章裡夾的另一種語言不用標，`read.js` 會自己分（2.5.4） |
| `sitemap` | 否 | 無（公開） | 填 `false`：不列進 `ls notes`、`sitemap.xml`，不畫分享卡片，頁面加 `noindex`。檔案還在，網址仍可直接打開（測試頁用） |

### 2.3 資料：`_data/`

#### 2.3.1 作品集：`works.yml`

一件作品一筆。`ls works` 依檔案順序列出，檔案裡由新到舊排（看 `year`，範圍以結束年為準，例如 `"2024–25"` 算 2025；同年份的照原本順序）。新作品插在對應年份的最前面，**同時加一個 `works/<slug>.html`**（複製另一件的，改兩個 slug），沒有它 Share cards 會失敗、重新整理會是 404（3.2）。點了打開 `/works/<slug>/`。預設用英文寫；用中文寫的那件加 `lang: zh-Hant`，三段的標題會變成「問題、Yen 做了什麼、結果」。

```yaml
- slug: design-lint          # 網址用，英文小寫和 -
  wip: true                  # 選填。施工中：網站上只看得到 year、title、sub。刪掉這一行就開放
  year: "2026"               # 文字，可以寫 "2024–25"
  lang: zh-Hant              # 選填。這件用中文寫時才加，預設 en
  title: Design Lint
  sub: 一句話說明           # 分享卡片上也有
  role: Design and build
  problem: 當時的問題        # 這三段是 Markdown：可以有連結、圖片、註腳，多段時用 |
  did: Yen 做了什麼
  result: 結果
  url: https://…             # 選填。只放公開的頁面
  url_label: open the presentation   # 選填。預設 open the portfolio
  marginalia:                # 選填。右邊的邊註
    - label: Impact
      value: About 20% faster development
      highlight: true        # 選填。墨色深一點，一件作品只用一次
    - label: Scope
      value: Six subsidiaries, one design system.
  panel: …                   # 選填。畫出來的產品畫面，欄位照 design-lint 那一筆
```

- **施工中**（`wip: true`）：內容還要打磨時用，一件一件開關。目前五件都是（第 4 節）。
  - 網站只讓人知道有這件作品：清單和 `/works/<slug>/` 只有年份、標題、`sub`，加上一句 `under construction. More on GitHub ↗`，連到 GitHub 個人頁。文字和連結在 `day.js` 的 `WIP`。
  - 清單上標題後面有淡色的 `wip`，那一列不能點。有其他作品開放時，它的標題變成灰色。
  - 其他欄位不會寫進網頁（`home.html`）。但這個 repo 是公開的，`works.yml` 在 GitHub 上仍然讀得到：不能公開的內容不要寫進來。
- **邊註**（`marginalia`）：第 1、2、3 則分別放在 The problem、What Yen did、The result 旁邊，多的都放在最後一段旁邊。樣子和文章的邊註一樣（2.5.4）。只寫上面的文字也說到的、或能證明的事實。
- **產品畫面**（`panel`）：`title`、`head`、`count`、`rows`（每列 `kind`、`found`）、`action`、`button`、`foot`、`caption`。內容是範例，`caption` 要說清楚不是截圖。
- 樣子見 2.5.4。

#### 2.3.2 去過的地方：`days.yml`

一筆是一天、一棟建築。建築底下依序顯示：「幾年前・日期」、名稱、地點（Google Maps 連結）、一句話 `Yen {did}[ with {with}].[ {extra}]`。每件事只說一次，所以 `did` 只寫發生了什麼，不寫時間、地點、建築名稱。

| 欄位 | 必填 | 說明 |
|---|---|---|
| `date` | 是 | `"YYYY-MM-DD"`，要加引號。同一天可以有好幾筆 |
| `scene` | 是 | `scenes.js` 的 `SCENES` 裡的模型名稱（見下面） |
| `name` | 是 | 英文名稱 |
| `zh` | 是 | 中文名稱。不要中文時寫 `no_zh: true` |
| `place` | 是 | 城市或地區，例如 `Sangam, Seoul`。Timeline 只寫最後一段（城市）和國家 |
| `did` | 是 | Yen 做了什麼。小寫開頭，不加句號 |
| `with` | 否 | 同行者：一個人，或 `[Mei, Ken]` |
| `extra` | 否 | 補充一句 |
| `map` | 否 | Google Maps 搜尋文字。預設 `name, place` |
| `country` | 否 | 預設 `Japan`。Timeline 用它算國家數 |
| `coords` | 否 | `[緯度, 經度]`。外出打卡靠它認出地點（150 m 內，3.6） |

- 目前的模型：`studio`（辦公室：富邦遼寧大樓）、`home`、`itsukushima`、`naoshima`、`grandcentral`、`unitednations`、`google`、`highline`、`whitney`、`nyt`、`capitol`、`whitehouse`、`washington`、`lincoln`、`mbc`、`hongik`、`nanshan`（微風南山）、`houli`（后里區戶政事務所）、`nationalgallery`（新加坡國家美術館）、`marinabay`（濱海灣金沙）、`gardensbay`（濱海灣花園）、`coconutclub`（椰子俱樂部）、`luchaloco`（Lucha Loco）、`andomuseum`（安藤博物館）、`naoshimanew`（直島新美術館）、`benesse`（倍樂生之家 美術館）、`sugimoto`（杉本博司藝廊）、`leeufan`（李禹煥美術館）、`chichu`（地中美術館）、`teshima`（豐島美術館）、`kagawa`（香川縣廳舍東館）、`takinomiya`（瀧宮站）、`mimoca`（豬熊弦一郎現代美術館）、`kihinkan`（舊福岡縣公會堂貴賓館）、`ohana`（柳川 御花）、`kushida`（櫛田神社）、`starbucks`（星巴克太宰府天滿宮表參道店）、`karidono`（太宰府天滿宮臨時殿）、`kamado`（竈門神社）、`shikashima`（Shikashima Cycle）、`shikaumi`（志賀海神社）、`uminonakamichi`（海之中道海濱公園）、`mojiko`（門司港車站）、`karato`（唐戶市場）、`kameyama`（龜山八幡宮）、`nisshin`（日清講和紀念館）、`akama`（赤間神宮）、`oskmoji`（舊大阪商船）、`tochoji`（東長寺）、`engakuji`（圓覺寺）、`hakata`（JR 博多城）、`bukeyashiki`（松江 武家屋敷）、`hearn`（小泉八雲紀念館）、`matsuejo`（松江城）、`kaguraden`（出雲大社 神樂殿）、`izumotaisha`（出雲大社 本殿）、`hinomisaki`（出雲日御碕燈塔）、`hinomisakijinja`（日御碕神社）、`inasa`（稻佐之濱）、`yaegaki`（八重垣神社）、`kamosu`（神魂神社）、`tsunagarune`（繋がる根）、`tamatsukuriyu`（玉作湯神社）、`yuushien`（由志園）、`adachi`（足立美術館）、`hablamos`（Hablamos）、`kiyomizu`（清水寺）、`ryozen`（靈山觀音）、`kodaiji`（高台寺）、`yasaka`（八坂神社）、`minamiza`（南座）、`kamoyuka`（鴨川納涼床）、`shinpuhkan`（新風館）、`hachijo`（京都車站八條口）、`sagano`（嵯峨野竹林小徑）、`otagi`（愛宕念佛寺）、`daikakuji`（大覺寺）、`kamenoo`（龜山公園河岸）、`snowpeak`（Snow Peak 京都嵐山）、`threehorses`（Three HORSES 咖啡店）、`kyocera`（京都市京瓷美術館）、`heianjingu`（平安神宮）、`ogawa`（小川珈琲 堺町錦店）、`ippodo`（一保堂茶舖）、`aoi`（葵祭 路頭之儀）、`kamigamo`（上賀茂神社）、`shimogamo`（下鴨神社）、`kamiya`（內儀家）、`bluebottle`（Blue Bottle Coffee 京都）、`nanzenji`（南禪寺）、`suirokaku`（水路閣）、`junsei`（南禪寺 順正）、`kaburenjo`（先斗町歌舞練場）。`walkup`（設計圖上的五層公寓）是元件的範例，沒有用在任何一天（3.3）。新模型見 3.6。
- 缺必填欄位或模型不存在時，那一筆不會出現，瀏覽器的 console 會列出缺了什麼。

#### 2.3.3 小事：`little.yml`

```yaml
- date: "2026-11-02"
  kind: shiba               # 模型畫得出來的：shiba
  text: Yen met a Shiba Inu on a walk this week.
```

從 `date` 起七天，今天的建築旁出現這個角色，句子在自我介紹下面，用邊註的字。

### 2.4 首頁內容

| 設定 | 位置 | 預設 | 要一起改 |
|---|---|---|---|
| 分頁標題 | `index.md` 的 `title` | `hey, I'm Yen` | |
| 自我介紹：首頁 | `day.js` 的 `BIO` | `Yen decides what gets built, then builds some of it. Writes about how those decisions get made.`（標題下面，一句一行）。外出地點的那天和過去某天沒有 | `scripts/og/build.js`（首頁卡片，第一人稱） |
| 自我介紹：`whoami` | `_includes/about.md` | 第一人稱的五段：第一段自己就要說得清楚，後面是一本書怎麼影響設計、為什麼網站都是建築、對電腦的興趣從哪裡來、怎麼走進人機互動。最後是兩張照片，寫法和文章一樣（2.5.4），兩張一起放，直式的最好；檔案先縮到長邊 1800px 以內，並去掉拍攝地點。Markdown，空一行就是新的一段。連到去過的地方寫 `#past-YYYY-MM-DD`（那天第二棟加 `-2`） | `_config.yml` 的 `description`（和第一段說同一件事）。換工作時和上一列一起看 |
| 社群連結 | `day.js` 的 `LINKS` | github、linkedin、x，在 `whoami` 的第一段後面 | `seo.html` 的 `sameAs`、`_config.yml` 的 `author.twitter` |
| 所在城市 | `sky.js` 的 `HOME`、`TRIPS` | `HOME`：台北（緯度、經度、時區 +8）。`TRIPS`：新加坡，2026-11-15 到 11-22 | 出國時只在 `TRIPS` 加一列：`from`、`to`（第一天和最後一天，當地日期）、`name`、`short`、`lat`、`lon`、`tz`。那幾天的時間、天空、影子、標題上方的城市和座標用那個城市，隔天自動回 `HOME`。分享卡片也跟著換；天色圖一律用 `HOME` |
| 假日 | `scenes.js` 的 `HOLIDAYS` | 元旦、228、兒童節、勞動節、教師節、國慶、光復節、行憲紀念日 | 分享卡片也用它 |
| 作息表 | `day.js` 的 `WEEKDAY`、`RESTDAY` | 見「Where's Yen」 | |
| 指令盒的按鈕和指令 | `day.js` 的 `CHIPS`、`COMMANDS`、`ALIASES` | About Yen、Notes、Work、Where's Yen、Clear | 樣式：`day.css` 的 `.dock`、`.cmdbar`、`.term` |

#### 今天的建築

建築是「今天在哪裡過」（「現在在哪」看 Where's Yen）。`day.js` 的 `todayPlace`、`todayScene` 依序判斷：

| 順序 | 條件 | 建築 |
|---|---|---|
| 0 | `days.yml` 有今天的日期（好幾筆時用最後一筆） | 那棟建築。Timeline 的今天也是它，名稱照 `days.yml`；今天較早的幾筆排在它前面 |
| 1 | 打卡說今天和平常不一樣（3.5） | 週末、假日在辦公室打過卡 → 辦公室。平日打過「家」（任何時間）、之後沒去辦公室 → 家 |
| 2 | 週末、`HOLIDAYS` | 家 |
| 3 | 其他平日 | 辦公室 |

- 出國（`sky.js` 的 `TRIPS`）而且 `days.yml` 沒有今天：建築照上表（家或辦公室），標題改成 `Yen is in Singapore today.`。要換成當地的建築：外出打卡選「當成今天的建築」（3.5、3.6）。
- 農曆假日、請假、補班不用改程式。週末補班：抵達公司就變成辦公室。平日沒上班、人在家：平日 10:30 的自動化會打一次「家」，在那之前先顯示辦公室。平日沒上班、人不在家：自己按一次「打卡：家」，任何時間都可以，到那天結束。
- 平日的「家」就是「今天不進辦公室」。所以不要做「抵達家」的自動化：下班到家時，它會把今天改成在家。
- 分享卡片也照這張表，在下一次重畫時換（3.2）。

#### Where's Yen

| 順序 | 條件 | 說什麼 |
|---|---|---|
| 1 | 今天有外出打卡 | `Yen spent part of today {label}, Taipei.`，到那天結束。不說時間，也不說「現在」 |
| 2 | 人在 `TRIPS` 的城市 | `It's HH:MM in Singapore. Yen is away from Taipei until 22 Nov.` |
| 3 | 其他 | 作息表 |

作息表（平日）：00–07 asleep · 07–09 on the way to the office · 09–12 at the office · 12–13:30 lunch · 13:30–18:30 at the office · 18:30–19:30 on the way home · 之後 at home。今天是家的日子用 `RESTDAY`。

#### 指令盒和 terminal

指令盒（`home.html` 的 `#dock`）固定在畫面底部，首頁和過去某天才有。Timeline（`day.css` 的 `body.tl-in .dock`）、作品、文章（`body.reading .dock`）沒有：那裡的 `/` 也不作用，用頂部左右的字或 Esc 離開。

| 項目 | 規則 |
|---|---|
| 一行 | 中：按鈕（`.cmdbar`）。右：`/` 鍵帽（`.key`）。電腦上和內容一樣寬（約 410px，出現 `Clear` 時約 475px），手機上是螢幕寬減 32px |
| 打字 | 按 `/`，或點這一行按鈕以外的任何地方（包括鍵帽）：整行換成輸入框（`openDock`，`.dock.typing`），外框稍微變深，沒有橘色。點到別處、按 Esc 或鍵帽收回 |
| 手機 | 鍵帽的可點範圍比看到的大，`Clear` 是 `×`。離左右邊緣至少 16px，不左右捲動，不會和返回手勢打架 |
| `Clear` | terminal 有輸出時才出現（`.has-log`） |
| 輸出 | 出現在首頁的下面（`.term`），第一次執行指令才打開（`openTerm`）。沒有外框和底色，方格線到這裡淡出，就是一張紙 |
| 誰用什麼字 | terminal 自己說的話（指令、回覆、紀錄、錯誤、`help`）是小而淡的等寬字，行距緊。只有「要讀的」用襯線字：清單的標題、`whoami` 的自我介紹（`.say`） |
| 開過的紀錄 | 打開作品、文章後留兩行：`> open …`、`opened <標題>`（`.rec`）。連續打開同一篇只留一筆 |
| 執行指令 | 三拍：捲到頂部那條線下方 → 一個字一個字打出指令 → 輸出一列一列淡入（`run`、`focusLine`、`reveal`） |
| `help` | 只列 `whoami`、`ls notes`、`ls works`、`whereis yen`、`clear`。`timeline`、`cd ~`、`ls`、`open …` 也能用，但不列出來（畫面上有按鈕） |
| 清單 | 像書目：年份或日期、標題、一行淡色的說明，中間只有留白。點一列立刻打開，不打字，清單還在出現時也可以點（施工中的作品不能點，2.3.1）。⌘／Ctrl 點或中鍵點：在新分頁打開 |
| `clear` | 清空、捲回頂端、收起來（`clearTerm`）。從其他畫面回到首頁時也清空；從清單打開的，回來時（`← Work`、`← Notes`、Esc、上一頁）清單還在 |

#### 閱讀畫面

作品和文章是同一張紙：同樣的欄寬、字、邊註（`day.js` 的 `openSheet`、`type.css` 的 `.read`；2.5.4）。畫面上只有內容、左上角一個返回、右上角安靜的時間，沒有指令盒。

- 文章的內容只有一份：`openNote` 讀文章頁本身，把裡面的 `<article class="read">` 拿來用。讀不到時直接打開文章頁。作品由 `openWork` 用 `works.yml` 組成同樣的形狀。
- 返回只有一個地方（`goBack`）：從清單打開的寫 `← Notes`、`← Work`，回去時清單還在，剛讀的那一列反白再退掉；從連結打開的寫 `← Today`，回到今天。文末的返回和 Esc 一樣。
- 直接打開文章頁：同樣的紙、同樣的頂部（`← Today` 連到首頁）、同樣的浮現。

### 2.5 外觀

**共同規則：系統設定「減少動態效果」時，所有動畫都直接跳到結果。**寫在 `type.css` 最後一條規則，首頁和文章頁都適用，新加的動畫自動遵守；用 `day.js` 寫的動畫要自己先看 `still()`。

#### 2.5.1 顏色：上面是天空，下面是地面

首頁分成兩塊，中間一條地平線：

```
┌──────────────────────────────┐
│ 天空：台北現在的太陽           │  sky.js SKY_STOPS
│            ▟█▙               │
├───────────┤██├──────────────┤  地平線（--horizon）
│          ▟████▙              │
│ 地面＝頁面：白天是紙，          │  sky.js BG_STOPS
│ 晚上是有方格線的製圖桌          │
└──────────────────────────────┘
```

Timeline 沒有天空，整頁都是地面。作品和文章有自己的紙（下面的「閱讀的紙」）。所有顏色只有一個來源：`sky.js` 依太陽高度算出來，寫成 CSS 變數（`paintPage`、`paintSky`）。

| 變數 | 白天 | 深夜 | 用在 |
|---|---|---|---|
| `--bg` | `#F4F1EA` | `#151920` | 頁面 |
| `--sheet` | `--bg` 往白一半 | `--bg` 亮一點 | 指令盒、作品裡畫的產品畫面 |
| `--ink` | `#1A1918` | `#EAE5DC` | 標題、內文 |
| `--ink-soft` | `#6E6A63` | `#8A93A2` | 副標、日期、座標 |
| `--accent` | `#E04F26` | `#E87442` | 記號：圓點、指針、選中的底線 |
| `--accent-ink` | `#B33F1E` | `#E87442` | 橘色的**小字**。`--accent` 在紙上的對比只有 3.5，小字要 4.5 |
| `--night` | 0 | 1 | 方格線的濃度：日落 0，太陽到 −8° 是 1 |
| `--dusk`、`--lit`、`--sun` | 0、0、1 | 1、1、0 | 建築的顏色、燈、影子（④） |

- 線、邊、底色不寫死，用 `color-mix()` 從 `--ink` 混出來：`--edge`（22%）、`--press-soft`（7%），在 `day.css` 的 `:root`；`--hair`（15%，髮絲線）、`--faint`（65%，淡色的字），在 `type.css`。
- 字的顏色一律由 `colours` 檢查：任何太陽高度，對比都在 4.5 以上。
- 兩個樣式檔 `:root` 裡的顏色只給還沒有程式時用（白天那一組）。改白天的顏色時一起改：`sky.js`、`day.css`、`site.css`、`seo.html` 的 `theme-color`。分享卡片的字有自己的顏色（3.2）。

**閱讀的紙**（`sky.js` 的 `READING`、`paintReading`；`type.css` 的 `body.reading`）：作品和文章不用上面的 `--bg`，黃昏的紫色才不會跑到文字後面。

| | 白天 | 天黑後 |
|---|---|---|
| 紙 `--read-bg` | 暖白 `(246, 242, 233)` | 墨色的紙 `(28, 27, 29)` |
| 字 `--read-ink` | `(35, 32, 29)` | 暖灰 `(205, 197, 184)` |

兩張紙都混進 6% 當時的天空。和首頁的字同一刻換（`colours` 的 `dark`），紙和字一起換。瀏覽器上方那一條也用這張紙的顏色（`setReading`）。

唯一的輸入是所在城市（`sky.js` 的 `CITY`：`HOME`，或今天在 `TRIPS` 裡的城市）現在的太陽位置：

```mermaid
flowchart LR
  S["太陽高度<br/>sky.js sunAt"] --> B["① 頁面<br/>BG_STOPS → bgFor"]
  B --> T["② 文字的顏色<br/>TEXT → colours / fit"]
  S --> K["③ 天空<br/>SKY_STOPS → skyFor"]
  S --> L["④ 建築的光<br/>paintSky → iso.css<br/>影子：scenes.js lightFor"]
```

![頁面跟著太陽高度變](scripts/sky/sky.svg)

改了 `BG_STOPS`、`SKY_STOPS`、`TEXT` 或 `colours`：執行 `node scripts/sky/draw.js` 重畫上面的圖，和 `sky.js` 一起 commit。

**① 頁面**（`sky.js` 的 `BG_STOPS`）：九個顏色點，兩點之間連續漸變。

| 太陽高度 | −18° 以下 | −9° | −4° | −0.6° | −0.4° | 0° | 5° | 14° | 28° 以上 |
|---|---|---|---|---|---|---|---|---|---|
| 顏色 | `#151920` | `#1b1f2b` | `#2f2a3f` | `#5c3949` | `#ead7cb` | `#e8d5c8` | `#f2e7d7` | `#f4f1ea` | `#f4f1ea` |
| 名稱 | 深夜 | 夜藍 | 黃昏紫 | 梅紫 | 轉亮 | 日出日落 | 晨光 | 白天 | 正午 |

- 約 −0.5° 從暗換成亮（`colours` 的 `dark`：亮度 < 0.55）。
- 梅紫（−0.6°）是玫瑰色地平線下面的地面，緊接著在 −0.4° 轉亮。**暗和亮之間要用兩個很近的點直接換**：慢慢漸變會經過灰色，被 `colours` 壓暗後變成濁的灰褐色。
- 中間亮度的顏色，`colours` 會把它推暗或推亮（圖上「設定 → 實際」色號不同的就是）。**新的顏色點要選夠暗或夠亮的。**

**② 文字的顏色**（`sky.js` 的 `TEXT`、`fit`）：頁面亮用 `TEXT.day`，頁面暗用 `TEXT.night`。對比不夠時，`fit` 把顏色往深或淺移到夠清楚為止。頂部那一行在天空上時，用同樣的方法依天頂的顏色算（`--sky-ink`、`--sky-soft`、`--sky-accent`）。

**③ 首頁的天空**（`sky.js` 的 `SKY_STOPS`、`skyFor`、`paintSky`；`day.js` 的 `placeSky`；`day.css` 的 `.sky`、`.ground`）

- 從頁面最上面的天頂漸變到地平線，然後停住，下面就是頁面。**地平線的天空色不能和 ① 的頁面色一樣**，不然線會不見。
- 地平線在建築自己的地面後角（`iso-svg.js` 的 `draw` 算出 `horizon`），所以每棟建築的高度不同。影子也只畫到這條線。
- 漸層的中間色不是直接混色：藍色的天頂和桃色的地平線直接混會變灰。`sky.js` 的 `between` 把中間色的鮮豔度補回兩端的平均（`--sky-mid`）。
- 早上（太陽在東邊）和下午（西邊）各一組顏色；太陽在地平線下兩組相同。

| 太陽高度 | 早上：天頂 → 地平線 | 下午：天頂 → 地平線 |
|---|---|---|
| −18° 以下 | `#0c111c` → `#1e2e48` | 同左 |
| −9° | `#121730` → `#343a62` | 同左 |
| −4° | `#1b1e44` → `#8f5f82` | 同左 |
| 0° | `#8fa4cf` → `#f2bda3` | `#8a8fbf` → `#f0a98a` |
| 10° | `#aac2dc` → `#eedcce` | `#a8b6d4` → `#f4d0aa` |
| 25° | `#b2cbdf` → `#e0e7e2` | `#bccddc` → `#e5e5d8` |
| 50° 以上 | `#aac7e2` → `#dae7e8` | 同左 |

- 天頂也經過 `colours`，所以**新的天頂顏色要選夠暗或夠亮的**。
- 星星：太陽 −6° 淡入、−12° 全亮（`--stars`）。固定的亂數種子，每晚位置一樣，少數是小十字。
- 晚上的地面：方格線（`assets/grid.svg`）跟著 `--night` 出現。建築下面的暖光畫在建築自己的 SVG 裡（`iso.css` 的 `.iso-halo`），跟著 `--lit`。

**④ 建築的光**：每個顏色都帶著白天和晚上兩個值，`iso.css` 依下面三個變數混合，不用重畫 SVG。變數由 `sky.js` 的 `paintSky` 依太陽高度算。

| 光 | 什麼時候 | 變數 |
|---|---|---|
| 顏色從白天換到晚上 | 太陽 5° 開始，−6° 全黑 | `--dusk` |
| 窗戶、燈、招牌、建築周圍的暖光 | 3° 開始亮，−5° 全亮。每扇窗亮的時間不同 | `--lit` |
| 影子的深淺 | 10° 以上最深，日落時消失 | `--sun` |
| 影子的方向和長度 | 跟著太陽方位，每分鐘和倒轉時都更新 | 不是變數：`scenes.js` 的 `lightFor`（`sx`、`sy`）→ `Iso.cast` |

#### 2.5.2 建築

| 設定 | 位置 | 預設／規則 |
|---|---|---|
| 首頁建築的大小 | `day.js` 的 `fitBuilding` | 盡量大：高是 `.stage` 的 97%；寬最多是畫面的 46%（手機 94%），上面才留得住天空。最多 2.4 倍 |
| 說明的高度 | `day.js` 的 `fitWords` | 有好幾年可以切換時，保留最長那一年的高度，切換時建築不會跳動 |
| Timeline 的建築 | `day.js` 的 `tlScale`、`placeDays` | 全部同一個比例，最多 1.6 倍。中間是白天的顏色，左右是線稿。兩棟之間留 64px（手機 26px） |
| 線的粗細 | `iso.css` 的 `--w1`、`--w2`、`--w3` | 外輪廓 1.15、窗框和細節 0.75、最淡的紋理 0.5。`w: 4` 的線只在線稿出現（用在 Logo 這種只有顏色的圖案）。放大縮小都不變；`.thumb`（`day.css`）和分享卡片（`card.html`）各有自己的值 |
| 顏色 | `iso-svg.js` 的 `MATS` | 見 3.3「材質」 |
| 地上的影子 | `iso-svg.js` 的 `SHADOW_REACH`；`iso.css` 的 `.iso-cast` | 6：高樓的影子最多約 6 個單位長，才不會跑出畫面。濃度 0.2 |
| 說明上方的空間 | `day.css` 的 `.caption` 的 `padding` | 8–24px，跟著畫面高度 |
| 會動的細節 | 模型裡的 `walker`、`cyclist`、`animal`、`vehicle`、`flag`、`ferris`、`birds`、`ripples`、`steam`、`fire`、`cat`（`iso-svg.js`），晚上還有燈塔的閃光（`lighthouse`） | 只在首頁動。Timeline、縮圖、分享卡片只留下靜止的旗子、摩天輪，和加了 `stay: true` 的人與車（葵祭的隊伍）。打開 Timeline 或文章時暫停 |

**建築站的地**：每個模型自己畫（`m.slab`），所以大小、路面、草地都寫在模型裡。

**家**（`scenes.js` 的 `SCENES.home`）

| 部分 | 規則 |
|---|---|
| 房子 | 兩層的鋁板盒子，+x、+y 兩面剖開看得到室內。有自己的人行道和行道樹。晚上室內的顏色變暖（`warm`） |
| 書牆 | 每篇文章把一本灰書換成彩色的書，從最上層左邊開始 |
| 柴犬 | 在人行道上來回走 |
| 貓 | 坐在沙發椅背上搖尾巴 |

Timeline 的靜止版沒有柴犬和貓。

#### 2.5.3 介面

| 設定 | 位置 | 預設 |
|---|---|---|
| 字型 | `type.css` 的 `--serif`、`--serif-zh`、`--sans`、`--mono`；載入在 `fonts.html`（Google Fonts）和 `assets/fonts/` | 見「字型」 |
| 首頁字級 | `day.css` 的 `.name`、`.caption .note` | 標題 36–62px（360px 以下的手機 35px）；過去的地方小一點。自我介紹 18px 襯線字（手機 16.5px）；過去某天的那句話、小事用邊註的字（`.mnote`） |
| 地名的中文 | `day.js` 的 `namesOf`；`day.css` 的 `.zh` | 在英文下面自己一行，不影響英文的字級和換行。16–21px、次要的灰色 |
| 標題上方的城市 | `day.js` 的 `capGeo`；`day.css` 的 `.geo-tag` | `Taipei  25.03° N  121.56° E`。座標只到小數 2 位（約 1 公里） |
| 往年今日的標籤 | `day.js` 的 `whenTag`；`day.css` 的 `.past-tag` | 淡色的「幾年前・日期」 |
| 頂部那一條 | `type.css` 的 `.top`（外框，共用）、`day.css` 的 `.top`（天空上的顏色）；`home.html`、`default.html` 的 `.top` | 高 61px（`--top-h`），下面一條 1px 的線。首頁在天空上時是透明的，捲過地平線或打開別的畫面時是頁面色（`.on-ground`）。讀作品、文章時，捲動後才出現那條線（`.moved`） |
| 右上角的 Today／Timeline | `day.css` 的 `.view`、`.view-go`；`day.js` 的 `setView` | 見「頂部那一條」 |
| 弧形刻度 | `day.js` 的 `ARC`、`paintArc`；`day.css` 的 `.arc` | 見「倒轉今天」 |
| 指令盒 | `day.css` 的 `.dock`；高度 `--dock-h`（盒子 58px 加上下留白） | 見 2.4「指令盒和 terminal」 |
| 倒轉今天 | `day.js` 的 rewind 區段；`day.css` 的 `.arc` | 見「倒轉今天」 |
| 轉場 | `day.js` 的 `lightRow`、`reveal`、`openTl`、`leaveTl`；`type.css` 的 `.fade` | 見「轉場」 |
| Timeline | `day.js` 的 `TL`、`paintTl`、`turnTo`、`renderRuler`、`turnDate`、`handTl`、`glideTl`、`feel`、`click`、`MOVE`；`day.css` 的 `.tl-cap`、`.ruler` | 見「Timeline」 |
| 分頁圖示 | `assets/favicon.svg`；`sky.js` 的 `iconSvg`、`ICON_MS`；掛載在 `seo.html` | 見「分頁圖示」 |
| 作品頁 | `day.js` 的 `openWork`、`panelOf`；`day.css` 的 `.panel`；其他和文章共用（`type.css`） | 見 2.5.4 |

**字型**：三種字，各做一件事。

| 用在 | 英文、數字 | 中文 |
|---|---|---|
| 要讀的：首頁大標和自我介紹、地名、清單的標題、作品和文章的標題與內文 | Source Serif 4（`assets/fonts/`） | Noto Serif TC |
| 說明的：日期、副標題、圖說、邊註、按鈕 | Inter | Noto Sans TC |
| 儀表：時鐘、座標、尺規、terminal、程式碼 | JetBrains Mono | Noto Sans TC |

- Source Serif 有兩組名字：`Source` 給英文，`Source In Han` 給中文句子裡的英文和數字。後者只含字母、數字和一般符號，所以引號、破折號、刪節號在中文裡是全形的。
- 斜體：英文用真的斜體，中文直接傾斜。

**分頁圖示**：30° 的等角屋頂，上面是天空，下面是頁面。`viewBox` 64，圓角 12，線寬 3.6。

| 版本 | 什麼時候看到 | 顏色 |
|---|---|---|
| 動態（`sky.js` 的 `iconSvg`） | 每一頁，`<head>` 裡就換上 | 和頁面同一組：`--sky-top`、`--sky-horizon`、`--bg`、`--ink`。兩顆星跟著 `--stars` 出現。跟著天色，不跟著瀏覽器的深色模式 |
| 靜態（`assets/favicon.svg`） | 程式還沒跑，或關掉 JavaScript | 寫死的兩組，依瀏覽器的淺色、深色模式 |
| 點陣（`favicon.ico`、`apple-touch-icon.png`） | 不支援 SVG 圖示的瀏覽器、iOS 主畫面 | 靜態版的淺色那組。iOS 那張是方的，圓角由 iOS 切 |

- 最多每 200 ms 換一次（`ICON_MS`），倒轉時不會每一格都重畫；顏色沒變就不換。
- 改形狀時，`assets/favicon.svg` 和 `iconSvg` 兩份**要一起改**。改了 `assets/favicon.svg`：執行 `node scripts/icon/build.js`（需要 Playwright：`npm install playwright`），三個檔一起 commit。

**頂部那一條**：左、中、右三格，中間一定在畫面正中央。

| 畫面 | 左 | 中間 | 右（`setView`） |
|---|---|---|---|
| 今天的首頁 | YEN LAI | 時間 `HH:MM:SS`、星期 | `● Today`，指到時 `● Today → Timeline`。點了打開 Timeline |
| 倒轉今天時 | YEN LAI | 倒轉到的時間 | `● Now`（橘色）。點了回到現在 |
| Timeline | YEN LAI | 空白（日期只在尺規的指針上） | `Timeline`，指到時 `Timeline → Today`。點了回到今天 |
| 過去某天（`#past-`） | YEN LAI | 時間、星期 | `Past`，指到時 `Past → Today`。點了回到今天（點建築回 Timeline） |
| 作品、文章（首頁裡，或獨立的文章頁） | `← Work`／`← Notes`（從清單打開的），或 `← Today` | 空白 | 時間 `HH:MM`，不能點 |

- 右上角只有一顆按鈕，純文字、沒有外框：平常寫現在的畫面，滑鼠指到或鍵盤移到時往左展開，寫出會去哪裡。觸控裝置沒有「指到」，所以一直留一個很淡的 `→`。左右兩欄的寬度固定，展開時中間的時鐘不會動。
- YEN LAI、`→ Today` 都回到今天（`goToday`）。作品、文章的左上角用 `goBack`（2.4「閱讀畫面」）。
- 右上角的按鈕在作品、文章沒有：讀的時候只留一個返回。
- 數字像翻牌一樣捲到下一個（`sky.js` 的 `rollClock`）。首頁由 `day.js` 的 `secondTick` 呼叫，文章頁由 `post.js` 的 `tick`。
- 時間旁邊的字換掉時交叉淡入淡出（`headerNow`、`.when .face`）。進 Timeline 時整塊淡出，離開時淡入。

**可以按的東西**

| 狀態 | 樣子 |
|---|---|
| 滑鼠指到 | 按鈕：7% 墨色的底（`--press-soft`，只在有滑鼠的裝置）。連結：底線變深 |
| 清單選中 | 整列淡淡的底（`--press-soft`），左右多 14px（`.ls .lit`）。滑鼠指到只有標題出現底線 |
| 鍵盤移到 | 橘色的框 |

**倒轉今天**（只在今天的首頁，範圍是今天 00:00 到現在）

時間只寫在一個地方：頂部的時鐘（停在黎明、日出、日落、黃昏時，星期後面加上名稱，例如 `Tue · sunset`）。

| 操作 | 結果 |
|---|---|
| 在建築下面的**弧形刻度**上拖或點 | 位置就是時間：最左 00:00，中間 12:00，最右 24:00。點現在之後的位置 → 回到現在 |
| 點弧線下面的 `dawn`、`sunrise`、`sunset`、`dusk` | 滑到那個時刻。還沒到的時刻不能點 |
| 在建築上左右拖 | 細調：往左是更早，慢拖 1 px 1 分鐘 |
| 快速點一下建築 | 打開 Timeline |
| 鍵盤（Tab 到弧線） | `←` `→` 15 分鐘，加 Shift 1 小時，Home 到 00:00，End 回到現在 |
| 點 Now，或放著 60 秒（`IDLE_BACK`） | 回到現在 |

**弧形刻度**（`day.js` 的 `ARC`、`paintArc`、`wakeArc`、`restArc`、`scrubTo`；`day.css` 的 `.arc`）：在建築正下方。每 2 小時一個刻度，中午的長一點。橘色指針在現在的時刻，還沒到的時間比較淡。

| 狀態 | 弧線下面 | 什麼時候 |
|---|---|---|
| `.hint` | `← DRAG TO REWIND LIGHT →` | 還沒倒轉過（`localStorage` 的 `rewound`）。倒轉一次後不再出現 |
| `.on`、`.away` | 四個時刻的按鈕 | 時間在動，或停在過去的時刻。倒轉過以後，滑鼠指到弧線也會出現 |
| 都沒有 | 空白（高度保留，版面不會跳） | 在現在 |

| 參數 | 預設 | 意思 |
|---|---|---|
| `SUN_MARKS` | 黎明、黃昏（−4°）、日出、日落（0°） | 四個時刻，也是吸附點 |
| `SNAP` | 8 分鐘 | 在建築上拖時，吸附點前後多遠會停住 |
| `PULL` | 10 px | 多拉多少才離開吸附點 |
| `GAIN_MAX` | 8 | 在建築上拖得最快時每 px 幾分鐘（最慢 1） |
| `FLING_MAX` | 0.9 | 放開後繼續滑的最快速度（分鐘／毫秒） |

- 跟著變的：天空、頁面的顏色、建築的顏色、燈和影子的方向，每一格都算（`relight`、`minuteMs`）。真正的時間 `state.minute` 不變，Where's Yen 還是說現在。
- 離開首頁（Timeline、過去某天、作品、文章）就回到現在（`resetAt`），所以時鐘和天色永遠是同一個時刻。
- 過去某天的首頁（`#past-`）沒有倒轉，在建築上左右滑是切換年份（`drag.mode`：`time`／`h`）。

**轉場**

| 動作 | 樣子 |
|---|---|
| terminal 的輸出 | 一列一列往上浮現 |
| 清單點一列 | 那一列淡淡反白 0.11 秒再打開 |
| 打開作品、文章 | 紙從首頁上面淡入 0.5 秒，內容往上浮 12px。換到下一篇時直接換 |
| 進出 Timeline | 今天的文字先退開，Timeline 的文字才出現。建築從首頁移到 Timeline 的中間，0.48 秒（`MOVE`），一邊換成白天的顏色 |
| Timeline 換一天 | 建築和尺規一起滑，約 0.3 秒彈到定位。舊的那棟離開指針時褪回線稿，新的那棟停下後從地面往上著色 0.8 秒（`inkDay`、`day.css` 的 `.ink.rise`） |

**Timeline**

每件事只寫一次：建築下面只有地名和 `城市, 國家`，日期只在指針上面，總計在最底下。那天的故事點建築進去看。

- 選中的建築在正中間、彩色。左右是前後幾天的建築：線稿（同一張 SVG 加上 `.is-linework`，不用另外畫；3.3）。點一棟就滑過去。線的顏色在 `iso.css` 的 `--pen`：白天 `#7E786E`，晚上 `#5A6475`。
- 線稿一次畫一棟，近的先畫，左右各 `NEAR` 天；滑動時不畫新的（`drawNext`），慢的手機才不會卡。
- `城市, 國家`（`cityOf`、`countryOf`）：城市和國家同名時只寫一次（`Singapore`）；華盛頓寫 `Washington, D.C.`。
- 最底下的 `14 DAYS KEPT · 19 PLACES · 4 COUNTRIES` 自動算。
- 選中的建築是白天的顏色（`iso.css` 的 `.is-print`），不跟著太陽變，也沒有行人：這一頁是收藏的標本。底是方格紙，晚上線條濃一點，到尺規上面淡出。

**尺規**（`renderRuler`、`day.css` 的 `.ruler`）：像游標卡尺，兩條軌道在固定的橘色指針下面滑動，沒有外框，兩端淡出到紙裡。

| 軌道 | 樣子 |
|---|---|
| 上：日刻度（`.ticks`、`.mark`） | 等距的細線。每棟建築一條長一點的，最舊的在最左邊。刻度是「一筆紀錄一格」，不是真實的日曆天數；沒有紀錄的年份不會出現 |
| 下：年份（`.yr`） | 每年一段 2px 的線，換年的地方斷開 10px（`YEAR_GAP`）。指針所在的年份是墨色，其他年份的線是 22% 墨色、數字是 `--ink-soft`。年份寫在那一段「看得到的部分」的中間 |

- 指針上面的日期 `2026 · DEC 24`（`turnDate`）：數字和月份像翻牌一樣捲到定位。換年時年份變橘色 0.35 秒。
- 建築和尺規由同一個數字決定位置：`TL.pos`（指針在第幾筆，可以有小數）。拖曳、慣性、按鍵都只改它，`paintTl` 照著畫。

| 操作 | 結果 |
|---|---|
| 在建築或尺規上左右拖 | 手指按著的那一個 1:1 跟著走，另一個跟上。放開後滑一段，彈到最近的一筆 |
| 在建築上短短拉一下（超過 40px） | 換一棟 |
| 觸控板兩指左右滑 | 同樣跟著走。用觸控板自己的慣性，停下時吸到最近的一筆 |
| 點尺規上的刻度、點旁邊的建築 | 滑到那一筆 |
| `←` `→`；在尺規上按 Home、End | 前後一筆；最舊、今天 |

| 參數（`day.js`） | 預設 | 意思 |
|---|---|---|
| `TL.step`（`renderRuler`） | 80px（手機 60px） | 兩筆之間的距離。`day.css` 的 `--step` 由它寫入，不用另外改 |
| `FLING` | `ms: 200`、`days: 5` | 放開後照放開時的速度再滑多久；一次最多滑幾筆 |
| `SPRING` | `w: .02`、`z: .76` | 最後半格的彈簧。`w` 越大越快；`z` 越小彈得越多（1 是不彈） |
| `DETENT` | `px: 14`、`ms: 50` | 換年的斷口：手指在前後幾 px 內會覺得卡一下；自己滑過時停多久 |
| `NEAR` | 8 | 左右先畫好幾天的線稿 |

- 過一筆震動 6 毫秒、換年 16 毫秒，加上 8 毫秒的錶冠聲（`click`、`wakeClick`）：過一筆是高的，換年是低的。聲音用程式合成，沒有音檔；瀏覽器規定要先點過或按過鍵才能出聲。iPhone 的 Safari 不支援網頁震動，只有聲音，靜音模式時沒有聲音。
- 系統設定「減少動態」時：沒有慣性、彈跳、斷口、震動和聲音，直接切到那一筆。

#### 2.5.4 文章頁和作品頁

一份樣式，三個地方都一樣：首頁裡打開的文章、獨立的文章頁、作品頁。樣式在 `assets/css/type.css`，程式在 `assets/js/read.js`。改了以後用樣式測試頁看（第 1 節「注意事項」）。

| 設定 | 位置 | 預設 |
|---|---|---|
| 欄寬 | `type.css` 的 `--measure` | 一欄置中，62 個字元寬，至少 600px（中文一行約 33 字） |
| 英文內文 | `--read`、`--read-lh` | 18.5px（手機 18px），行高 1.75 |
| 中文內文 | `--read-zh`、`--read-zh-lh` | 18px（手機 17.5px），行高 1.7，字距 .02em |
| 日期、圖說、邊註的字 | `--note` | 13.5px，65% 的墨色 |
| 標題下面那一行 | 文章 `default.html`、作品 `openWork` 的 `.read-meta` | 文章：日期 · 副標題 · 閱讀時間。作品：年份 · 角色 · 外部連結。閱讀時間用 `read.js` 的 `RATE`：中文一分鐘 400 字，英文 230 字 |
| 文末 | `.read-foot` | 一條髮絲線，左邊返回，右邊下一篇（清單的順序，最後一篇接回第一篇） |
| 顏色 | `sky.js` 的 `READING` | 見 2.5.1「閱讀的紙」。列印時一律白底深字（`site.css`） |
| 單張圖片 | `type.css` 的 `.post-fig`；`read.js` 的 `setPictures` | 和內文同寬。直式（高 > 寬 × 1.1）是 62%（手機 80%）。圖說站在旁邊，不夠寬時在下面 |
| 並排圖片 | `type.css` 的 `.post-gallery` | 同一段有兩張以上時並排，合起來和內文同寬，間距 20px。手機（≤ 700px）上下排。圖說在各自的下面。`whoami` 的照片用同一套，但手機上也並排，並裁成一樣高的 3:4（`day.css` 的 `.result .post-gallery`），點開看得到整張 |
| 圖片放大 | `type.css` 的 `.lb`；`read.js` 的 `openLarge` | 頂部那一條留著，左邊是 `← Back`。圖說和張數站在圖的右邊，像邊註；寬度不到 900px 時在圖的下面（橫放的手機從 640px 起在右邊，`BESIDE`）。在右邊時，同一頁的圖共用一樣大的框，換下一張時箭頭不會跑位。圖從原本的位置放大，關掉時縮回去（`fly`，420 和 300 毫秒）。`← Back`、Esc 或點一下關閉，左右鍵、箭頭或滑動切換 |

**邊註**（`read.js` 的 `setFootnotes`、`place`；`type.css` 的 `.mn`）：文章的註腳、圖說、作品的 `marginalia` 是同一種東西，站在它說的那一段右邊。

| 畫面寬度 | 樣子 |
|---|---|
| 1120px 以上（`RAIL`） | 在右邊，寬 200–240px（`--note-w`），離內文 40–56px（`--note-gap`），第一行和那一段對齊。兩則太近時，後一則往下讓 16px（`NOTE_GAP`） |
| 比較窄 | 註腳收起來，點數字才在那一段下面打開；其他的直接放在段落下面 |

改欄寬、邊註寬或間距時，三個要一起算：`1120 ≥ 欄寬 + 2 ×（間距 + 邊註寬）`。

**中文和英文混排**（`read.js` 的 `setScripts`）：寫的時候什麼都不用標。每一段自己判斷是中文還是英文，換成那個語言的字、字級、行距和標點；英文句子裡的中文詞也會單獨處理。

### 2.6 介面語言

介面全部是英文，文章頁也是。文章和作品的內容用它自己的語言（`lang`，2.2、2.3.1）。只有三個例外：

| 位置 | 規則 |
|---|---|
| 文章的閱讀時間 | 跟著文章：`4 分鐘`／`4 min` |
| 中文作品的三段標題 | `work.md` 裡寫好的中文 |
| 放大圖片的按鈕（只給螢幕閱讀器） | 跟著瀏覽器的第一語言：`read.js` 的 `t("English", "中文")`，兩種都要寫 |

---

## 3. 流程

### 3.1 寫作與發布

```mermaid
flowchart LR
  A["iA Writer 寫稿"] --> B["Obsidian 整理"]
  B --> C["移到 published/<br/>改名 YYYY-MM-DD-題目.md"]
  C --> D["git push main"]
  D --> E["GitHub Pages 建置上線"]
  D --> F["og.yml 畫分享卡片<br/>放到 og 分支（3.2）"]
  F --> E
```

1. 把檔案移進 `published/`，檔名 `YYYY-MM-DD-題目.md`。
2. 寫好 front matter（2.2）。
3. `git push` 到 `main`。其他都是自動的。

| 寫法 | 規則 |
|---|---|
| 註腳 | 句子後面寫 `[^1]`，文末寫 `[^1]: 內容`。會站在那一段旁邊，所以寫短一點（2.5.4） |
| 圖片 | `![替代文字](/assets/images/檔名.jpg "圖說")`。不寫引號就沒有圖說 |
| 並排圖片 | 兩張以上放在同一段（連續幾行，中間不空行） |

### 3.2 分享卡片（自動）

別人貼網站的連結時出現的圖（1200 × 630）。畫的是**那個時候**的天空、時間和今天的建築，一天重畫 11 次。

```mermaid
flowchart TD
  T["排程：台北 0、3、6、9、12、15、18、21 點的 07 分<br/>和 16:37、17:37、18:37（日落前後）"] --> W["og.yml"]
  P["push 到 main，改到文章、作品、地點<br/>或畫卡片、畫建築的程式"] --> W
  W --> B["node scripts/og/build.js<br/>每張卡片用 card.html 截圖"]
  B --> O["og 分支換成一個新的 commit<br/>（只有圖，沒有歷史）"]
  O --> G["請 GitHub Pages 重建<br/>圖片網址換成新的 ?v=日期-小時"]
```

| 卡片 | 要分享的網址 | 圖檔（`og` 分支） | 內容 |
|---|---|---|---|
| 首頁 | `/` | `home.png` | 城市和時間、`hey, I'm Yen.`、兩行自我介紹。建築在右邊約 45% |
| 作品 | `/works/<slug>/` | `work-<slug>.png` | `WORK · 年份`、`title`、`sub`。建築更近，約 40% |
| 文章 | 文章頁 | `<檔名>.png` | `NOTE · 年份`、標題（和網站同一種襯線字）。右下角只露出建築的上半部。`sitemap: false` 的文章用首頁那張 |

- 作品和文章的網址不用 `/#work-…`、`/#note-…`，因為 `#` 後面的字不會送到伺服器，預覽只會是首頁的卡片。手機的分享選單讀的是 `<link rel="canonical">`，所以 `day.js` 的 `setView` 開關作品和文章時，標題和 canonical 也一起換。
- 天空：和首頁同一套公式（2.5.1 的 `SKY_STOPS`），填滿整張。白天字是墨色；太陽低於地平線 3° 就直接換成深夜的天空、象牙色的字、很淡的星星。中間的顏色太暗也太亮，字讀不清楚，所以跳過。
- 建築：和首頁同一棟（2.4「今天的建築」，包括打卡），只有線稿。牆面填的是同一片天空，所以看起來透明，後面的線不會透出來。晚上亮一到兩扇窗；看得到的地方沒有窗，就亮燈。
- 只留最新的一批：每次重畫，`og` 分支整個換成一個新的 commit，過去的圖不保存。
- 剛發布的文章，等 Actions 的 Share cards 跑完（約兩分鐘）再分享。
- Facebook、LINE、X 會記住抓過的預覽，已經貼出去的連結不會跟著變。之後再貼的連結，多久換新圖由各平台決定。
- GitHub 會停掉 60 天沒有 commit 的 repo 的排程：到 Actions → Share cards 按 **Enable workflow**。
- 不要從 Check in 啟動這個 workflow，也不要在它的紀錄印出建築的名字：執行時間是公開的，會讓人知道打卡的時間（3.5）。
- 手動執行：GitHub → Actions → Share cards → **Run workflow**。

| 設定 | 位置 | 預設 |
|---|---|---|
| 重畫的時間 | `og.yml` 的 `cron`（UTC，台北減 8 小時） | 如上圖 |
| 字的大小、行數；建築從哪裡開始；哪個位置亮燈 | `card.html` 的 `KINDS` | 標題：首頁 124、作品 120、文章 112（中文 84）px，太長會自動縮小 |
| 一棟建築的取景 | `card.html` 的 `VIEWS`（`[放大倍數, 畫面中央在圖上的高度 0–1]`） | 自動算。自動的不好看才加一列，目前有 `studio`、`gardensbay`、`benesse`、`teshima`、`kushida`、`starbucks`、`karidono`、`kamado`、`shikaumi`、`uminonakamichi`、`mojiko`、`nisshin`、`akama`、`tochoji`、`hakata`、出雲那次的 13 棟（`bukeyashiki` 到 `adachi`，`tsunagarune` 除外）和京都那次的 28 棟（`hablamos` 到 `kaburenjo`） |
| 顏色、字型 | `card.html` 的 `:root`、`.night`（字型和 `type.css` 的一樣，換字型時一起改） | 墨 `#1A1918`、象牙 `#F2ECE1`、強調色 `#E04F26`（晚上 `#E87442`）、晚上的線 `#9FB0C7` |

在本機畫（存到 `scripts/og/out/`，不進 git）：

```bash
npm install --no-save playwright && npx playwright install chromium
node scripts/og/build.js                                      # 全部，現在的天空
node scripts/og/build.js --at 2026-12-24T17:05                # 指定時間（台北）
node scripts/og/build.js --scene marinabay --only home        # 換一棟建築；只畫檔名有 home 的
node scripts/og/build.js --title "文章標題" --scene marinabay  # 試一個文章標題（title.png）
```

### 3.3 建築的畫法

```mermaid
flowchart LR
  M["scenes.js 的 SCENES<br/>模型：盒子、窗、樹…"] --> D["iso-svg.js draw<br/>30° 投影、算掉被擋住的線、排前後"]
  D --> S["一張 SVG，四層"]
  S --> A["白天 → 晚上<br/>iso.css + sky.js 的變數"]
  S --> P[".is-print<br/>Timeline 中間、縮圖"]
  S --> L[".is-linework<br/>Timeline 左右的線稿、分享卡片"]
```

**四層**（由下到上，每棟都一樣）

| 層 | 內容 |
|---|---|
| `.iso-shadow` | 地上的影子（白天）、建築周圍的暖光（晚上） |
| `.iso-fills` | 淡彩：頂面偏暖、左面亮、右面深一階 |
| `.iso-lights` | 窗戶、門燈、招牌的光。白天看不到 |
| `.iso-strokes` | 墨線、招牌的字、會動的東西 |

有些建築最上面還有 `.iso-by-night`、`.iso-by-day`（`only`）：各有自己的淡彩、光和墨線，跟著 `--dusk` 在黃昏時出現或消失。Timeline 中間和縮圖永遠是白天，所以只看得到白天的部分。線稿跟著時間變；`.iso-by-day` 裡有 `stay` 的東西時，晚上的線稿也留著它。

- **投影固定 30°**，所有模型用同一套座標：+x 往右下、+y 往左下、z 往上。看得到的是 +y 面（左、亮）、+x 面（右、暗）和頂面。
- **被擋住的線不會寫進 SVG**（`hideLines`）。所以線稿不會透出後面的線，不用靠填色蓋住。
- 線稿不用濾鏡和透明度：填色換成頁面色 `--bg`（分享卡片是天空的漸層），線換成 `--pen`。

**元件**（`iso-svg.js` 的 `Model`，每個函式上面有一行說明）

| 用途 | 函式 |
|---|---|
| 量體 | `isoBox`、`prism`（任意平面）、`cyl`、`loft`（一圈一圈疊起來的形狀；每一圈可以平移，`along: 'x'` 是躺著的，例如馬的身體）、`dome`、`gable`（斜屋頂）、`extrude`、`steps`、`beam`、`rock`（天然石） |
| 立面 | `windowBand`、`curtain`（帷幕牆）、`archWindow`、`facet`（斜面牆上的窗，例如八角塔）、`columns`、`door`、`sign`、`rect`、`patch`、`formwork`（清水混凝土的板縫和螺栓孔）、`lattice`（格子窗）、`noren`（暖簾）、`boarding`（釘著壓條的木板牆） |
| 屋頂 | `tileRoof`（有瓦線或金屬接縫的斜屋頂，兩端可以切角）、`hipRoof`（四面斜的屋頂；加上弧度和翹起的角就是寺廟的屋頂，也能切平成法式斜屋頂）、`karahafu`（神社門廊的唐破風；`gold`：中間的金色飾物）、`gallery`（有屋頂的長廊，可以斜著往上走）、`matsueRoof`（松江老街的屋頂：交錯的瓦、兩端翹起的砂岩屋脊、銅雨槽；由 `tileRoof`、`pantiles`、`hornRidge` 組成）、`parapet`、`rail`、`rooftopTank`、`pergola`、`table` |
| 外牆設備 | `acUnit`、`fireEscape` |
| 神社 | `torii`（鳥居）、`stoneLantern`（石燈籠）、`guardian`（狛犬）、`shimenawa`（大注連繩）、`shide`（紙垂）、`chigi`（屋脊上交叉的千木和鰹木）、`chochin`（紙燈籠，晚上會亮）；出雲大社用的：`greatRope`（神樂殿的大注連繩）、`shrineRoof`（檜皮或銅板的大屋頂，屋簷有弧度）、`ridgeEnd`（屋脊兩端的裝飾）、`crest`（神紋）、`longChigi`（很高的千木） |
| 植栽、街道 | `planter`、`hedge`、`bush`、`tree`（`kind: 'bamboo'` 是竹子）、`bough`（彎曲、越來越細的樹幹或樹枝）、`lampPost`、`bench`、`scooter`、`bicycle`（停著的單車） |
| 燈 | `light`、`lamp`、`glow`、`pool`、`beacon`、`lighthouse`（燈塔：每 20 秒閃兩次白、一次紅） |
| 地面 | `slab`、`lot`、`grid`、`ripples`；`onto`（屋頂上也有影子）；`well`（往下挖的中庭）。`lot` 只用在底板上；墊高的地面上要畫路或草地，用 `rect('z', 高度, …)`，不然會被地面蓋掉 |
| 會動的 | `walker`、`cyclist`（騎單車的人）、`animal`、`vehicle`、`flag`、`ferris`（摩天輪）、`birds`、`ripples`、`steam`、`fire`（篝火）、`cat`、`koi`（池子裡的錦鯉）；不動的人：`sit`（坐著）、`stand`（站著；`robe`：穿長袍的神職、`umbrella`：撐傘） |
| 路上的人和車的選項 | `walker`：`umbrella`（撐傘）、`robe`、`hakama`、`hair`、`parasol`（葵祭的平安時代服裝）。`vehicle`：`car`、`bus`（`band`：車身的色帶）、`train`、`shinkansen`、`boat`、`palanquin`（腰輿）、`oxcart`（牛車）、`rider`（騎馬的使者）。共用：`once`（只往一個方向走）、`stay`（線稿和縮圖也看得到，只用在隊伍這種主角）。`vehicle` 的 `clip`、`behind`：只在一個範圍內看得到、被前面的東西擋住 |
| 只在晚上或白天有的 | `only('night', n => …)`、`only('day', d => …)`：裡面用 `n`、`d` 畫，方法和 `m` 一樣。畫在其他東西的上面，所以前面不能有東西擋住它。例：`SCENES.inasa` 的神迎神事只在天黑後出現，白天是參拜的人 |

零件很多的模型（幾千個面）在 `build` 的第一行寫 `m.fine = 1e-5`（預設 `1e-4`）：後畫的東西會往前浮一點點，零件太多時浮得太高，牆上的線會穿出屋頂。例：`SCENES.izumotaisha`。

範例：`SCENES.walkup` 用到大部分的屋頂和外牆元件，做新模型時可以參考。好幾個模型共用的小東西寫在 `scenes.js` 最上面，例如 `warm`（晚上仍然是暖色）、`planks`（木板）、`rubble`、`ashlar`（石牆）、`cloudPine`（庭園的松樹）、`pent`（店面上方的窄屋簷）、`romon`（神社的樓門）、`kneeler`（跪坐的人）。

**材質**（`MATS`）：`concrete`、`brick`、`glass`、`leaf`、`iron`、`steel`、`wood`… 每個都有頂、左、右三個顏色，白天和晚上各一組。也可以直接寫 `#rrggbb`，三面和晚上的顏色會自動算。

**看一棟建築的三種狀態**（需要 Playwright：`npm install playwright`）：

```bash
node scripts/sheet/draw.js studio          # 輸出 scripts/sheet/out/studio.png（不進 git）
node scripts/sheet/draw.js studio,home 2   # 兩棟，放大 2 倍
```

### 3.4 本機預覽

```bash
jekyll serve
```

首頁的資料是 Jekyll 寫進頁面的，不能直接打開 HTML 檔。輸出在 `_site/`（已在 `.gitignore`）。

### 3.5 打卡（自動）

```mermaid
flowchart LR
  A["iPhone 自動化<br/>抵達辦公室、平日 10:30 在家嗎<br/>（手動：外出、不在家的休假日）"] -- "POST（place、label）" --> W["checkin.yml"]
  W --> U{"scripts/checkin/update.js<br/>今天和平常不一樣？"}
  U -- "不一樣" --> B["整個覆寫 checkin 分支"]
  U -- "一樣" --> N["什麼都不寫"]
  B --> H["首頁讀 raw.githubusercontent.com<br/>（約 5 分鐘內看到；開著的頁面每 10 分鐘再讀一次）"]
```

**第一次設定**（token、四個捷徑、兩個自動化）：[docs/checkin-setup.md](docs/checkin-setup.md)。

repo 是公開的：檔案、Actions 的紀錄、每次 push 的時間，別人都看得到。所以 `location.json` 只寫「今天和平常不一樣的地方」，不寫時間，也不寫座標：

| 欄位 | 內容 |
|---|---|
| （空的 `{}`） | 平常的一天：平日在辦公室，週末和 `HOLIDAYS` 在家 |
| `day` | 哪一天（台北）。過了那天，首頁就不看這個檔案 |
| `place` | `home`：平日在家。`office`：週末或假日在辦公室 |
| `label` | 外出打卡填的話，例如 `at a café in Daan`，最多 60 字。沒填就是 `out somewhere in the city` |

- 平日抵達辦公室不會寫任何東西，因為 push 的時間就等於抵達的時間。
- `checkin.yml` 的步驟從 `GITHUB_EVENT_PATH` 讀輸入，不要改成 `env:`：`env:` 的值會印在公開的紀錄裡。
- 每次執行會刪掉之前的執行紀錄，GitHub → Actions → Check in 只會看到最近一次。最近一次的時間還是看得到，但不會說在哪裡。

| 狀況 | 做法 |
|---|---|
| token 到期（一年） | 做新的 token，換掉三個打卡捷徑的 `Authorization`。沒換時打卡停住，首頁照週末、`HOLIDAYS` 和作息表顯示 |
| 不用手機打卡 | GitHub → Actions → **Check in** → Run workflow，選 `place`、填 `label` |
| 休假，但首頁還說在辦公室 | 按一次「打卡：家」。每個休假的平日各按一次 |
| 捷徑跳出錯誤訊息 | 對照 [docs/checkin-setup.md](docs/checkin-setup.md) 步驟 3 的表 |

改了 `update.js` 後執行 `node scripts/checkin/test.js`。

### 3.6 外出那天的建築、新建築

外出打卡時，捷徑問「要當成今天的建築嗎？」。選「是」就送出手機的位置（`latlon`）：

| 位置 | 結果 |
|---|---|
| 150 m 內有 `days.yml` 的地點（看 `coords`） | `scripts/checkin/day.js` 複製那個地點的資料，加上今天和 `did`，commit 到 `main`。幾分鐘後首頁換成那棟，分享卡片在下一次排程重畫時換（最多三小時，3.2） |
| 附近沒有 | 開 issue「新建築：…」（地點名稱、地址、地圖連結） |
| 選「否」 | 只改 Where's Yen |

- `did` 是建築底下那句話（`Yen {did}.`）。沒填時是 `spent time here`。
- 位置只用來比對和放進 issue，不寫進 `location.json` 和 Actions 的紀錄。**但 issue 和 `days.yml` 的 commit 是公開的**，會讓人知道當下在哪裡。不想讓人知道就選「否」。

**新建築模型**

```mermaid
flowchart LR
  I["issue「新建築：…」"] --> N["每晚 21:40<br/>Claude 的排程任務<br/>找資料、寫規格、推播"]
  N --> C["在那個對話確認規格<br/>（第一行：認定是哪棟）"]
  C --> D["Claude 畫模型<br/>scenes.js 的 SCENES"]
  D --> P["開 PR<br/>Closes #issue"]
```

- 做法和檢查規則在 `CLAUDE.md` 的「新建築模型」。
- 新模型在 `days.yml` 的那筆一定要有 `coords`，下次在那裡打卡才認得出來。
- 模型加進 `SCENES` 後，更新 2.3.2 的模型清單，並看它的分享卡片：`node scripts/og/build.js --scene <模型>`，再加 `--title 測試` 跑一次看文章那張。取景不好看就在 `VIEWS` 加一列（3.2）。

**檢查**（改了 `days.yml` 或 `day.js` 後做一次）：在那一天和隔天，首頁今天的建築、Timeline 裡同一天的每一筆（名稱、國家、指針上的日期、亮著的年份）、點每一格打開的頁面都要對。需要 Playwright（`npm install playwright`）：

```bash
jekyll build
node scripts/check-days/check.js                         # days.yml 最新的一天
node scripts/check-days/check.js 2026-11-16 2026-11-17   # 指定的日子
node scripts/check-days/check.js --all                   # 每一天，約 6 分鐘
```

最後一行是 `All views are right.` 就沒問題；有問題時列出哪一天、哪個畫面不對。

**測試**（改了 `checkin.yml` 或 `scripts/checkin/day.js` 後做一次）：GitHub → Actions → Check in → Run workflow。分支選要測的分支（不要選 `main`），`place` 選 `out`。

| `latlon` | 應該發生 |
|---|---|
| `25.0346,121.5667`（南山） | 那個分支的 `days.yml` 多一筆今天 |
| `25.0339,121.5645`（台北 101，沒有模型） | 出現一個 issue。測完關掉 |

兩次都會真的改 Where's Yen，到當天結束。

---

## 4. 待處理

| # | 項目 | 狀況 | 建議 |
|---|------|------|------|
| 1 | `published/2026-03-08-hello.md` | 範例文章。已加 `sitemap: false`（不在清單、sitemap，有 `noindex`），網址仍可直接打開 | 第一篇正式文章上線後刪除 |
| 2 | 作品集的內容（`_data/works.yml`） | 五件都是 `wip: true`：網站上看不到詳細內容（2.3.1） | 打磨好一件，就刪掉那一件的 `wip: true`。全部開放後刪掉這一列 |
