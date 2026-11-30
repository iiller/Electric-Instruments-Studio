# Electric Instruments Studio

Windows 离线电贝斯 / 电吉他练习与乐理工作台。原生 HTML、CSS、JavaScript + Web Audio，桌面外壳沿用 pywebview / Edge WebView2；没有前端构建步骤、重型框架或 CDN。两个输入源目录仅作参考，不写入、不安装依赖、不提交改动。

## 启动

推荐双击 `START_ELECTRIC_INSTRUMENTS_STUDIO.bat`。有目录版产物时直接运行目录版，否则使用本机 Python：

```powershell
Set-Location 'C:\Users\chenq\Desktop\ai\Electric Instruments Studio'
python -m pip install -r requirements.txt
python electric_instruments_studio_app.py
```

依赖准备完成后，运行与所有内置资源均可离线使用。Windows 需已安装 Edge WebView2 Runtime；本机已验证可用。打包不会在线下载或自动安装浏览器。如需在未安装 WebView2 的电脑离线部署，可准备兼容的固定版本运行时至 `WebView2Runtime/` 后重新打包，启动器会优先使用它；运行时体积另计。

顶部选择「电贝斯（Bass）」/「电吉他（Guitar）」，或按 **Alt+I**。切换不刷新页面，不中断节拍器；已排程的乐器试音淡出，调音输入与监听共用原音频上下文，加载对应效果链。记住最后使用的乐器。

电吉他模式支持原有四种六弦调弦，以及七弦标准 `BEADGBE` / Drop A `AEADGBE`。点击调弦卡片，或使用指板的调弦快捷按钮切换。七弦指板自动增高，第七弦低音 B1 / A1 支持点奏、调音锁弦、参考音、和弦试听与七行 TAB；调音低频门限为 50 Hz。调弦保存在吉他独立偏好中，切回贝斯不会覆盖。

## 功能与结构

保留两套应用的调音台、参考音、节拍器、练习计数/渐进提速、鼓机、可点奏指板、盲测与音程训练、五度圈、顺阶和弦、和弦映射、12 类可排序踏板、机架试音、实时监听、谱面查看、乐理与器材互动手册、主题/布局/校准与配置备份。

贝斯保留根音、根音+五度、琶音、Walking Bass 半音趋近及和声 Pad；吉他保留扫弦、分解琶音、强力和弦、爵士壳式与可演奏和弦指型。鼓机合并 Rock/Funk/Disco/Motown/Blues/Metal/Half-Time 全部 7 种节奏。

```text
Electric Instruments Studio/
├── electric_instruments_studio_app.py  # Mutex、原子绑定 HTTP、WebView2 与窗口图标
├── index.html                        # 共享控制台、调音台、指板与节拍器
├── instrument_profiles.js            # 两件乐器的调弦、音域、几何、手册、采样与音色数据
├── instrument_sampler.js             # 唯一采样器，按乐器缓存采样包
├── studio_state.js                   # 全局 / 乐器独立偏好、完整备份及输入校验
├── studio_audio.js                   # interactive 上下文与延迟诊断
├── bassline_circle.js                # 共享乐理 / 五度圈与两类演奏算法
├── bassline_drum.js                   # 共享鼓机
├── bassline_fx.js                     # 共享 12 类效果器与箱体
├── bassline_tools.js                  # 工作台偏好、谱面懒加载、配置导入导出
├── studio-redesign.css
├── vendor/                           # pitchy、fft、原生 UI 控件与许可证
├── alphatab/                         # 唯一 alphaTab 与 Bravura 字体 / 许可证
├── samples/
│   ├── bass-electric/                # 17 个 MP3 + ATTRIBUTION.txt
│   └── guitar-electric/              # 17 个 MP3 + ATTRIBUTION.txt / 上游许可证
├── tests/                            # Node、Python、真实 WebView2 集成检查
├── build_desktop.py / version_info.txt
├── requirements.txt / requirements-build.txt
├── create_desktop_shortcut.ps1
├── START_ELECTRIC_INSTRUMENTS_STUDIO.bat
├── build/                            # 忽略：打包临时文件和验证日志
└── dist/                             # 忽略：onedir / onefile 两种产物
```

## 配置与音频

