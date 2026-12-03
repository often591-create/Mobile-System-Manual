# Mobile System Manual 手机系统说明书

各品牌安卓系统的使用说明，从各品牌系统改用现在名称时开始收录。

**浏览方式**：首页选品牌 → 国行 / 国际 → 系统版本（同时显示安卓版本）。在系统版本页可以选择自己的手机，不支持的功能会变灰。

## 收录范围

| 品牌 | 系统 | 进度 |
|---|---|---|
| vivo / iQOO | OriginOS | 国行 4、5、6、7 ✅；国际版 6、7 ✅ |
| 小米 / Redmi / POCO | HyperOS（澎湃 OS） | 国行 1、2、3、4 ✅；国际版 1、4 ✅，2、3 制作中 |
| OPPO / 一加 / 真我 | ColorOS（含 OxygenOS · realme UI） | 国行 14、15、16、17 ✅；国际版 17 ✅，14～16 制作中 |
| 三星 | One UI | 6、7、8、8.5、9 ✅ |
| 荣耀 | MagicOS | 国行 7、8、9、10、11 ✅；国际版 11 ✅，8～10 制作中 |

每个品牌都有「开发者模式说明」：怎么打开开发者选项、品牌特有的限制，以及常用选项的说明。

## 文件结构

```
index.html          网页入口
assets/             样式和程序
data/brands.json    品牌、地区、系统版本目录
data/<品牌>/*.json  每个系统版本的内容（功能、机型、升级时间）
data/<品牌>/dev.json 开发者模式说明（品牌专属）
data/dev-common.json 开发者模式说明（各品牌通用）
data/dev-options.json 全部开发者选项清单（原生安卓）
```

新增内容只需要改 `data/` 里的 JSON 文件，不用动网页程序。

### 功能的适用机型

每个功能有一个 `support` 字段：
- `"all"`：该版本所有机型都支持
- `["x", "xfold"]`：只有列出的系列支持（系列代号见同一个文件里的 `series`）

### 设置路径

功能的 `path` 字段填实测后的设置路径，例如 `"设置 → 显示与亮度 → 护眼模式"`。没填的会显示「待实测」。

## APK 版

`android/` 是 APK 版的程序，会把网页内容打包进 App，没网络也能看。
每次推送到 `main`，GitHub Actions 会自动编译，并发布到 Releases 的 `latest`：
https://github.com/often591-create/mobile-system-manual/releases/tag/latest
