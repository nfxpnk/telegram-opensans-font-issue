# Telegram Desktop font rendering lab

Open `index.html` in Google Chrome. All runtime assets are local. If local file restrictions prevent font loading, run this command in `U:\telegram-font` and visit **http://127.0.0.1:8000**:

```powershell
py -m http.server 8000 --bind 127.0.0.1
```

This project provides an editable comparison of the original font files. **It does not reproduce Qt rasterization in CSS or establish an experimentally confirmed single cause for the reported regression.** It exposes several verified changes that must be isolated. No artificial blur, shadow, opacity reduction, transformed text, or smoothing is used to manufacture a difference.

## Findings and causal limits

The releases differ in more than the Open Sans version:

1. The regular bundled font changes from **Open Sans 1.10 to 3.003**, built with kerning retained, Hebrew removed and the historical `I` alternate retained. The new font's vertical-only VTT hints interact differently with grid fitting and whole-pixel advances. The supplied new files include the later metadata and `б` hinting repair; they are not simply the first 3.003 files from the update commit.
2. The default Windows Qt 6 build changes from **6.11.2 to 6.12.0**. 7.3.5 also supports an explicitly selected Qt 5.15.19 build on non-ARM Windows. This page assumes the normal Qt 6 build; a tag alone does not prove which binary a user ran.
3. **7.3.5 forces `windows:fontengine=gdi`** unless FreeType or high-DPI downscale is selected. **7.4.7 removes that GDI override**, allowing Qt's default DirectWrite database when compiled with DirectWrite 3 support. Both versions explicitly select FreeType for the experimental FreeType/downscale options. Engine selection affects all font families, not just bundled Open Sans. GDI database selection is not an unconditional promise that every glyph uses GDI: fallback, color fonts, simulated styles and DPI can involve DirectWrite.
4. The new Qt patch set makes default DirectWrite hinting **PreferVerticalHinting at every scale**, preserving natural advances and horizontal subpixel positions instead of the full-hinting/GDI-compatible whole-pixel layout used by the unpatched default at DPR 1. Another patch chooses symmetric AA and `gasp` ranges using effective size × DPR. These are real rendering changes, with no equivalent CSS engine switch.
5. With Windows font smoothing disabled, the new UI library uses the system font for an otherwise empty/default font selection. Therefore, “Open Sans selected by default” does not necessarily mean Open Sans is the resolved face. Explicit custom fonts also undergo Telegram's size normalization against Open Sans; matching nominal sizes need not match the final pixel size.

**Chronology matters:** the linked issue reports onset at **7.4.5 beta / 7.4.6**, not specifically 7.4.7. Inspection of those two tags shows that both still force GDI. Thus the later GDI override removal cannot, by itself, explain the original onset. The Open Sans update and Qt upgrade are present by that point. The 7.4.7 engine/spacing changes are additional changes and attempted remedies, not proof that the original report was caused by a DirectWrite switch. Reports of system-font degradation are evidence to test the Qt upgrade, font resolution/normalization and DPI path independently; they do not experimentally identify one rasterizer as the cause.

The source establishes a changed font + changed Qt + later changed engine/hinting policy. A controlled same-byte native font test is still required to attribute the user's perceived blur among these factors. Chrome alone cannot resolve that attribution.

## Exact revisions

