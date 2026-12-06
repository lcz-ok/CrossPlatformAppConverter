<div align="center">
  <img src="assets/icon.svg" width="110" alt="POLYFORGE" />
  <h1>POLYFORGE · 跨平台应用转换器</h1>
  <p><b>Cross-Platform App Converter</b></p>
  <p>
    Windows ⇄ Android ⇄ Linux 任意格式互转 · 源码语言识别 · 二进制还原
  </p>
</div>

---

## 下载 / Download

| 平台 | 文件 |
| --- | --- |
| Windows 10/11 x64（免安装） | [POLYFORGE-3.0.0-Windows-x64.exe](../../releases/latest) |
| Android 7.0+ | [POLYFORGE-3.0.0-Android.apk](../../releases/latest) |

> 所有文件均在浏览器 / 设备本地解析与构建，**不会上传任何项目文件**。

<details>
<summary>SHA-256 校验 / Checksums</summary>

```
cf5445cea393b6fc5ab841d80c9cd8d26fad9b0f56760151ff01197c0cef63de  POLYFORGE-3.0.0-Android.apk
4b47a7e254dbfaca2bf0a87f70d635d892d9f0dddc983d0d236ed21cee196acd  POLYFORGE-3.0.0-Windows-x64.exe
```

</details>

## 功能 / Features

- **源码语言识别**：上传文件或整个文件夹，基于扩展名矩阵、内容签名与二进制魔数三重判定，识别 30+ 种语言、18 类框架（WPF、WinForms、.NET、Android、Flutter、Electron、Tauri、Unity、Qt…），输出置信度、语言分布与逐文件依据。
- **新增 Linux 与 MSI 支持**：可上传 Linux 可执行文件（ELF / AppImage）、Debian 包（.deb）、RPM 包、Snap（SquashFS）以及 Windows 安装包（.msi / .msix / .appx），自动识别格式并解析产品名与版本线索。
- **任意选择最终文件格式（2.0 核心）**：转换面板列出 6 种输出 —— **APK / EXE / DEB 三种可直接安装或运行的真实产物**，以及 Android / Windows / Flutter 三种工程骨架。例如上传一个 `.msi`，选中「Android APK」并点击开始转换，就会在本地直接生成可安装的 `.apk` 文件。
- **浏览器内真实构建**：APK 以 ZIP 重写 + **APK Signature Scheme v2** 手工签名（RSA-2048 / SHA-256）生成，通过 apksigner 校验与 zipalign 4 字节对齐；EXE 为 PE32+ 便携启动器 + 内嵌应用；DEB 为 ar + tar.gz 标准 Debian 包，可直接 `dpkg -i` 安装。
- **源码语言识别**：上传文件或整个文件夹，基于扩展名矩阵、内容签名与二进制魔数三重判定，识别 34+ 种语言、18 类框架（WPF、WinForms、.NET、Android、Flutter、Electron、Tauri、Unity、Qt…），输出置信度、语言分布与逐文件依据。
- **工程骨架转换**：桌面 → Android（Kotlin + Compose）、Android → 桌面（.NET 8 + WPF）、跨平台（Flutter）。生成可导入 IDE 的真实工程骨架，支持单文件下载与 ZIP 打包，并导出结构映射迁移清单。
- **二进制还原为源代码（3.0 核心）**：上传 APK / DEX 或 .NET 程序集后，直接解析真实元数据表，还原包名、类、字段、方法签名、继承关系与源文件名；每个类生成独立 `.java` / `.cs` 文件，可逐文件查看、下载，或一键打包全部源码。APK `assets/` 中的 HTML / JS / JSON / 配置等原始资源也会一并提取。
- **完整方法体导入**：jadx、ILSpy 导出的 ZIP / 多个源码文件，或 `tools/pf-decompile.cjs` 生成的 JSON，可直接导入应用查看并打包；不会用假的业务逻辑冒充原始实现。
- **其他格式线索分析**：识别 PE、MSI、ELF、Java Class、Mach-O、WASM，计算信息熵，提取 URL、路径、系统 API、注册表与错误信息。未支持结构化解析的格式只输出真实线索，不编造类或方法。
- **关于 / About**：应用右上角可查看作者信息。

### 还原精度说明

| 内容 | 浏览器内直接还原 |
| --- | --- |
| DEX / APK 的类、字段、方法签名、继承与源文件路径 | 来自真实字节码元数据 |
| .NET 程序集的类型、字段、方法签名、参数与命名空间 | 来自 ECMA-335 `#~` / `#Blob` 元数据 |
| APK 内 `assets/` 的网页与文本资源 | 原始文件内容 |
| 方法体 / 业务逻辑 | 需 jadx / ILSpy 等反编译器；应用支持导入完整结果 |

> 生成的安装包内含由源工程分析结果驱动的可运行应用界面；复杂的业务逻辑与原生依赖仍需人工迁移。任何工具都无法保证把优化、混淆后的二进制 100% 还原成最初的源码。

### 本地完整反编译（可选）

浏览器负责隐私安全的元数据解析与源码整理；需要方法体时，可在安装了 Node.js 的电脑上运行：

```bash
# Android：需要 jadx（或设置 JADX=/path/to/jadx）
node tools/pf-decompile.cjs app.apk decompiled.json

# .NET：需要 ilspycmd（dotnet tool install -g ilspycmd）
node tools/pf-decompile.cjs app.dll decompiled.json
```

然后在应用「二进制分析 → 导入反编译源码 / ZIP」中选择该 JSON（也可直接选择 jadx / ILSpy 导出的 ZIP 或多个源码文件），即可查看、复制、下载并打包。

## 项目结构 / Layout

```
.
├── index.html                 # 完整应用（单文件，浏览器直接打开）
├── desktop/                   # Electron 桌面壳（打包 Windows EXE）
│   ├── main.js
│   ├── package.json
│   └── sync.js
├── android/                   # Android WebView 壳（打包 APK）
│   └── app/src/main/java/com/liuchenzhi/polyforge/MainActivity.java
├── tools/pf-decompile.cjs     # 可选：调用 jadx / ilspycmd 导出完整方法体
└── assets/icon.svg
```

## 本地运行 / Run

```bash
# 浏览器
open index.html

# Windows 桌面版（需 Node.js 18+）
cd desktop && npm install && npm start

# Windows 便携版 EXE
cd desktop && npm install && npm run dist:win

# Android APK（需 Android SDK 34 + JDK 17）
cd android && ./gradlew assembleRelease
```

## 关于 / About

**刘宸至一手创作！**

**Solely created by Liu Chenzhi.**

Version 3.0 · 2026
