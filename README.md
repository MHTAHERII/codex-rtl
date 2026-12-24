# Codex Smart RTL & UI Patcher

A smart RTL (Right-to-Left) patcher with a floating settings panel for the **OpenAI Codex** desktop application (inspired by `antigravity-rtl`).

This CLI tool injects an RTL engine into Codex's Electron core (`app.asar`), adding full support for **Persian (Farsi)**, **Arabic**, and **Hebrew** with smart auto-direction, custom typography, and live controls.

## Features

- **Smart Auto-Direction**: Automatically detects RTL vs LTR per paragraph across assistant responses, user messages, and the ProseMirror composer.
- **Force RTL Mode**: Align all chat messages to the right even when a paragraph starts with English words.
- **Custom Typography**: Separate font settings for Persian/Arabic text, English text, and Code blocks.
- **Vazirmatn Built-in**: Bundles `Vazirmatn-Variable.woff2` offline as the default Persian/Arabic font.
- **Line Height & Font Size Controls**: Live sliders with one-click reset buttons.
- **Persian Keyboard Fix**: Maps `Shift + 2` to type `@` instead of `٬` on Persian keyboards.
- **LTR Protection**: Strictly keeps code blocks, inline code, diffs, and integrated terminals (`xterm`) left-to-right.
- **Owl-Electron Cache Aware**: Automatically invalidates Codex's `.owl-cjs-cache` bytecode cache for the patched entry file.
- **Quick Toggle Shortcut**: Press `Alt + R` anytime inside Codex to toggle RTL on/off.

## Usage

Make sure [Node.js](https://nodejs.org) (v18+) is installed, then run directly via `npx`:

```bash
npx github:MHTAHERII/codex-rtl
```

Or clone and run locally:

```bash
git clone https://github.com/MHTAHERII/codex-rtl.git
cd codex-rtl
npm install
node ./bin/index.js
```

### CLI Options

| Flag | Description |
| :--- | :--- |
| `--check` | Read-only compatibility & status check on your Codex `app.asar` |
| `--restore` | Restore the original Codex `app.asar` from `app.asar.bak` |
| `--force` | Re-apply or update the RTL patch even if already patched |
| `--path <file>` | Target a specific `app.asar` file path |

### Windows Store (MSIX) Note

On Windows, OpenAI Codex is distributed via the Microsoft Store under `C:\Program Files\WindowsApps\OpenAI.Codex_*\app\resources\app.asar`, which is owned by `TrustedInstaller` (read-only).

You can either:
1. Copy the `app` folder to a user-writable directory (e.g. `%LOCALAPPDATA%\Codex-RTL\app`), patch it with `--path "%LOCALAPPDATA%\Codex-RTL\app\resources\app.asar"`, and run `Codex.exe` from there.
2. Or grant write permissions to the package directory and run PowerShell as Administrator.

### macOS / Linux

```bash
sudo node ./bin/index.js
# Restore:
sudo node ./bin/index.js --restore
```

---

<div dir="rtl">

# اصلاح‌کننده هوشمند راست‌به‌چپ برای Codex

یک پچر راست‌به‌چپ (RTL) همراه با پنل تنظیمات شناور برای اپلیکیشن دسکتاپ **OpenAI Codex** (با الهام از `antigravity-rtl`).

## امکانات

- **راست‌چین هوشمند (Smart Auto-Direction)**: تشخیص خودکار زبان فارسی/عربی/عبری در برابر انگلیسی برای هر پاراگراف، هم در پاسخ‌های مدل و هم در باکس تایپ (ProseMirror).
- **حالت راست‌چین اجباری (Force RTL)**: راست‌چین کردن تمام پیام‌ها حتی اگر با کلمه انگلیسی شروع شده باشند.
- **تنظیمات فونت جداگانه**: امکان انتخاب فونت مجزا برای متن فارسی، متن انگلیسی و بلوک‌های کد.
- **فونت وزیرمتن داخلی**: فونت متغیر `Vazirmatn` به صورت آفلاین و پیش‌فرض داخل پچ قرار دارد.
- **تنظیم فاصله خطوط و سایز فونت**: اسلایدرهای زنده با دکمه ریست.
- **اصلاح کیبورد فارسی**: تبدیل `Shift + 2` از `٬` به `@` در کیبورد فارسی.
- **حفظ چپ‌به‌راست بودن کد و ترمینال**: بلوک‌های کد، کدهای خطی و ترمینال داخلی کاملاً LTR باقی می‌مانند.
- **کلید میانبر**: با `Alt + R` می‌توانید هر لحظه RTL را خاموش یا روشن کنید.

## آموزش نصب و اجرا

بدون نیاز به دانلود یا کلون کردن پروژه، کافیست مطمئن شوید [Node.js](https://nodejs.org) نصب است و دستور زیر را در ترمینال اجرا کنید:

```bash
npx github:MHTAHERII/codex-rtl
```

### بررسی سازگاری (بدون تغییر فایل)

```bash
npx github:MHTAHERII/codex-rtl --check
```

### بازگردانی به حالت اولیه (Uninstall)

```bash
npx github:MHTAHERII/codex-rtl --restore
```

> **نکته برای ویندوز (Microsoft Store):** اگر کدکس از Microsoft Store داخل پوشه `WindowsApps` نصب شده و خطای دسترسی گرفتید، می‌توانید پوشه `app` را به یک مسیر دلخواه کپی کنید و با `--path` پچ بزنید، یا PowerShell را با دسترسی Administrator و مجوز نوشتن اجرا کنید.
> **نکته برای مک و لینوکس:** دستور بالا را همراه با `sudo` اجرا کنید.

</div>
