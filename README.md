# 云笺 · 大学课程组卷

[打开公开版](https://yunjian-study-open.xiaobluuue.chatgpt.site/)即可体验示例组卷、模拟考试和错题本。使用 AI 时，在「API 连接」页登录并绑定自己的 DeepSeek API Key。

使用 Node.js 22 或更新版本。运行 `npm run dev` 启动本地网页。运行 `npm run build` 生成部署产物，运行 `npm run check` 检查组卷和部署资源。

载入内置线性代数讲义可以体验完整的组卷流程。课程资料可以粘贴文字，也可以上传多份 PDF、PPT/PPTX、DOC/DOCX、UTF-8 TXT 或 Markdown，另可添加考纲文档和考纲描述。每份至多 20 MB，课程资料与考纲合计至多 8 份。纯文本、Markdown 和含文字的 DOCX 可本地读取，其余格式通过已连接的 DeepSeek OCR 读取正文。每份资料至多纳入 30,000 个字符，多份资料合计至多 120,000 个字符。

本地资料练习支持单选、判断、填空和简答。线性代数示例另有多选和计算题。客观题可自动检查，其他题可对照答案后手动收录到错题本。浏览器可打印试卷或保存为 PDF。

每次课程资料整理保存一份独立的知识点档案，按资料分组，可在文件夹中展开查看和搜索。详细整理按资料分批提炼，重点模式压缩范围。档案可用于再次组卷。学习分析汇总当前浏览器近 7 天或近 30 天的整理、组卷、作答检查和错题掌握情况。每份试卷的各道客观题按所选时段内最后一次检查结果统计。

课程文档在浏览器中读取。知识点、试卷索引及错题保存在当前浏览器。试卷正文和作答存入 IndexedDB。旧版保留的最近一份完整试卷可以迁移到试卷档案，其他历史条目保留已有的标题、日期和题数。

## DeepSeek 连接

用户在网页的 API 连接页提供自己的 DeepSeek API Key。服务端验证后通过 AES-GCM 加密，将连接保存在浏览器的 HttpOnly Cookie 中。Sites 版使用 ChatGPT 登录并绑定当前用户。独立部署版可在浏览器中直接连接。解除连接会清除该浏览器的连接。

连接后，可选择 DeepSeek Flash 或 DeepSeek V4 Pro 提炼考点、组卷和逐题改写。联网时先检索考点关键词，再用搜索摘要和所选考点组卷。答案解析带资料原文出处与联网链接。自定义题型需要 AI 出题，交卷后主观题由用户对照解析复核。线性代数示例使用本地题库。

模拟考试包含倒计时、答题卡、交卷、客观题计分和超时自动交卷。浏览器刷新后可接着答卷。知识点档案支持自建文件夹、移动和删除，档案删除时保留试卷记录和错题。

试卷可按题型设置分值，也可在试卷中调整单题分值。组卷总分按实际题型、题量和单题分值计算。错题本可用筛选范围内的待复习错题组卷。客观题答对和填空题答案与参考答案一致时自动标为已掌握，主观题可以对照解析自评。

## 独立部署

将源码放到装有 Node.js 22 或更新版本的服务器。以下命令假设网站域名是 `study.example.com`。在中国内地公开部署时，通过接入商办理域名 ICP 备案，再配置域名与 HTTPS。

```bash
export YUNJIAN_ORIGIN=https://study.example.com
export YUNJIAN_CONNECTION_SECRET="$(node -p "require('node:crypto').randomBytes(32).toString('base64url')")"
npm start
```

`YUNJIAN_CONNECTION_SECRET` 是服务器用于加密浏览器连接的随机密钥。将生成的值保存在进程管理器的环境变量中，重启时沿用。每个访客在页面中连接自己的 DeepSeek API Key。

Node 服务默认监听 `127.0.0.1:4173`。用 HTTPS 反向代理转发到该地址，保留原始 `Host`，允许至少 20 MB 的请求体，并为 PDF 或课件识别预留至少 200 秒的响应时间。服务器需要能访问 `https://api.deepseek.com`。在新域名上首次打开时，学习记录使用该域名下的浏览器存储。

## GitHub Pages 体验版

体验版可以使用内置线代题库，或将 DOCX 正文、TXT、Markdown 和粘贴笔记整理成本地练习。模拟考试、知识点档案、试卷档案和错题本都可在浏览器中使用。AI 组卷、联网和 OCR 需要服务端部署。

`npm run build:pages` 生成 `dist/pages/`。将该目录内的文件发布到 `gh-pages` 分支的根目录。在仓库 **Settings → Pages** 选择 **Deploy from a branch → gh-pages → /(root)** 后保存。默认网址为 `https://xiaobluuue-lab.github.io/yunjian-study/`。

### 为 GitHub Pages 接入云笺后端

当前 GitHub Pages 版可使用云笺托管后端 `https://yunjian-study-open.xiaobluuue.chatgpt.site`。也可以用上面的独立部署方式启动自己的 HTTPS 后端。

在后端运行环境里设置 `YUNJIAN_PAGES_ORIGIN=https://xiaobluuue-lab.github.io`。填浏览器发出的站点来源地址。构建前端时使用后端的 HTTPS 地址。

```bash
YUNJIAN_PAGES_API_ORIGIN=https://api.example.com npm run build:pages
```

将新的 `dist/pages/` 发布到 `gh-pages`。页面会通过后端的 `/api/connection` 验证用户填写的 DeepSeek Key。随后用当前标签页内 1 小时有效的会话令牌调用 `/api/analyze`、`/api/papers`、`/api/ocr` 和 `/api/questions/regenerate`。后端使用该用户的 Key 调用 DeepSeek。仓库和构建产物只需要后端地址。
