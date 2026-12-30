# 维护工具

从仓库根目录执行。常规校验和摘要仅需 Node.js 22+。开发依赖由 `package-lock.json` 固定，运行 `npm ci` 安装。下面的示例数据仅用于说明格式。

## 先看当前数据

```sh
npm run check
npm run diary -- summary
npm run diary -- summary 2026
npm run diary -- --help
```

`check` 检查年份清单、日期、出品年份、半星评分、海报文件、公开链接格式、重复电影和精选引用。它不访问外部电影站点，不能判定译名、影片链接或图片是否选对。读取年度数据会执行仓库里的 JavaScript，外部输入只使用 JSON。

## 处理 Letterboxd 导出

```sh
mkdir -p .local
python3 tools/letterboxd.py /path/to/export.zip 2027 > .local/diary-2027.json
```

Python 3 标准库直接读取根目录的 diary.csv，按 Watched Date 过滤，只输出片名、出品年、观影日和评分。没有日期的记录跳过，未评分保留 null，重复观影不自动合并。结果是一份本地核对清单，不会覆盖已发布的日记。公开数据每年每个 TMDB 编号只收一条，遇到同名或重看，先核对影片和要保留的记录。

## 新增电影或开启新年份

先准备本地草稿 `.local/film.json`，例如以下字段。这里用已知的《故土》示范，实际使用时换成要登记的电影和真实日期。

```json
{
  "id": "1437696",
  "title": "Fatherland",
  "zh": "故土",
  "date": "11.03",
  "year": 2026,
  "rating": 5,
  "minutes": 82,
  "genres": ["Drama", "History"],
  "regions": ["Poland", "Germany", "France", "Italy", "UK", "Finland"],
  "directors": ["Paweł Pawlikowski"],
  "letterboxd": "https://letterboxd.com/film/fatherland-2026/",
  "douban": "https://movie.douban.com/subject/37487816/"
}
```

使用 TMDB 电影编号匹配海报。统一填写公开影片页，避免用户日记或短网址。类型和地区的中文映射在 `js/app.js`。若缺少海报，准备核对过的 JPEG，先单独预览并写入海报。已存在同编号图片时，只有确实要跨年替换才执行写入。

```sh
npm run diary -- poster 1437696 .local/poster.jpg
npm run diary -- add 2027 .local/film.json
```

以上命令均只预览。**在选定命令的末尾追加 `--write` 才会保存**。添加第一部已看电影时会自动建立年度文件、登记年份并生成 `YYYY/index.html`。提交时包含新目录，旧年份的分享地址保持不变。只需在想展示时添加封面、十佳、特别推荐和回顾，不会复制上一年的选择。

修改共享模板 `index.html` 后，用 `node tools/pages.cjs` 预览需要同步的年度入口，追加 `--write` 更新。不要手改生成的年度入口。各年共享脚本、样式和海报，站内锚点留在当前年份。

## 待看、改分与十佳

```sh
npm run diary -- plan 2026 .local/plan.json
npm run diary -- rate 2026 1437696 5
```

- 待看 JSON 只含 `id`、`title`、`zh`、`date`、`douban`。看完用同编号的完整电影 JSON 执行 `add`，使用实际日期和评分。它会移除该年度同编号的计划以及引用计划的回顾页。其他年份的跨年计划需另行核对。
- 改分按 0.5 递增，范围 0.5 到 5。不会自动变更十佳或特别推荐。修改前后检查 `stories`、`starNote` 中的手写内容。
- 十佳顺序、封面、年度电影和回顾文案在年度文件开头。详见[数据说明](../README.md)。手动编辑后用 `npx --no-install prettier --write data/YYYY.js` 统一格式，将 YYYY 换成实际年份。写入工具遇到无法无损重排的注释或格式会停止。
- 可用 `git diff -- data` 检查文字变动，`git status --short` 核对海报和新增年度文件。

## 回归测试与上线验证

```sh
npm test
python3 tools/test_letterboxd.py
npx playwright install chromium
npm run smoke
npm run smoke -- https://steinwaylee.github.io/movie-diary/
```

已有 Chrome 时，跳过浏览器下载，在 macOS 或 Linux 上用 `CHROME_CHANNEL=chrome npm run smoke`。最后一条也可使用相同前缀。

数据测试在临时副本中写入，结束后自动清理。浏览器测试逐年加载页面、解码海报、检查只读界面、搜索、重置、详情链接、回顾及四种尺寸下的翻页位置。省略 URL 时直接离线打开本地文件，传入站点根 URL 时以本地数据为期望值检查部署。测试不会代替推送，也不会自动登录 GitHub。