配置根键为 `electric-instruments-studio.v1`。`global` 保存主题、音量、节拍器、设备/校准、鼓机与面板布局；`instruments.bass` / `instruments.guitar` 分别保存调弦、显示、左右手、指板状态、五度圈状态和效果链。备份包含两件乐器与所有全局项。导入先校验完整结构，再整体替换并刷新页面；无效备份不会覆盖现有设置。旧项目的数据不会被新项目读取或覆盖。

桌面配置目录：`%LOCALAPPDATA%\Electric Instruments Studio\WebView2`。Mutex：`Global\ElectricInstrumentsStudioSingleInstance`。先获取 Mutex，再绑定 `127.0.0.1:42001`；遇到占用依次尝试 42010–42049，最后交由系统分配。套接字直接绑定并保留，避免“探测成功、真正启动时又被抢占”。

Web storage 的同源规则包含端口。固定首选 42001 保留正常启动时的同源性；外部程序占用端口时会使用另一端口的独立存储。可在原端口释放后重启恢复原设置，或通过整套备份迁移配置。新旧项目的 WebView2 用户数据目录彼此独立。

所有自行创建的实时 AudioContext 都由 `studio_audio.js` 使用 `{ latencyHint: 'interactive' }` 创建，旧环境回退无参数构造。输入关闭回声消除、降噪和自动增益；8192 点音高分析为输入侧链，效果器电平分析也为侧链，监听主路径经过效果链、保护限幅器与总音量输出。两套真实采样均保留起始偏移、动态低通、同弦截断和合成兜底；首屏后台只预取当前乐器，另一套在首次切换时加载。

收音区和效果器区每秒更新 `baseLatency + outputLatency` 估算，不含输入设备、驱动与完整声学往返延迟，API 缺失时显示估算不可用。音频校准区提供外置声卡、48 kHz、低缓冲与关闭 Windows 音频增强等提示。实际可用缓冲和延迟由声卡、驱动及 Windows 音频设置决定。

## 测试

在项目根目录运行，Node 无 npm 依赖；Python 单元测试使用标准库：

```powershell
node --test tests/*.test.cjs
python -m unittest discover -s tests -p 'test_*.py' -v
python tests/webview_smoke.py
```

Node 包含两套原始五度圈 / 采样器的全部断言，并补充状态隔离、整套备份、存储拒绝、缓存切换/止音、interactive 降级和延迟计算。Python 验证端口纯函数、真实端口占用与 HTTP 资源、全部占用时的系统端口、Mutex 释放和打包参数。WebView2 检查使用临时用户数据目录，验证真实 DOM、双向切换、采样解码、本地谱面渲染、12 类效果器音频图等；不访问真实麦克风、不播放测试声音、不污染实际用户设置。

## 打包

```powershell
python -m pip install -r requirements-build.txt
python build_desktop.py --mode onedir
python build_desktop.py --mode onefile
python tests/verify_packages.py
```

默认 `python build_desktop.py` 即 onedir。脚本输出绝对路径、总体积、文件数和耗时。PE 产品名、描述、内部名、原始文件名与版本 1.0.0.0 由 `version_info.txt` 统一设置，绑定源贝斯图标，打包全部前端代码、字体和两份采样及署名。

`verify_packages.py` 核对两种 EXE 的 PE 版本、中文描述、图标，并逐字节比对目录版资源与单文件内嵌资源；需先完成两种打包。

| 方式 | 输出 | 启动与分发 |
|---|---|---|
| onedir（推荐） | `dist/onedir/Electric Instruments Studio/Electric Instruments Studio.exe` | 资源直接读取，无启动解压；需保留整个目录 |
| onefile | `dist/onefile/Electric Instruments Studio.exe` | 分发方便；启动需解压 `_MEIPASS`，耗时随磁盘与安全软件变化 |
| 未来 Tauri | 尚未迁移 | 可复用现有 Web 前端；引入 Rust、构建与安装迁移成本，仍需验证音频和 WebView2 行为 |

一键创建推荐目录版桌面快捷方式：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\create_desktop_shortcut.ps1
# 单文件版：在上面命令末尾加 -Mode onefile
```

alphaTab 仅进入「谱面查看器」或导入非 PDF 谱面时加载；PDF 使用内置查看器。依赖依据：[pywebview API](https://github.com/r0x0r/pywebview/blob/master/docs/api/README.md)、[Web Audio 延迟](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/baseLatency)、[alphaTab API](https://www.alphatab.net/docs/reference/api/tex)。
