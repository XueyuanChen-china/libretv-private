# 数据源核验记录

目录通过 LibreTV 内置 Apple CMS 兼容适配器提供搜索和详情。搜索结果带有 Archive 条目、授权记录与直连 MP4 地址。客户端从 Internet Archive 取媒体；LibreTV 服务端不转发视频。

候选社区清单 `OnlineM3U/publicdomainm3u` 只用于发现候选条目，不在运行时订阅。每条保留片目都需要 Internet Archive 的 `licenseurl` 与文件元数据匹配，脚本还会对 MP4 发起 `Range: bytes=0-1023` 实测。

## 当前筛选目录

| 影片 | 类型 | 授权记录 | MP4 实测参数 | 字幕 | 检查状态 |
| --- | --- | --- | --- | --- | --- |
| The Most Dangerous Game (1932) | 冒险、悬疑 | Internet Archive 标记 Public Domain | 640×480；H.264 元数据 | 未核验到中文字幕 | Archive 元数据 + Range 检查 |
| Meet John Doe (1941) | 剧情、喜剧 | Internet Archive 标记 Public Domain | 640×480；H.264 元数据 | 有英文自动转录 SRT；无已核验中文字幕 | Archive 元数据 + Range 检查 |
| House on Haunted Hill (1959) | 恐怖、悬疑 | Internet Archive 标记 Public Domain | 640×480；MP4 编码未独立探测 | 有英文自动转录 SRT；无已核验中文字幕 | Archive 元数据 + Range 检查 |
| Carnival of Souls (1962) | 恐怖、奇幻 | Internet Archive 标记 Public Domain | 640×480；MP4 编码未独立探测 | 未核验到中文字幕 | Archive 元数据 + Range 检查 |
| Teenagers from Outer Space (1959) | 科幻 | Internet Archive 标记 Public Domain | 610×480；MP4 编码未独立探测 | 未核验到中文字幕 | Archive 元数据 + Range 检查 |
| White Zombie (1932) | 恐怖 | Internet Archive 标记 Public Domain | 640×480；MP4 编码未独立探测 | 未核验到中文字幕 | Archive 元数据 + Range 检查 |
| Popeye the Sailor Meets Sinbad the Sailor (1936) | 动画、喜剧 | Internet Archive 标记 Public Domain | 320×240；MP4 编码未独立探测 | 无字幕 | Archive 元数据 + Range 检查 |
| Sintel (2010) | 动画、奇幻、冒险 | CC BY-ND 4.0 | 2048×872；H.264 IA 元数据 | 未核验到中文字幕 | Archive 元数据 + Range 检查 |
| Tears of Steel (2012) | 科幻、动作 | Internet Archive 当前条目标记 Public Domain Mark 1.0 | 1920×800；H.264 IA 元数据 | 未核验到中文字幕 | Archive 元数据 + Range 检查 |
| Elephants Dream (2006) | 动画、科幻 | CC BY-ND 4.0 | 1920×1080；H.264/AAC IA 元数据 | 未核验到中文字幕 | Archive 元数据 + Range 检查 |

清晰版与省流版分别作为两个 LibreTV 数据源；有低码率文件的影片可在来源切换中选择。Archive 的 `512Kb MPEG-4` 变体已确认可 Range 读取，但未独立确认其视频编码，Safari 兼容性标为未验证。

## 拒绝或保留项

| 候选 | 结果 | 原因 |
| --- | --- | --- |
| Night of the Living Dead (1968) | 移除 | 参考 M3U 链接当前请求返回 HTTP 503；不以旧报告代替可用性检查 |
| The Thirteenth Chair (1929) | 未纳入 | Archive 条目没有清晰的 `licenseurl`，未用标题年份代替授权核验 |
| Captain Kidd (1945) | 未纳入 | 条目没有明确的 `licenseurl` |
| 公开 IPTV / M3U 清单 | 未导入 | 当前任务以点播为主；没有验证频道版权、地区限制和持续可用性 |
| 不明 Apple CMS / TVBox Spider 源 | 未导入 | 缺少可核验授权和安全依据；LibreTV 也不会运行 TVBox Spider 脚本 |

## 测试边界

- `node scripts/audit-open-media.mjs` 会重新核对授权字段、文件大小/分辨率与 MP4 Range；检查的是当前网络，不代表所有地区都能访问。
- 这些片目为 MP4，不含 M3U8；因此没有 HLS 清单/分片测试结果。
- 本机没有 `ffprobe`。分辨率、时长、格式来自 Internet Archive 单文件元数据；码率是文件字节数与时长计算出的平均总码率，不是独立测出的瞬时视频码率。
- 未在真机 iPad/iPhone 上验证。H.264 MP4 的浏览器兼容性还需要用 WebKit 和真机分别确认；Archive 条目中的字幕信息不等于有中文翻译。
- 资源的版权状态可能因法域不同而有差异。页面展示每个条目的原始授权记录，未对所有国家/地区作法律结论。
