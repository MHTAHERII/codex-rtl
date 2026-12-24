/* CODEX RTL PATCH START */
;(() => {
    if (globalThis.__CODEX_RTL_PATCHED__) return;
    globalThis.__CODEX_RTL_PATCHED__ = true;

    try {
        const electron = require('electron');
        const fs = require('fs');
        const path = require('path');
        const os = require('os');

        if (!electron || !electron.app) return;

        const CONFIG_PATH = path.join(os.homedir(), '.codex-rtl.json');
        const FONT_PATH = path.join(__dirname, 'Vazirmatn-Variable.woff2');
        let cachedFontBase64 = null;

        function getFontBase64() {
            if (cachedFontBase64 !== null) return cachedFontBase64;
            try {
                if (fs.existsSync(FONT_PATH)) {
                    cachedFontBase64 = fs.readFileSync(FONT_PATH).toString('base64');
                } else {
                    cachedFontBase64 = '';
                }
            } catch (_e) {
                cachedFontBase64 = '';
            }
            return cachedFontBase64;
        }

        function readConfig() {
            const defaults = {
                faFont: '',
                enFont: '',
                codeFont: '',
                lh: '1.6',
                fs: '15',
                isRTL: true,
                forceRTL: false,
                fixAtSign: true
            };
            try {
                if (fs.existsSync(CONFIG_PATH)) {
                    const parsed = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
                    return { ...defaults, ...parsed };
                }
            } catch (_e) {}
            return defaults;
        }

        function buildRendererScript(fontBase64, rtlConfig) {
            return `
(() => {
    if (window.__CODEX_RTL_INITIALIZED__) return;
    window.__CODEX_RTL_INITIALIZED__ = true;

    const fontBase64 = ${JSON.stringify(fontBase64)};
    const rtlConfig = ${JSON.stringify(rtlConfig)};

    let isRTL = rtlConfig.isRTL !== false;
    let forceRTL = Boolean(rtlConfig.forceRTL);
    let fixAtSign = rtlConfig.fixAtSign !== false;

    const savedFaFont = rtlConfig.faFont || '';
    const savedEnFont = rtlConfig.enFont || '';
    const savedCodeFont = rtlConfig.codeFont || '';
    const savedLH = rtlConfig.lh || '1.6';
    const savedFS = rtlConfig.fs || '15';

    // 1. Self-contained Floating Widget Styles
    if (!document.getElementById('codex-rtl-widget-style')) {
        const widgetStyle = document.createElement('style');
        widgetStyle.id = 'codex-rtl-widget-style';
        widgetStyle.textContent = \`
            :root {
                --crtl-bg: #ffffff;
                --crtl-text: #111827;
                --crtl-muted: #6b7280;
                --crtl-border: #e5e7eb;
                --crtl-input-bg: #f3f4f6;
                --crtl-trigger-bg: rgba(243, 244, 246, 0.9);
                --crtl-trigger-fg: #374151;
                --crtl-tooltip-bg: #1f2937;
                --crtl-tooltip-fg: #f9fafb;
                --crtl-accent: #10a37f;
                --crtl-off: rgba(156, 163, 175, 0.45);
                --crtl-shadow: 0 10px 30px rgba(0, 0, 0, 0.14);
            }
            :root[data-theme="dark"], :root.dark, .dark, [data-theme="dark"] {
                --crtl-bg: #171717;
                --crtl-text: #f3f4f6;
                --crtl-muted: #9ca3af;
                --crtl-border: #2e2e2e;
                --crtl-input-bg: #262626;
                --crtl-trigger-bg: rgba(38, 38, 38, 0.9);
                --crtl-trigger-fg: #d1d5db;
                --crtl-tooltip-bg: #262626;
                --crtl-tooltip-fg: #f3f4f6;
                --crtl-accent: #10a37f;
                --crtl-off: rgba(115, 115, 115, 0.45);
                --crtl-shadow: 0 10px 30px rgba(0, 0, 0, 0.45);
            }
            @media (prefers-color-scheme: dark) {
                :root:not([data-theme="light"]):not(.light) {
                    --crtl-bg: #171717;
                    --crtl-text: #f3f4f6;
                    --crtl-muted: #9ca3af;
                    --crtl-border: #2e2e2e;
                    --crtl-input-bg: #262626;
                    --crtl-trigger-bg: rgba(38, 38, 38, 0.9);
                    --crtl-trigger-fg: #d1d5db;
                    --crtl-tooltip-bg: #262626;
                    --crtl-tooltip-fg: #f3f4f6;
                    --crtl-shadow: 0 10px 30px rgba(0, 0, 0, 0.45);
                }
            }
            .codex-rtl-container {
                position: fixed;
                bottom: 14px;
                right: 14px;
                width: 38px;
                height: 38px;
                direction: ltr !important;
                z-index: 2147483640;
                overflow: visible !important;
                font-family: ui-sans-serif, system-ui, -apple-system, sans-serif !important;
                box-sizing: border-box;
            }
            .codex-rtl-container *, .codex-rtl-container *::before, .codex-rtl-container *::after {
                box-sizing: border-box;
            }
            .codex-rtl-trigger {
                width: 38px;
                height: 38px;
                border-radius: 9999px;
                background: var(--crtl-trigger-bg);
                color: var(--crtl-trigger-fg);
                border: 1px solid var(--crtl-border);
                box-shadow: var(--crtl-shadow);
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                opacity: 0.78;
                transition: opacity 0.25s ease, transform 0.25s ease;
                backdrop-filter: blur(8px);
            }
            .codex-rtl-panel {
                position: absolute;
                bottom: 0;
                right: 0;
                width: 252px;
                border-radius: 16px;
                background: var(--crtl-bg);
                color: var(--crtl-text);
                border: 1px solid var(--crtl-border);
                box-shadow: var(--crtl-shadow);
                padding: 12px 14px;
                display: flex;
                flex-direction: column;
                gap: 9px;
                font-size: 12px;
                transform: scale(0.85);
                opacity: 0;
                pointer-events: none;
                transform-origin: bottom right;
                transition: transform 0.22s ease, opacity 0.22s ease;
            }
            .codex-rtl-container:hover .codex-rtl-trigger,
            .codex-rtl-container:focus-within .codex-rtl-trigger {
                opacity: 0;
                transform: scale(0.5);
                pointer-events: none;
            }
            .codex-rtl-container:hover .codex-rtl-panel,
            .codex-rtl-container:focus-within .codex-rtl-panel {
                transform: scale(1);
                opacity: 1;
                pointer-events: auto;
            }
            .codex-rtl-header {
                text-align: center;
                padding-bottom: 8px;
                border-bottom: 1px solid var(--crtl-border);
                font-size: 13.5px;
                font-weight: 600;
                letter-spacing: -0.01em;
            }
            .codex-rtl-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
            }
            .codex-rtl-label-wrap {
                display: inline-flex;
                align-items: center;
                gap: 4px;
                font-size: 12px;
                font-weight: 500;
                color: var(--crtl-text);
                opacity: 0.9;
                white-space: nowrap;
            }
            .codex-rtl-sep {
                height: 1px;
                width: 100%;
                background: var(--crtl-border);
                margin: 2px 0;
            }
            .codex-rtl-switch {
                position: relative;
                width: 40px;
                height: 22px;
                min-width: 40px;
                border-radius: 9999px;
                border: none;
                padding: 0;
                cursor: pointer;
                background: var(--crtl-off);
                display: inline-flex;
                align-items: center;
                transition: background-color 0.2s ease;
                outline: none;
            }
            .codex-rtl-switch[aria-checked="true"] {
                background: var(--crtl-accent);
            }
            .codex-rtl-knob {
                width: 16px;
                height: 16px;
                border-radius: 9999px;
                background: #ffffff;
                box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
                transform: translateX(3px);
                transition: transform 0.2s ease;
            }
            .codex-rtl-switch[aria-checked="true"] .codex-rtl-knob {
                transform: translateX(21px);
            }
            .codex-rtl-input {
                width: 116px;
                padding: 4px 8px;
                border-radius: 6px;
                font-size: 11px;
                background: var(--crtl-input-bg);
                color: var(--crtl-text);
                border: 1px solid var(--crtl-border);
                outline: none;
            }
            .codex-rtl-input:focus {
                border-color: var(--crtl-accent);
            }
            .codex-rtl-range-wrap {
                display: inline-flex;
                align-items: center;
                gap: 6px;
            }
            .codex-rtl-range {
                width: 82px;
                height: 4px;
                cursor: pointer;
                accent-color: var(--crtl-accent);
            }
            .codex-rtl-reset-btn {
                background: transparent;
                border: none;
                color: var(--crtl-muted);
                cursor: pointer;
                padding: 2px;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                opacity: 0.7;
                transition: opacity 0.15s ease, color 0.15s ease;
            }
            .codex-rtl-reset-btn:hover {
                opacity: 1;
                color: var(--crtl-text);
            }
            .codex-rtl-settings-group {
                display: flex;
                flex-direction: column;
                gap: 8px;
                transition: opacity 0.2s ease;
            }
            .codex-rtl-settings-group.is-disabled {
                opacity: 0.4;
                pointer-events: none;
            }
            .codex-rtl-info {
                position: relative;
                display: inline-flex;
                align-items: center;
                color: var(--crtl-muted);
                cursor: help;
            }
            .codex-rtl-info:hover {
                color: var(--crtl-text);
            }
            .codex-rtl-tooltip {
                position: absolute;
                bottom: calc(100% + 7px);
                left: 50%;
                transform: translateX(-50%);
                width: 185px;
                padding: 6px 8px;
                border-radius: 7px;
                background: var(--crtl-tooltip-bg);
                color: var(--crtl-tooltip-fg);
                border: 1px solid var(--crtl-border);
                font-size: 11px;
                line-height: 1.4;
                text-align: center;
                white-space: normal;
                visibility: hidden;
                opacity: 0;
                pointer-events: none;
                transition: opacity 0.15s ease;
                z-index: 2147483647;
                box-shadow: var(--crtl-shadow);
            }
            .codex-rtl-info:hover .codex-rtl-tooltip {
                visibility: visible;
                opacity: 1;
            }
            .codex-rtl-footer {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 6px;
                font-size: 11px;
                font-weight: 600;
                color: var(--crtl-muted);
                text-decoration: none !important;
                padding-top: 2px;
                transition: color 0.15s ease;
            }
            .codex-rtl-footer:hover {
                color: #eab308;
            }
        \`;
        document.head.appendChild(widgetStyle);
    }

    // 2. Dynamic RTL & Typography Styles
    const rtlStyle = document.createElement('style');
    rtlStyle.id = 'codex-rtl-style';

    const updateDynamicCSS = (faFont, enFont, codeFont, lh, fs) => {
        let faFontRule = '';
        let faFontName = "'CodexPersianFont'";

        if (faFont) {
            const safeFa = faFont.replace(/['"\\\\]/g, '');
            const baseFaFont = safeFa.replace(/[-\\s]?Regular$/i, '');
            faFontName = "'CodexUserPersianFont', 'CodexPersianFont'";
            faFontRule = \`
                @font-face {
                    font-family: 'CodexUserPersianFont';
                    src: local('\${safeFa}'), local('\${baseFaFont}');
                    font-weight: 400;
                    unicode-range: U+0600-06FF, U+0750-077F, U+08A0-08FF, U+FB50-FDFF, U+FE70-FEFF;
                }
                @font-face {
                    font-family: 'CodexUserPersianFont';
                    src: local('\${baseFaFont} Bold'), local('\${baseFaFont}-Bold'), local('\${baseFaFont}Bold');
                    font-weight: 700;
                    unicode-range: U+0600-06FF, U+0750-077F, U+08A0-08FF, U+FB50-FDFF, U+FE70-FEFF;
                }
            \`;
        }

        const safeEn = enFont ? enFont.replace(/['"\\\\]/g, '') : '';
        const safeCode = codeFont ? codeFont.replace(/['"\\\\]/g, '') : '';

        const enFontStr = safeEn
            ? \`'\${safeEn}', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif\`
            : 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        const codeFontStr = safeCode
            ? \`'\${safeCode}', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace\`
            : 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace';

        const embeddedFontRule = fontBase64 ? \`
            @font-face {
                font-family: 'CodexPersianFont';
                src: url('data:font/woff2;base64,\${fontBase64}') format('woff2');
                font-weight: 100 900;
                unicode-range: U+0600-06FF, U+0750-077F, U+08A0-08FF, U+FB50-FDFF, U+FE70-FEFF;
            }
        \` : '';

        const forceRtlStyle = forceRTL ? \`
            [data-markdown-text-style="assistant-message"] > *:not(pre):not(code),
            [data-user-message-bubble],
            [data-user-message-bubble] > *:not(pre):not(code),
            .inline-markdown,
            .prose > *:not(pre):not(code),
            .markdown-body > *:not(pre):not(code) {
                direction: rtl !important;
                text-align: right !important;
                unicode-bidi: isolate !important;
            }
        \` : '';

        rtlStyle.textContent = \`
            \${faFontRule}
            \${embeddedFontRule}

            :root, html, body {
                font-family: \${faFontName}, \${enFontStr}, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji" !important;
                --markdown-line-height: \${lh};
            }

            /* Chat Typography: Font Size & Line Height */
            [data-markdown-text-style="assistant-message"],
            [data-user-message-bubble],
            .user-message-edit,
            .ProseMirror,
            .ProseMirror p,
            .prose,
            .markdown-body {
                font-size: \${fs}px !important;
                line-height: \${lh} !important;
            }

            [data-markdown-text-style="assistant-message"] p,
            [data-markdown-text-style="assistant-message"] li,
            [data-markdown-text-style="assistant-message"] blockquote,
            [data-user-message-bubble] p,
            [data-user-message-bubble] li,
            .message-bubble-group p,
            .message-bubble-group li {
                line-height: \${lh} !important;
            }

            /* Smart Plaintext Direction */
            p, h1, h2, h3, h4, h5, h6, ul, ol, blockquote {
                unicode-bidi: plaintext;
                text-align: start;
            }

            [data-markdown-text-style="assistant-message"] > *,
            [data-user-message-bubble] > *,
            .inline-markdown,
            .prose > *,
            .markdown-body > * {
                unicode-bidi: plaintext;
                text-align: start;
            }

            \${forceRtlStyle}

            /* RTL List Padding Fix */
            ul[dir="rtl"], ol[dir="rtl"],
            [dir="rtl"] ul, [dir="rtl"] ol {
                padding-left: 0 !important;
                padding-right: 1.35rem !important;
            }
            [dir="rtl"] ul ul, [dir="rtl"] ul ol,
            [dir="rtl"] ol ul, [dir="rtl"] ol ol,
            ul[dir="rtl"] ul, ul[dir="rtl"] ol,
            ol[dir="rtl"] ul, ol[dir="rtl"] ol {
                padding-left: 0 !important;
                padding-right: 2.25rem !important;
            }

            /* Blockquote RTL border fix */
            blockquote[dir="rtl"], [dir="rtl"] blockquote {
                border-left: none !important;
                border-right: 3px solid var(--color-border-subtle, #4b5563) !important;
                padding-left: 0 !important;
                padding-right: 1rem !important;
            }

            /* Composer / Input */
            .ProseMirror, .ProseMirror p,
            [contenteditable="true"], [contenteditable="true"] p,
            textarea {
                unicode-bidi: isolate !important;
                text-align: start !important;
            }

            /* Sidebar & Truncated Titles */
            .sidebar-item, .sidebar-item *, .truncate {
                unicode-bidi: plaintext !important;
                text-align: start !important;
            }

            /* Strictly Keep Code Blocks, Inline Code, Diffs, and Terminals LTR */
            pre, code, pre *, code *,
            .font-code, .font-code *,
            [data-markdown-copy="inline-code"],
            .bg-token-text-code-block-background,
            .bg-token-text-code-block-background *,
            .bg-codex-terminal-background,
            .bg-codex-terminal-background *,
            .xterm, .xterm * {
                unicode-bidi: isolate !important;
                direction: ltr !important;
                text-align: left !important;
                font-family: \${codeFontStr} !important;
            }
        \`;
    };

    document.head.appendChild(rtlStyle);
    updateDynamicCSS(savedFaFont, savedEnFont, savedCodeFont, savedLH, savedFS);

    // 3. Smart Auto-Direction Observer
    const RTL_CHAR_RE = /[\\u0591-\\u07FF\\uFB1D-\\uFDFD\\uFE70-\\uFEFC]/;
    const STRONG_CHAR_RE = /[A-Za-z\\u0591-\\u07FF\\uFB1D-\\uFDFD\\uFE70-\\uFEFC]/;

    const INPUT_SELECTOR = '.ProseMirror p, .ProseMirror, [contenteditable="true"] p, [contenteditable="true"], textarea';
    const MESSAGE_SELECTOR = [
        '[data-markdown-text-style="assistant-message"] > *',
        '[data-markdown-text-style="assistant-message"] p',
        '[data-markdown-text-style="assistant-message"] li',
        '[data-markdown-text-style="assistant-message"] h1',
        '[data-markdown-text-style="assistant-message"] h2',
        '[data-markdown-text-style="assistant-message"] h3',
        '[data-markdown-text-style="assistant-message"] h4',
        '[data-markdown-text-style="assistant-message"] blockquote',
        '[data-user-message-bubble]',
        '[data-user-message-bubble] > *',
        '[data-user-message-bubble] p',
        '.inline-markdown',
        '.message-bubble-group p',
        '.message-bubble-group li',
        '.prose > *',
        '.markdown-body > *'
    ].join(', ');

    function isCodeOrTerminal(el) {
        if (!el || el.nodeType !== 1) return true;
        const tag = el.tagName;
        if (tag === 'PRE' || tag === 'CODE' || tag === 'SVG' || tag === 'SCRIPT' || tag === 'STYLE') return true;
        if (el.closest('.codex-rtl-container, pre, code, .xterm, .bg-codex-terminal-background, .font-code')) return true;
        return false;
    }

    function detectDir(text) {
        const cleaned = (text || '').replace(/[\\u200B-\\u200F\\uFEFF]/g, '').trim();
        if (!cleaned) return null;
        const match = cleaned.match(STRONG_CHAR_RE);
        if (!match) return 'auto';
        return RTL_CHAR_RE.test(match[0]) ? 'rtl' : 'ltr';
    }

    function updateDir() {
        if (!isRTL) return;

        // Inputs & ProseMirror Composer
        document.querySelectorAll(INPUT_SELECTOR).forEach((el) => {
            if (isCodeOrTerminal(el)) return;
            const raw = el.tagName === 'TEXTAREA' ? el.value : el.textContent;
            const dir = detectDir(raw);
            if (dir) {
                if (el.getAttribute('dir') !== dir) el.setAttribute('dir', dir);
            } else {
                if (el.hasAttribute('dir')) el.removeAttribute('dir');
            }
        });

        // Chat Messages & Markdown
        document.querySelectorAll(MESSAGE_SELECTOR).forEach((el) => {
            if (isCodeOrTerminal(el)) return;
            let dir = 'auto';
            if (forceRTL) {
                dir = 'rtl';
            } else {
                const detected = detectDir(el.textContent);
                if (detected) dir = detected;
            }
            if (el.getAttribute('dir') !== dir) {
                el.setAttribute('dir', dir);
            }
        });
    }

    let rafPending = false;
    const scheduleUpdateDir = () => {
        if (rafPending || !isRTL) return;
        rafPending = true;
        requestAnimationFrame(() => {
            rafPending = false;
            updateDir();
        });
    };

    document.body.addEventListener('input', scheduleUpdateDir, { capture: true });
    document.body.addEventListener('focusin', scheduleUpdateDir, { capture: true });
    const observer = new MutationObserver(scheduleUpdateDir);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    setInterval(() => { if (isRTL) updateDir(); }, 800);

    // 4. Keyboard Shortcuts & Persian Keyboard Fix
    document.addEventListener('keydown', (e) => {
        // Alt + R to toggle RTL
        if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyR') {
            e.preventDefault();
            setRTLActive(!isRTL);
        }
    });

    document.addEventListener('keydown', (e) => {
        if (!fixAtSign) return;
        if (e.code === 'Digit2' && e.shiftKey && (e.key === '٬' || e.key === '،')) {
            e.preventDefault();
            document.execCommand('insertText', false, '@');
        }
    }, { capture: true });

    // 5. Floating Settings Widget
    const widgetWrapper = document.createElement('div');
    widgetWrapper.innerHTML = \`
        <div class="codex-rtl-container" id="codex-rtl-widget">
            <div class="codex-rtl-trigger" title="Codex Smart RTL Settings">
                <svg height="19" width="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10"></circle>
                    <path d="M2 12h20"></path>
                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
                </svg>
            </div>

            <div class="codex-rtl-panel">
                <div class="codex-rtl-header">Codex Smart RTL</div>

                <div class="codex-rtl-row">
                    <div class="codex-rtl-label-wrap">
                        <span id="crtl-toggle-label">\${isRTL ? 'Enabled' : 'Disabled'}</span>
                        <span class="codex-rtl-info">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
                            <span class="codex-rtl-tooltip">Shortcut: Alt + R</span>
                        </span>
                    </div>
                    <button id="crtl-toggle-btn" type="button" role="switch" aria-checked="\${isRTL}" class="codex-rtl-switch">
                        <span class="codex-rtl-knob"></span>
                    </button>
                </div>

                <div id="crtl-settings-group" class="codex-rtl-settings-group \${isRTL ? '' : 'is-disabled'}">
                    <div class="codex-rtl-row">
                        <div class="codex-rtl-label-wrap">
                            <span>Force RTL</span>
                            <span class="codex-rtl-info">
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
                                <span class="codex-rtl-tooltip">Forces all chat messages to RTL even if a paragraph starts with English.</span>
                            </span>
                        </div>
                        <button id="crtl-force-btn" type="button" role="switch" aria-checked="\${forceRTL}" class="codex-rtl-switch">
                            <span class="codex-rtl-knob"></span>
                        </button>
                    </div>

                    <div class="codex-rtl-sep"></div>

                    <div class="codex-rtl-row">
                        <span class="codex-rtl-label-wrap" title="Persian/Arabic Font (Fallback: Vazirmatn)">FA/AR Font</span>
                        <input id="crtl-fafont-input" type="text" placeholder="Default: Vazirmatn" value="\${savedFaFont.replace(/"/g, '&quot;')}" class="codex-rtl-input" />
                    </div>

                    <div class="codex-rtl-row">
                        <span class="codex-rtl-label-wrap" title="English Font">EN Font</span>
                        <input id="crtl-enfont-input" type="text" placeholder="Default: System" value="\${savedEnFont.replace(/"/g, '&quot;')}" class="codex-rtl-input" />
                    </div>

                    <div class="codex-rtl-row">
                        <span class="codex-rtl-label-wrap" title="Code Font">Code Font</span>
                        <input id="crtl-codefont-input" type="text" placeholder="Default: System" value="\${savedCodeFont.replace(/"/g, '&quot;')}" class="codex-rtl-input" />
                    </div>

                    <div class="codex-rtl-row">
                        <span class="codex-rtl-label-wrap">Line Height <small id="crtl-lh-val" style="opacity:0.65;">(\${savedLH})</small></span>
                        <div class="codex-rtl-range-wrap">
                            <input id="crtl-lh-input" type="range" min="1.2" max="2.5" step="0.1" value="\${savedLH}" class="codex-rtl-range" />
                            <button id="crtl-lh-reset" type="button" class="codex-rtl-reset-btn" title="Reset to 1.6">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
                            </button>
                        </div>
                    </div>

                    <div class="codex-rtl-row">
                        <span class="codex-rtl-label-wrap">Font Size <small id="crtl-fs-val" style="opacity:0.65;">(\${savedFS}px)</small></span>
                        <div class="codex-rtl-range-wrap">
                            <input id="crtl-fs-input" type="range" min="11" max="22" step="1" value="\${savedFS}" class="codex-rtl-range" />
                            <button id="crtl-fs-reset" type="button" class="codex-rtl-reset-btn" title="Reset to 15px">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
                            </button>
                        </div>
                    </div>

                    <div class="codex-rtl-sep"></div>

                    <div class="codex-rtl-row">
                        <div class="codex-rtl-label-wrap">
                            <span>Type @ with Shift+2</span>
                            <span class="codex-rtl-info">
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
                                <span class="codex-rtl-tooltip">Maps Shift+2 to '@' instead of '٬' on Persian keyboards.</span>
                            </span>
                        </div>
                        <button id="crtl-at-btn" type="button" role="switch" aria-checked="\${fixAtSign}" class="codex-rtl-switch">
                            <span class="codex-rtl-knob"></span>
                        </button>
                    </div>
                </div>

                <div class="codex-rtl-sep"></div>
                <a href="https://github.com/MHTAHERII/codex-rtl" target="_blank" rel="noreferrer" class="codex-rtl-footer">
                    <svg height="13" width="13" viewBox="0 0 16 16" fill="currentColor"><path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"></path></svg>
                    <span>Star on GitHub</span>
                </a>
            </div>
        </div>
    \`;
    document.body.appendChild(widgetWrapper.firstElementChild);

    const toggleBtn = document.getElementById('crtl-toggle-btn');
    const toggleLabel = document.getElementById('crtl-toggle-label');
    const settingsGroup = document.getElementById('crtl-settings-group');
    const forceBtn = document.getElementById('crtl-force-btn');
    const atBtn = document.getElementById('crtl-at-btn');
    const faFontInput = document.getElementById('crtl-fafont-input');
    const enFontInput = document.getElementById('crtl-enfont-input');
    const codeFontInput = document.getElementById('crtl-codefont-input');
    const lhInput = document.getElementById('crtl-lh-input');
    const lhVal = document.getElementById('crtl-lh-val');
    const lhResetBtn = document.getElementById('crtl-lh-reset');
    const fsInput = document.getElementById('crtl-fs-input');
    const fsVal = document.getElementById('crtl-fs-val');
    const fsResetBtn = document.getElementById('crtl-fs-reset');

    if (!isRTL && rtlStyle.parentNode) {
        rtlStyle.parentNode.removeChild(rtlStyle);
    } else if (isRTL) {
        updateDir();
    }

    const saveConfig = () => {
        console.log('CODEX_RTL_SAVE_CONFIG|' + JSON.stringify({
            faFont: faFontInput.value.trim(),
            enFont: enFontInput.value.trim(),
            codeFont: codeFontInput.value.trim(),
            lh: lhInput.value,
            fs: fsInput.value,
            isRTL,
            forceRTL,
            fixAtSign
        }));
    };

    const refreshStyles = () => {
        lhVal.textContent = '(' + lhInput.value + ')';
        fsVal.textContent = '(' + fsInput.value + 'px)';
        updateDynamicCSS(
            faFontInput.value.trim(),
            enFontInput.value.trim(),
            codeFontInput.value.trim(),
            lhInput.value,
            fsInput.value
        );
    };

    function setRTLActive(active) {
        isRTL = active;
        saveConfig();
        toggleBtn.setAttribute('aria-checked', String(isRTL));
        toggleLabel.textContent = isRTL ? 'Enabled' : 'Disabled';
        settingsGroup.classList.toggle('is-disabled', !isRTL);

        if (isRTL) {
            if (!rtlStyle.parentNode) document.head.appendChild(rtlStyle);
            refreshStyles();
            updateDir();
        } else {
            if (rtlStyle.parentNode) rtlStyle.parentNode.removeChild(rtlStyle);
            document.querySelectorAll(INPUT_SELECTOR + ', ' + MESSAGE_SELECTOR).forEach((el) => {
                if (el.hasAttribute('dir')) el.removeAttribute('dir');
            });
        }
    }

    toggleBtn.addEventListener('click', () => setRTLActive(!isRTL));

    forceBtn.addEventListener('click', () => {
        forceRTL = !forceRTL;
        forceBtn.setAttribute('aria-checked', String(forceRTL));
        saveConfig();
        refreshStyles();
        updateDir();
    });

    atBtn.addEventListener('click', () => {
        fixAtSign = !fixAtSign;
        atBtn.setAttribute('aria-checked', String(fixAtSign));
        saveConfig();
    });

    [faFontInput, enFontInput, codeFontInput, lhInput, fsInput].forEach((input) => {
        input.addEventListener('input', () => {
            saveConfig();
            refreshStyles();
        });
    });

    lhResetBtn.addEventListener('click', () => {
        lhInput.value = '1.6';
        saveConfig();
        refreshStyles();
    });

    fsResetBtn.addEventListener('click', () => {
        fsInput.value = '15';
        saveConfig();
        refreshStyles();
    });
})();
`;
        }

        electron.app.on('web-contents-created', (_event, contents) => {
            if (!contents || contents.isDestroyed()) return;

            contents.on('console-message', (_e, ...args) => {
                let message = '';
                if (args.length === 1 && typeof args[0] === 'object' && args[0] !== null) {
                    message = args[0].message;
                } else {
                    message = args[1];
                }
                if (typeof message === 'string' && message.startsWith('CODEX_RTL_SAVE_CONFIG|')) {
                    try {
                        const data = message.slice('CODEX_RTL_SAVE_CONFIG|'.length);
                        fs.writeFileSync(CONFIG_PATH, data, 'utf8');
                    } catch (_err) {}
                }
            });

            contents.on('dom-ready', () => {
                try {
                    if (contents.isDestroyed()) return;
                    const url = contents.getURL() || '';
                    if (!url || url.includes('graphics-prewarmer') || url.startsWith('devtools://') || url.startsWith('about:')) {
                        return;
                    }
                    const isCodexUI =
                        url.startsWith('app://') ||
                        url.startsWith('file://') ||
                        url.startsWith('codex://') ||
                        url.startsWith('http://localhost') ||
                        url.startsWith('http://127.0.0.1');
                    if (!isCodexUI) return;

                    const script = buildRendererScript(getFontBase64(), readConfig());
                    contents.executeJavaScript(script).catch(() => {});
                } catch (_err) {}
            });
        });
    } catch (_err) {}
})();
/* CODEX RTL PATCH END */
