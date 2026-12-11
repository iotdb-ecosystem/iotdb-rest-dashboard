# IoTDB REST 面板

[English](README.md) | 中文

零依赖的浏览器控制台：通过 REST 接口（Tree REST v2 与 Table REST v1）在 Apache IoTDB 上执行 SQL，并把结果集导出为 CSV。

[![CI](https://github.com/iotdb-ecosystem/iotdb-rest-dashboard/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/iotdb-ecosystem/iotdb-rest-dashboard/actions/workflows/ci.yml)

## 功能

- 单个静态页面（`index.html`、`app.mjs`、`api.mjs`、`styles.css`）：无打包工具、无服务端组件、无运行时依赖。
- 以 `SELECT`、`WITH`、`SHOW`、`DESCRIBE`、`DESC`、`EXPLAIN` 或 `LIST` 开头的语句（会跳过前导的 `--` 与 `/* */` 注释）发往 `/rest/v2/query` 或 `/rest/table/v1/query`；其他语句发往对应的 `/nonQuery` 端点。Table 请求还会带上 `database`。
- Tree 响应由并列的 `expressions`、`timestamps`、`values` 数组重建，Table 响应由 `column_names` 与 `values` 重建；两者都以表格展示，并显示行数、支持把当前屏幕上的行导出为 CSV。
- 凭据在每次请求中以 HTTP Basic 发送，不会被持久化；页面不向本地存储写入任何内容。

## 兼容性

| IoTDB 版本 | 数据模型 | REST 协议 | 运行时 |
| --- | --- | --- | --- |
| 2.x | Tree | REST v2：`/rest/v2/query`、`/rest/v2/nonQuery` | 支持 ES 模块与 `fetch` 的任意浏览器 |
| 2.x | Table | REST v1：`/rest/table/v1/query`、`/rest/table/v1/nonQuery` | 支持 ES 模块与 `fetch` 的任意浏览器 |

只有在运行测试时才需要 Node.js 20 或更高（CI：20.x、22.x）。

## 构建

无需构建。请通过 HTTP 提供该目录，因为 ES 模块与 `fetch` 无法从 `file://` 页面加载：

```sh
git clone https://github.com/iotdb-ecosystem/iotdb-rest-dashboard.git
cd iotdb-rest-dashboard
python3 -m http.server 8080
```

然后在浏览器中打开 <http://localhost:8080/>。任何静态 HTTP 服务都可以，Python 3 只是最短的示例。

## 测试

```sh
npm ci
npm test
```

CI 在 Node 20.x 与 22.x 上只运行 `npm ci` 与 `npm test`。测试不涉及 IoTDB 实例、不访问网络、也不安装依赖：测试套件直接导入 `api.mjs`，用桩 `fetch` 驱动，覆盖路由选择、查询判定、两种响应结构、Basic 认证、传输失败与非查询语句。

## 配置

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| 协议 | `http` | `http` 或 `https` |
| 主机 | - | 主机名或 IP；会去掉开头的 `http://`/`https://` 与结尾的 `/` |
| 端口 | `18080` | IoTDB REST 端口 |
| 模型 | `tree` | `tree`（REST v2）或 `table`（REST v1） |
| 用户名 | - | 可选；与密码一起以 HTTP Basic 发送 |
| 密码 | - | 可选 |
| 数据库 | - | 仅 Table 模型使用，作为 `database` 放入请求体 |

端点必须接受来自页面源的跨域请求，因为控制台是从浏览器直接发起 POST 的。

## 用法

1. 提供页面并打开它。
2. 填写主机、端口与模型。
3. 执行一条语句：

```sql
SHOW DATABASES;
SELECT * FROM root.factory.room LIMIT 20;
```

## 项目状态

独立项目。由本组织维护；欢迎参与贡献或咨询采用。

## 上游来源

本项目是 [`xielaoshi99/balloonfish`](https://github.com/xielaoshi99/balloonfish) 的 Apache IoTDB 对应实现，该上游是面向 TDengine 的 GUI 集成。上游采用 MIT 协议，本项目改编自上游的部分沿用该协议，署名见 [NOTICE](NOTICE)。

## 许可证

Apache-2.0，见 [LICENSE](LICENSE)。
