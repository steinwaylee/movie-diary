# 观影手记

按年份浏览个人观影日记。[首页](https://steinwaylee.github.io/movie-diary/) 展示最新收录的年份，[2026 年报](https://steinwaylee.github.io/movie-diary/2026/) 始终打开 2026 年。也可以直接双击本地的 `index.html` 或 `2026/index.html`。静态页面无需登录，观众可以查询和筛选，无法修改片单。

首次打开默认浅色。点导航栏右侧的半圆图标，可选浅色、深色或跟随系统。外观偏好只保存在当前浏览器，禁用本地存储时仍可在当前页面切换。

## 接手维护

- [Agent 接手指南](AGENTS.md) 包含项目约定、隐私边界和发布检查。
- [工具手册](tools/README.md) 包含导出包提取、待看转已看、改分、海报管理和自动化测试。

```sh
node tools/diary.cjs summary
npm ci
npm test
```

## 更新电影

编辑 `data/2026.js`。每部电影使用字符串形式的 TMDB 电影编号作为 `id`，对应海报放在 `assets/posters/<id>.jpg`。保留公开的 Letterboxd 影片页和豆瓣条目链接。不要提交个人日记链接、导出包、票根或凭据。

- `films` 只收录已看且已评分的电影。每部一条记录，`date` 用当年的 MM.DD，`year` 是电影出品年份，`minutes` 是片长，`rating` 为半星步进的数值。
- 看完待看电影后，把对应条目从 `plans` 移入 `films`，按现有记录补齐实际日期、评分、片长、类型、地区、导演和公开链接。检查 `stories` 中的待看文案。
- `picks` 按展示顺序列出最多十个编号。十佳和封面选取当年及前一年的作品。`winner` 是年度电影，`recommended` 是特别推荐。`cover` 的五张海报从左到右排列，第三张居中。
- 全年五星电影按观影日期自动列出，包含往年上映的作品。五星短文 `starNote` 和回顾 `stories` 单独维护。回顾可用 {count}、{hours}、{minutes}、{sundays}、{novemberMean}。更新记录时检查其余手写数字。

## 新增 2027 年

推荐用 `npm run diary -- add 2027 .local/film.json` 预览第一部电影，确认后追加 `--write` 自动完成下面前两步。也可以手动维护。

1. 建立 `data/2027.js`，写入 `window.movieReport = { films: [ /* 第一部电影的完整记录 */ ] };`。参考上一年一条记录的字段，配好海报。封面、推荐、年度电影、精选、待看和回顾均可稍后补充。
2. 将 `data/years.js` 改为 `window.movieYears = [2026, 2027];`，运行 `node tools/pages.cjs --write` 生成 `2027/index.html`。有多个年份时导航栏显示切换菜单，旧链接 `?year=2026` 仍可使用。
3. 在项目根目录运行 `node tools/check.cjs` 检查记录、交叉引用和海报。用浏览器分别打开两个年份，核对手机布局、片单、搜索和播放。
4. 提交改动到 main 分支并推送。GitHub Pages 从 main 的根目录发布。所有提交内容均公开。

## 代码位置

- `index.html` 和 `css/site.css` 定义共享结构和样式。修改根目录的 HTML 后运行 `node tools/pages.cjs --write`，将生成的年度入口一并提交。只改 CSS、JS 或已有片单时无需重新生成。
- `js/app.js` 加载年度数据、封面和精选，`js/diary.js` 管理片单、搜索与详情。
- `js/stats.js` 计算统计并绘制日历和图表，`js/story.js` 控制回顾播放。

影片资料来自 [Letterboxd](https://letterboxd.com/)，海报来自 [TMDB](https://www.themoviedb.org/)，图片版权归各自权利人所有。
