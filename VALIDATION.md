# 验证记录（2026-11-30）

- 只读源目录：521 个原文件 SHA-256 全部一致；两个目录未增删源文件。
- 贝斯原始 13 章手册、吉他原始 11 章手册及双方各 4 个调弦定义，与原始数据逐项一致。
- 原有 4 组 Node 测试完整迁移；新增隔离与音频诊断，共 6 组通过，0 失败、0 跳过。
- Python unittest：9 项通过，0 失败、0 跳过。端口优先策略、所有冲突回退、实际占用、HTTP 边界、真实 Windows Mutex 与打包参数均通过。
- 真实 Edge WebView2：36 项通过，启动 / 切换无脚本错误，使用独立临时配置与 OfflineAudioContext，不访问真实输入设备。
- 目录版 EXE 已成功打开：旧 Bassline 占用 42001 时实际绑定 42010；窗口标题、顶部切换器与布局正常。
- 两种产物：PE 1.0.0.0、中文描述、InternalName、OriginalFilename 与图标均通过；每种 59 项资源逐字节一致。
- JS（含 HTML 内联脚本）与 Python 语法检查通过，git diff --check 通过。

## 运行命令

```powershell
Set-Location 'C:\Users\chenq\Desktop\ai\Electric Instruments Studio'
node --test tests/*.test.cjs
python -m unittest discover -s tests -p 'test_*.py' -v
python tests/webview_smoke.py
python build_desktop.py --mode onedir
python build_desktop.py --mode onefile
python tests/verify_packages.py
```

## 构建结果

| 方式 | 体积 | 本次最终构建耗时 | 文件数 |
|---|---:|---:|---:|
| onedir | 38.50 MiB | 32.55 秒 | 216 |
| onefile | 19.84 MiB | 39.27 秒 | 1 |

目录版输出 `dist/onedir/Electric Instruments Studio/Electric Instruments Studio.exe`；单文件输出 `dist/onefile/Electric Instruments Studio.exe`。

构建与验证原始日志位于忽略目录 `build/`：`node-tests.log`、`python-tests.log`、`webview-tests.log`、`package-tests.log`、`onedir.log`、`onefile.log`。

## WebView2 检查项

- No startup errors
- Circle mounted
- alphaTab absent from startup path
- Guitar samples stay lazy
- Bass starts with five strings
- Live switch updates six-string geometry
- First guitar switch uses independent E key
- Guitar tuning menu rebuilt
- Theme shared
- Guitar styles mounted
- Guitar cabinet selected
- Bass tuning isolated
- Bass key isolated
- Bass fret span isolated
- Bass walking style isolated
- Bass effect chain isolated
- Guitar tuning isolated
- Guitar key isolated
- Guitar shell style isolated
- Guitar effect chain isolated
- Full guitar handbook retained
- All guitar MP3 files decoded offline
- All bass MP3 files decoded offline
- alphaTab loaded on score demand
- Offline score rendered with local Bravura font
- Night score preserved
- Score focus preserved
- bass: all 12 effect types retained
- bass: all effect graphs build
- guitar: all 12 effect types retained
- guitar: all effect graphs build
- Latency sums base and output
- Missing latency API degrades safely
- All seven drum presets retained
- Drum pattern included in complete backup
- Switching produces no runtime errors

## 验证边界

用户按 Esc 停止 Computer Use 后，未再进行桌面窗口操作。目录版已观察到成功启动；onefile 完成构建、PE 与内嵌资源核验，未单独打开其窗口。实际声卡输入、听感、设备驱动缓冲与端到端往返延迟未实测。状态栏显示浏览器估算值，不等同硬件测量。快捷方式脚本已提供，未替用户创建桌面快捷方式。

## 七弦吉他增量验证

新增 `BEADGBE` / `AEADGBE`，吉他音高门限降至 50 Hz；七弦逻辑画布高度为 446，六弦保持 390，按调弦自动恢复。第七弦使用独立 4800 Hz 低通参数，复用现有吉他采样的移调、同弦截断与合成兜底。

- `node --test tests/*.test.cjs`：6 组通过，0 失败，0 跳过。
- `python -m unittest discover -s tests -p 'test_*.py' -v`：9 项通过。
- `python tests/webview_smoke.py`：56 项真实 WebView2 检查通过，包括两种七弦调弦、七弦几何、单弦锁定、B1 / A1 参考音、含第七弦的和弦试听、七行 TAB、跨乐器状态隔离及恢复六弦。
- 新旧纯算法逐项比较：原有四种六弦调弦、12 根音、7 调式、三 / 七和弦与 4 种演奏风格，共 18,816 个指型结果与本次改动前完全一致。
- 持久化测试覆盖七弦预设切换、重载、完整备份恢复与返回六弦；采样测试覆盖第七弦 B1 / A1 真实采样音高、低通、同弦截断、异弦共鸣与合成兜底。

本次验证日志位于 `build/7-string/`。物理七弦乐器输入与主观听感仍需实际设备验证。