| Repository | Telegram 7.3.5 | Telegram 7.4.7 |
|---|---|---|
| tdesktop | [3a2a9a34e833d3243a13787215b8a7cdcf5dc3c3](https://github.com/telegramdesktop/tdesktop/tree/3a2a9a34e833d3243a13787215b8a7cdcf5dc3c3) | [85d55638476185e9af32aac888371ef9da06cfb9](https://github.com/telegramdesktop/tdesktop/tree/85d55638476185e9af32aac888371ef9da06cfb9) |
| Telegram/lib_ui | [c3f7343fdf16d212fcb31962bf267970481e00fc](https://github.com/desktop-app/lib_ui/tree/c3f7343fdf16d212fcb31962bf267970481e00fc) | [b635328ff739f38c495601b5fc5e03688210143d](https://github.com/desktop-app/lib_ui/tree/b635328ff739f38c495601b5fc5e03688210143d) |
| Telegram/lib_base | 42a0e5dd634e638de7115e5a4cfcdd72786853a3 | d3701cfd730f5463e441ec5bdc9ab78d0f0a6ef9 |
| cmake | 7ceca3019b4750d7a5acb2de0faffd523ee14095 | 58ed1ba6c41f8ecd5965b130e3ba0eb4f1eb7fb9 |
| desktop-app/patches (build dependency, not Git submodule) | [a59fc82462fb2987e9f0ee1498e2db694410ae81](https://github.com/desktop-app/patches/tree/a59fc82462fb2987e9f0ee1498e2db694410ae81) | [b6ab1d68dcb0ddff1f03628c110efc24db123c87](https://github.com/desktop-app/patches/tree/b6ab1d68dcb0ddff1f03628c110efc24db123c87) |

All tdesktop submodule gitlinks, font metadata, weights, `gasp` values, sizes and SHA-256 hashes are recorded in [references/manifest.json](references/manifest.json). Font URLs are `https://raw.githubusercontent.com/desktop-app/lib_ui/<lib_ui revision>/fonts/OpenSans-Regular.ttf` (and SemiBold, Italic, SemiBoldItalic). `collect_sources.py` extracts the exact Git blobs without font conversion.

Requested commits investigated:

- [70f645e5fd6e51ad259057bbd049322d80a6cbcf](https://github.com/telegramdesktop/tdesktop/commit/70f645e5fd6e51ad259057bbd049322d80a6cbcf): tdesktop gitlink update for Open Sans (also Linux Vulkan behavior).
- [6f18362ddc2fe5ba3aa59097f20373a800ffe89b](https://github.com/desktop-app/lib_ui/commit/6f18362ddc2fe5ba3aa59097f20373a800ffe89b): Open Sans 3.003, kerning retained and subsets/alternate described above.
- [1ed0f7dafe59eff6700d8f00a14402877cb828e6](https://github.com/telegramdesktop/tdesktop/commit/1ed0f7dafe59eff6700d8f00a14402877cb828e6): Qt 6.11.2 → 6.12.0 and associated build changes.
- [63370c0cc8f184429b18f679a135355514041edd](https://github.com/desktop-app/lib_ui/commit/63370c0cc8f184429b18f679a135355514041edd): corrected Open Sans metadata, semibold `gasp`/x-height, and Cyrillic `б` bowl hinting. Regular font size goes from 136400 bytes in the initial update to 136424 bytes in the actual 7.4.7 pin.
- [d7ba51754fa93cd37b79df630c9ad2737cc36d97](https://github.com/telegramdesktop/tdesktop/commit/d7ba51754fa93cd37b79df630c9ad2737cc36d97): removes forced GDI; reverts `33717133b284bc8db3a0444d6eeec8ecb7e8ca99`.
- UI-library [4e4bcf584ad92234cecfeb5cc1735604845b6815](https://github.com/desktop-app/lib_ui/commit/4e4bcf584ad92234cecfeb5cc1735604845b6815) switches the default to the system font when Windows smoothing is off.

## Verified rendering parameters

| Parameter | Source finding / dependency | Browser treatment |
|---|---|---|
| Regular message size | `msgFont: font(fsize)`; `fsize: 13px` at 100% style scale, in both pins | 13 CSS px baseline; adjustable 10–30 |
| Family | Bundled Open Sans 1.10 / 3.003, except user overrides, script fallback, and new smoothing-off system fallback | Unique `TelegramOld` / `TelegramNew` aliases bypass installed Open Sans |
| Weight | `QFont::Normal` for regular; `DemiBold` for bold flag | 400 regular, 600 semibold, each with its own actual TTF |
| Line height | Style lineHeight 0 means font height; rounded `QFontMetricsF(font).height()` through `ComputeMetrics`; may vary with fallback/run content | CSS `normal`, explicitly approximate. No invented Qt pixel height; numeric override available |
| Vertical font headers | Both regular files: units/em 2048; hhea ascent 2189, descent −600, gap 0 | These imply ~17.7036 px unrounded hhea extent at 13 px, **not a verified Qt line step** |
| Letter spacing | No explicit adjustment in regular font initialization; QFont default spacing | 0 px added spacing; adjustable |
| Kerning | No override in initialization; QFont defaults to enabled; new font build retains kerning | `font-kerning: normal/none`; Chrome shaping/rounding can differ |
| Hinting | Default QFont preference; new DirectWrite patch maps default to vertical at DPR 1 as well as scaled displays | No CSS control over Qt hinting or its bytecode interpreter |
| Antialiasing | Engine, Windows smoothing/ClearType settings, `gasp`, size and target surface dependent | Chrome decides; no claim of Qt equivalence |
| Subpixel positions | New DirectWrite natural policy permits fractional horizontal positions; smoothing-disabled/no-AA path disables them | Chrome native positions; cannot select Qt's GDI-compatible grid |
| DPI / DPR | 100% baseline assumes 96 DPI and DPR 1; actual monitor/Qt/environment overrides matter | Observed browser DPR and viewport scale shown; OS scaling and Chrome zoom are not separately detectable |
| Scaling | Launcher uses RoundPreferFloor normally, PassThrough for fractional/high-DPI downscale options; downscale sets `QT_WIDGETS_HIGHDPI_DOWNSCALE=1` | Interface control multiplies font/spacing/line metrics only, a labeled exploration rather than full Qt interface scaling |
| Message layout | `msgMaxWidth: 430px`, `msgPadding: margins(11px,8px,11px,8px)` in both | Maximum 430 px including horizontal padding, equal areas, common colors/text; browser wrapping is not Qt wrapping |
| FreeType | Explicit alternative engine under the same conditions in both launchers; not the default Windows path under the stated baseline | Not emulated. No evidence established of a FreeType-specific change causing this Windows baseline regression |

Selecting another family in Telegram can adjust its pixel size by up to eight pixels to match Open Sans's measured lowercase height (`ComputeMetrics`). The browser family selector intentionally uses the chosen CSS size directly: it isolates the face and does not claim to reproduce that normalization.

## Source evidence with line references

Local source snapshots preserve original line numbering in `references/sources/{old,new}/`. Online links below use immutable revisions.

- Both `Telegram/SourceFiles/ui/chat/chat.style`: [old L14–25](https://github.com/telegramdesktop/tdesktop/blob/3a2a9a34e833d3243a13787215b8a7cdcf5dc3c3/Telegram/SourceFiles/ui/chat/chat.style#L14-L25), [new L14–25](https://github.com/telegramdesktop/tdesktop/blob/85d55638476185e9af32aac888371ef9da06cfb9/Telegram/SourceFiles/ui/chat/chat.style#L14-L25): max width, font, padding.
- `ui/basic.style` [old L53–55, L84–90](https://github.com/desktop-app/lib_ui/blob/c3f7343fdf16d212fcb31962bf267970481e00fc/ui/basic.style#L53-L90): base size and metric-derived line height; corresponding new snapshot has the same declarations.
- Regular message style inheritance: `ui/chat/chat.style` L106 → `historyTextStyle`; `chat_helpers/chat_helpers.style` old L1289/new L1301 → `defaultTextStyle`. Neither inheritance layer overrides regular font size or line height.
- `ui/style/style_core_font.cpp`: [old L166–180](https://github.com/desktop-app/lib_ui/blob/c3f7343fdf16d212fcb31962bf267970481e00fc/ui/style/style_core_font.cpp#L166-L180) metrics; [old L307–357](https://github.com/desktop-app/lib_ui/blob/c3f7343fdf16d212fcb31962bf267970481e00fc/ui/style/style_core_font.cpp#L307-L357) family, size, normal/demibold; [new L167–178](https://github.com/desktop-app/lib_ui/blob/b635328ff739f38c495601b5fc5e03688210143d/ui/style/style_core_font.cpp#L167-L178) Windows smoothing check; [new L327–358](https://github.com/desktop-app/lib_ui/blob/b635328ff739f38c495601b5fc5e03688210143d/ui/style/style_core_font.cpp#L327-L358) fallback and weight; new L387–398 loads resource fonts.
- `ui/text/text.cpp`: both pins L1721–1742 default line metrics and L2264 onward `String::lineHeight()`; [old immutable source](https://github.com/desktop-app/lib_ui/blob/c3f7343fdf16d212fcb31962bf267970481e00fc/ui/text/text.cpp#L2264-L2271).
- `core/launcher.cpp`: [old L82–98](https://github.com/telegramdesktop/tdesktop/blob/3a2a9a34e833d3243a13787215b8a7cdcf5dc3c3/Telegram/SourceFiles/core/launcher.cpp#L82-L98) forced engine; [new L82–92](https://github.com/telegramdesktop/tdesktop/blob/85d55638476185e9af32aac888371ef9da06cfb9/Telegram/SourceFiles/core/launcher.cpp#L82-L92) default/FreeType selection; old L370–383 and new L367–380 DPI/downscale policy.
- `Telegram/build/qt_version.py`: [old L3–13](https://github.com/telegramdesktop/tdesktop/blob/3a2a9a34e833d3243a13787215b8a7cdcf5dc3c3/Telegram/build/qt_version.py#L3-L13), [new L3–5](https://github.com/telegramdesktop/tdesktop/blob/85d55638476185e9af32aac888371ef9da06cfb9/Telegram/build/qt_version.py#L3-L5). `prepare/prepare.py` old L520 onward/new L530 onward pins desktop-app/patches; Qt stage applies the version-specific patch directory.
- Upstream Qt 6.12.0 [`qwindowsintegration.cpp` L477–491](https://github.com/qt/qtbase/blob/v6.12.0/src/plugins/platforms/windows/qwindowsintegration.cpp#L477-L491): FreeType, DirectWrite 3 default, GDI fallback. Raw snapshots for **both** Qt tags are in `references/qt/`; these are upstream sources before Telegram patches.
- Qt [`qfont.cpp` L212](https://github.com/qt/qtbase/blob/v6.12.0/src/gui/text/qfont.cpp#L212), L970 and L1380: default kerning and hinting. Default font attributes can inherit application configuration; this investigation does not pretend to measure an arbitrary user's runtime font.
- Old patches `qtbase_6.11.2/0071-follow-windows-font-smoothing-in-directwrite.patch`; new [`qtbase_6.12.0/0065-follow-windows-font-smoothing-in-directwrite.patch`](https://github.com/desktop-app/patches/blob/b6ab1d68dcb0ddff1f03628c110efc24db123c87/qtbase_6.12.0/0065-follow-windows-font-smoothing-in-directwrite.patch), L5–25 rationale: read `SPI_GETFONTSMOOTHING`; DPR 1 aliased path; real grayscale masks through `IDWriteFactory2` instead of luminance-converted ClearType. This policy was already present in the old patch set; do not characterize all smoothing support as newly introduced in 7.4.7.
- New [`0076-windows-symmetric-antialiasing-with-scaling.patch`](https://github.com/desktop-app/patches/blob/b6ab1d68dcb0ddff1f03628c110efc24db123c87/qtbase_6.12.0/0076-windows-symmetric-antialiasing-with-scaling.patch): L6–27 rationale, effective pixel size × maximum application DPR, `gasp` lookup and vertical hinting.
- New [`0078-windows-natural-antialiasing-by-default.patch`](https://github.com/desktop-app/patches/blob/b6ab1d68dcb0ddff1f03628c110efc24db123c87/qtbase_6.12.0/0078-windows-natural-antialiasing-by-default.patch): L5–15 rationale, L23 onward default→vertical hinting. Horizontal positions and advances explain how the same system font can render differently without different font bytes.
- [Issue #31682](https://github.com/telegramdesktop/tdesktop/issues/31682) supplies the reported onset and subjective symptoms, not a controlled measurement. Source snapshots and font tables are the basis for the technical findings here.

## Experiments and use

**Font differences.** Start with synchronized controls and “Each version’s original”. Text is selectable/editable; editing either panel mirrors the exact text into the other, independently of the control synchronization checkbox. Family, regular/semibold, 10–30 px size, 100–200% scale, letter spacing, line height and kerning are adjustable. Reset restores the verified 13 px base and browser-normal metric approximation. Independent settings are exploratory and no longer isolate only the font. “Both use 7.3.5/7.4.7 file” establishes a browser control: with matched settings both sides use identical bytes and the same pipeline, so no engine difference is manufactured.

Native image importing and pixel inspection have been removed at the user's request. Engine-only and complete-version comparisons cannot be reproduced accurately in browser-native text; they are not offered as simulated comparison modes. The research evidence remains available in `references/`.

No native Telegram captures were supplied or generated during this task. `chrome-comparison.png` is a browser QA screenshot, not a Telegram screenshot.

## Why not Canvas, WASM or an automatic native renderer?

Canvas text still uses Chrome's font/shaping infrastructure and does not expose a selectable Qt GDI/DirectWrite backend. CSS `font-smooth` variants are nonportable and do not select these native pipelines. There is no reliable CSS hinting, AA gamma, ClearType mode, pixel-grid-placement or Qt `gasp` override. Browser zoom/OS display scale cannot be programmatically set by this page.

A FreeType WASM port could isolate font bytecode/rasterization under explicitly chosen FreeType versions and flags. It would not reproduce Windows GDI or DirectWrite, Telegram's patched Qt font database, Windows smoothing settings or Qt's shaping/layout. A separate GDI/DirectWrite helper could isolate those engines but would still not authenticate the exact Qt rendering without matching Qt's layout and glyph-mask/compositing behavior.

The strongest follow-up is a small Qt text harness built against the **exact patched Qt builds** with the same font resources and Telegram text layout. Render to a window at the target DPI and capture losslessly. QImage output can differ from on-screen ClearType/opaque versus transparent targets, so PNG export alone requires validation. A stock PySide/PyQt wheel is not the patched Telegram Qt build. The page limits itself to browser font comparison rather than claiming bit-exact Qt reproduction. No Telegram compilation is required to use the page.

## Verification and reproducibility

Tested in installed **Google Chrome 158.0.8127.88**, headless, DPR 1, with Python Playwright. All four regular/semibold browser faces loaded locally through both HTTP and direct file opening. Verified equal layout widths at 1440 and 760 viewport widths, exact shared text, baseline size, all controls, resets, synchronization, same-file mode, themes and editing; confirmed that PNG imports and the pixel inspector are absent. The same-file browser control produced **pixel-identical text crops**. No JavaScript errors occurred. The page screenshot was visually inspected. See [verification.json](references/verification.json). This verifies browser behavior, not subjective readability or native Telegram rendering.

Run again with installed `playwright` and `Pillow` Python packages and Google Chrome:

```powershell
py -X utf8 verify.py
```

The verifier starts and shuts down its own loopback HTTP server. Runtime page use requires no Python packages, npm packages, external CDNs or network access. Research-only scripts `collect_sources.py` and `collect_qt.py` rebuild the evidence bundle from the local source repositories / upstream Qt tags; network access is needed only when rebuilding evidence. Existing `tdesktop/` was read without modifying its checkout. `source-lib-ui/` and `source-patches/` are research Git clones, not page dependencies.

Remaining unverified items: installed Telegram binaries' exact build configuration, actual Windows rasterizer decisions for every glyph, resolved runtime font metrics/line step under each engine, same-byte native A/B screenshots, mixed-monitor behavior, user-specific smoothing and subjective readability. Therefore the underlying user-visible regression is narrowed to documented independent changes, not conclusively attributed by a native experiment.

## Font licensing

The original TTF bytes and embedded copyright/license notices are preserved. Old fonts identify Apache License 2.0; new fonts identify SIL Open Font License 1.1. See `fonts/old/LICENSE.txt`, `fonts/new/LICENSE.txt`, and the complete embedded name metadata in `references/manifest.json`. UI and Qt source snapshots retain their original copyright/license headers; they are evidence, not relicensed project code.
