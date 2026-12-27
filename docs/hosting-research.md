# 免费云平台调研（2026-12-27）

本文只比较官方当前政策。免费额度会变；首次创建服务前应再次看各平台控制台与条款。

| 平台 | 免费方式与限制 | 对本项目的适配 | 结论 |
| --- | --- | --- | --- |
| Render Free Web Service | 每 workspace 每月 750 免费实例小时、5 GB 公网出站流量；免费实例 0.1 CPU / 512 MB；空闲 15 分钟后休眠，首次唤醒约 1 分钟。官方 Node.js 页面称无需信用卡，可用 `onrender.com` 地址和 TLS。无付款方式时超出带宽会暂停当月服务。 | 原生 Docker Web Service，兼容当前 Next.js 服务与已有 Dockerfile；可选新加坡区。影片 MP4 由浏览器直连 Archive，避开 Render 视频流量。 | 当前准备方案。适合个人低流量试用；不是有 SLA 的生产服务。 |
| Cloudflare Workers Free | 每日 100,000 请求，每次调用 CPU 时间 10 ms；Workers 数据传输无单独出站流量费。 | 不能直接作为现有 Docker/常驻 Node Web Service 运行；需要单独迁移到 Workers/适配器并重新验证 Next.js 路由、认证和播放器接口。 | 不选作当前版本的直接部署目标。 |
| Vercel Hobby | 免费个人计划：每月 100 GB Fast Data Transfer、1,000,000 CDN 请求、1,000,000 Function 调用；Hobby 函数最多 300 秒、2 GB / 1 vCPU。超出 Hobby 额度一般会暂停功能，计划不支持组织仓库。 | 当前官方文档已列出 Next.js 原生部署，并在 2026 年公布 Docker Container Runtime（Beta）；可作为备选，但 Docker 路径处于 Beta，且需按 Hobby 的个人非商业用途和运行时约束再验证。 | 不是“不能跑 Docker”；暂不选作首发方案，避免把首发建立在 Beta 容器运行时上。 |
| Railway Free | 目前 $0/月，官方列明每月 $5 使用额度、每服务最多 1 vCPU / 0.5 GB，空闲服务会休眠并按需唤醒；官方称免费计划无需信用卡。额度耗尽后不能继续免费使用。 | Docker/Node 服务可部署，但实际可运行时长取决于每秒计量的 CPU、内存和网络用量，无法据当前资料保证 24/7 免费。 | 可作备选；Render 对本项目的 Docker 配置更直接，免费额度结构也更清晰。 |

## 选择依据和限制

- Render 有明确的 Docker Web Service 入口、免费实例和 Singapore region；当前服务已经写好 [`render.yaml`](../render.yaml)。
- Render 的免费计划说明该档位面向 hobby / preview，不保证生产级连续可用。服务可能被平台重启，空闲会休眠；不要用定时请求保活。
- “中国大陆网络体验”没有从中国大陆不同运营商进行独立实测。Singapore 是地理上较近的部署区，不代表 Render 域名在所有网络都稳定可达；发布后必须用 iPad/手机实际测试。
- Render 条款禁止侵犯版权、绕过访问限制或向第三方转售服务。这里仅纳入 Archive 明确标记公共领域或 Creative Commons 的条目，并以一人自用为目标；每个国家/地区对版权状态的认定仍可能不同。
- 片源来源的授权、分辨率、Range 请求和未验证项见 [`data-source-audit.md`](data-source-audit.md)。

## 流量与费用估算

目前最高分辨率示例 Elephants Dream 的 1920×1080 MP4 为 518,401,456 字节、658 秒，按文件总量计算平均总码率约 6.3 Mbps。若两小时影片也按该码率估算，单片约 5.7 GB；30 天约 170 GB。实际片长、码率及 Safari 缓冲行为会改变结果。

视频源配置为 Archive HTTPS 直链且 `ENABLE_VIDEO_PROXY=false`，因此这约 170 GB/月由 Archive 直接发给设备，不计入 Render 出站流量。Render 只发送网页资源、搜索/详情 JSON 和状态响应；按每月 30 次单人观看会话粗估为约 0.1–0.3 GB/月，必须在上线后用 Render Usage 页面核实。Render Free 每月 5 GB 出站额度足够覆盖该估算。若误开启视频代理，约 170 GB 视频流量会经 Render；按当前 $0.15/GB 公网超额费，绑定付款方式时约有 $25/月超额带宽费。没有付款方式时超额会暂停当月服务，因此环境默认关闭代理。

**估算性质：** 以上是从已核验的一个 1080p MP4 文件大小推算，不是线上账单，也不是对任意 1080p 电影的保证。应在部署后检查 Render Dashboard 的月度出站用量。

## 官方来源

- [Render 免费服务](https://render.com/docs/free) · [Render 出站带宽](https://render.com/docs/outbound-bandwidth) · [Render Blueprint 规格](https://render.com/docs/blueprint-spec) · [Render regions](https://render.com/docs/regions) · [Render Node.js hosting](https://render.com/hosting/nodejs)
- [Render Acceptable Use Policy](https://render.com/acceptable-use)
- [Cloudflare Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/)
- [Vercel Hobby](https://vercel.com/docs/plans/hobby) · [Vercel function limits](https://vercel.com/docs/functions/limitations) · [Vercel Docker runtime](https://vercel.com/kb/guide/docker)
- [Railway pricing](https://docs.railway.com/pricing) · [Railway pricing FAQ](https://docs.railway.com/pricing/faqs)
