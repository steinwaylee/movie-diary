# 观影手记

[首页](https://steinwaylee.github.io/movie-diary/) 展示最近登记的年份。[2026 年报](https://steinwaylee.github.io/movie-diary/2026/) 和对应二维码始终指向同一份归档。也可以双击本地的 `index.html` 或 `2026/index.html`。网页只读，无需安装依赖或登录。浅色、深色和跟随系统的偏好仅保存在本机。

## 明年怎么更新

1. 安装 Node.js 22+，在仓库根目录运行 `npm ci`。按[工具手册](tools/README.md)从 Letterboxd 导出包提取当年的记录，补齐影片资料并核对海报。
2. 运行 `npm run diary -- add 2027 .local/films.json` 预览。核对后在末尾追加 `--write`。第一批电影会自动创建 `data/2027.js`、登记 `data/years.js` 并生成 `2027/index.html`。以后只添加新记录。
3. 年末在年度数据中选定封面、十佳和回顾内容。运行 `npm test` 和 `npm run smoke` 检查全站。需要朋友圈配图时用 `npm run share -- 2027` 预览，追加 `--write` 导出。
4. 发布前检查 Git 变更。GitHub Pages 从 main 分支根目录发布，所有提交内容均公开。个人导出、剧照、票根、配图配置和生成图片保留在忽略的 `.local/`。

想先试一遍可运行 `npm run smoke:next`。它在临时副本里创建下一年，测试结束即清理。浏览器安装与 Chrome 选项见[工具手册](tools/README.md)。后续维护者也请阅读[接手指南](AGENTS.md)。

## 年度数据

每年一份 `data/YYYY.js`，唯一必填项是非空的 `films`。各列表使用字符串形式的 TMDB 电影编号，海报按编号跨年复用，存放在 `assets/posters/<id>.jpg`。

| 字段 | 用途 |
| --- | --- |
| `films` | 已看且已评分，每部每年一条。`date` 是当年的观影日 MM.DD，`year` 是出品年份，`minutes` 为片长，`rating` 按半星递增。 |
| `plans` | 待看，不计入统计。录入同编号的实际观影记录时移除。 |
| `cover` | 从左至右最多五张，五张时年度电影放在中间。留空时优先从精选和观影记录中选取当年及上年作品。 |
| `picks`、`winner`、`recommended` | 精选按网页展示顺序列出最多十部，仅限当年及上年作品。年度电影和特别推荐单独指定。 |
| `screenings` | 特别放映，包含格式 `format`、影院 `venue`、影片编号列表 `ids`。网页和配图共用。 |
| `starNote`、`stories` | 五星短文和回顾幻灯片。每页含 `id`、`headline`、`title`、`text`。支持 `{count}`、`{hours}`、`{minutes}`、`{sundays}`、`{month1Mean}` 至 `{month12Mean}`。旧的 `{novemberMean}` 仍可用。 |

## 代码位置

- `index.html` 和 `css/site.css` 定义共享页面。修改根模板后用 `node tools/pages.cjs --write` 同步年度入口。旧链接 `?year=2026` 仍可使用。
- `js/year.js` 集中处理排序、统计、封面规则和星级，网页和 Node 工具共用。
- `js/app.js` 加载年度内容，`js/diary.js` 管理筛选和详情，`js/stats.js` 绘制日历和图表，`js/story.js` 控制回顾播放，`js/appearance.js` 管理主题。
- `tools/report.cjs` 读取和校验数据，`tools/diary.cjs` 维护记录，`tools/share/` 负责离线配图。

影片资料来自 [Letterboxd](https://letterboxd.com/)，海报来自 [TMDB](https://www.themoviedb.org/)，图片版权归各自权利人所有。
