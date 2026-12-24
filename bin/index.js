#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import os from 'os';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import picocolors from 'picocolors';
import ora from 'ora';
import prompts from 'prompts';
import * as asar from '@electron/asar';
import figlet from 'figlet';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const { blue, cyan, green, red, yellow, bold, dim } = picocolors;

const pkgPath = path.join(__dirname, '..', 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));

const PATCH_START = '/* CODEX RTL PATCH START */';
const PATCH_END = '/* CODEX RTL PATCH END */';

function printBanner() {
    try {
        const fullArt = figlet.textSync('Codex RTL', { font: 'Standard' }).split('\n');
        const hexColors = ['#10A37F', '#3387FF', '#7C3AED', '#F59E0B'];
        const colors = hexColors.map((hex) => {
            const bigint = parseInt(hex.replace('#', ''), 16);
            return {
                r: (bigint >> 16) & 255,
                g: (bigint >> 8) & 255,
                b: bigint & 255
            };
        });

        const applyGradient = (text) => {
            let result = '';
            const len = text.length;
            for (let i = 0; i < len; i++) {
                const char = text[i];
                if (char === ' ' || char === '\n') {
                    result += char;
                    continue;
                }
                const factor = len > 1 ? i / (len - 1) : 0;
                const segments = colors.length - 1;
                const segmentFloat = factor * segments;
                const segmentIdx = Math.min(Math.floor(segmentFloat), segments - 1);
                const segmentFactor = segmentFloat - segmentIdx;

                const cStart = colors[segmentIdx];
                const cEnd = colors[segmentIdx + 1];

                const r = Math.round(cStart.r + segmentFactor * (cEnd.r - cStart.r));
                const g = Math.round(cStart.g + segmentFactor * (cEnd.g - cStart.g));
                const b = Math.round(cStart.b + segmentFactor * (cEnd.b - cStart.b));

                result += `\x1b[38;2;${r};${g};${b}m${char}\x1b[0m`;
            }
            return result;
        };

        console.log('');
        for (const line of fullArt) {
            if (!line.trim()) continue;
            console.log(applyGradient(line));
        }
        console.log('');
        console.log(`\x1b[2m  Smart RTL & UI Patcher for OpenAI Codex | v${pkg.version}\x1b[0m\n`);
    } catch (_err) {
        console.log(bold(cyan(`\n✨ Codex Smart RTL Patcher v${pkg.version}\n`)));
    }
}

function getArgValue(args, flag) {
    const idx = args.indexOf(flag);
    if (idx !== -1 && idx + 1 < args.length) return args[idx + 1];
    const eq = args.find((a) => a.startsWith(flag + '='));
    if (eq) return eq.slice(flag.length + 1);
    return null;
}

function detectWindowsStoreCodexAsar() {
    // Fast path: scan WindowsApps directly if readable
    try {
        const winAppsDir = path.join(process.env.ProgramFiles || 'C:\\Program Files', 'WindowsApps');
        const entries = fs.readdirSync(winAppsDir);
        const matches = entries
            .filter((name) => name.startsWith('OpenAI.Codex_'))
            .sort()
            .reverse();
        for (const dirName of matches) {
            const candidate = path.join(winAppsDir, dirName, 'app', 'resources', 'app.asar');
            if (fs.existsSync(candidate)) return candidate;
        }
    } catch (_err) {}

    // Fallback: query AppX package registry via PowerShell
    try {
        const out = execFileSync(
            'powershell.exe',
            [
                '-NoProfile',
                '-NonInteractive',
                '-Command',
                '(Get-AppxPackage -Name "OpenAI.Codex" | Select-Object -First 1).InstallLocation'
            ],
            { encoding: 'utf8', timeout: 25000, stdio: ['ignore', 'pipe', 'ignore'] }
        ).trim();
        if (out) {
            const candidate = path.join(out, 'app', 'resources', 'app.asar');
            if (fs.existsSync(candidate)) return candidate;
            const alt = path.join(out, 'resources', 'app.asar');
            if (fs.existsSync(alt)) return alt;
        }
    } catch (_err) {}
    return null;
}

function findDefaultAsarPath() {
    const platform = os.platform();
    const candidates = [];

    if (platform === 'darwin') {
        candidates.push(
            '/Applications/Codex.app/Contents/Resources/app.asar',
            path.join(os.homedir(), 'Applications', 'Codex.app', 'Contents', 'Resources', 'app.asar')
        );
    } else if (platform === 'win32') {
        const localAppData = process.env.LOCALAPPDATA || '';
        const programFiles = process.env.ProgramFiles || 'C:\\Program Files';
        candidates.push(
            path.join(localAppData, 'Programs', 'Codex', 'resources', 'app.asar'),
            path.join(localAppData, 'Programs', 'OpenAI Codex', 'resources', 'app.asar'),
            path.join(programFiles, 'Codex', 'resources', 'app.asar')
        );
    } else {
        candidates.push(
            '/opt/Codex/resources/app.asar',
            '/usr/lib/codex/resources/app.asar',
            '/usr/share/codex/resources/app.asar'
        );
    }

    for (const candidate of candidates) {
        if (fs.existsSync(candidate)) return candidate;
    }

    if (platform === 'win32') {
        const msixAsar = detectWindowsStoreCodexAsar();
        if (msixAsar) return msixAsar;
    }

    return null;
}

async function resolveAsarPath(cliPath) {
    if (cliPath) {
        const resolved = path.resolve(cliPath);
        if (!fs.existsSync(resolved)) {
            console.error(red(`✖ Specified path does not exist: ${resolved}\n`));
            process.exit(1);
        }
        console.log(blue('ℹ Using specified Codex app.asar:'));
        console.log(`  ${resolved}\n`);
        return resolved;
    }

    const detected = findDefaultAsarPath();
    if (detected) {
        console.log(blue('ℹ Found Codex installation at:'));
        console.log(`  ${detected}\n`);
        return detected;
    }

    console.log(yellow('⚠ Could not automatically find Codex installation.'));
    const response = await prompts({
        type: 'text',
        name: 'customPath',
        message: 'Please enter the full path to Codex app.asar:'
    });

    if (!response.customPath || !fs.existsSync(response.customPath)) {
        console.error(red('\n✖ Invalid path. Aborting.\n'));
        process.exit(1);
    }
    return path.resolve(response.customPath);
}

function readAsarFileQuick(asarPath, relPath) {
    const candidates = [path.join(...relPath.split('/')), relPath];
    for (const p of candidates) {
        try {
            const buf = asar.extractFile(asarPath, p);
            return buf.toString('utf8');
        } catch (_err) {}
    }
    return null;
}

function stripExistingPatch(code) {
    const startIdx = code.indexOf(PATCH_START);
    const endIdx = code.indexOf(PATCH_END);
    if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
        return code.slice(0, startIdx).trimEnd() + '\n' + code.slice(endIdx + PATCH_END.length).trimStart();
    }
    return code;
}

function collectUnpackedPaths(asarPath) {
    const unpacked = [];
    try {
        const raw = asar.getRawHeader(asarPath);
        const walk = (node, prefix = '') => {
            if (!node || !node.files) return;
            for (const [name, entry] of Object.entries(node.files)) {
                const rel = prefix ? `${prefix}/${name}` : name;
                if (entry.files) {
                    walk(entry, rel);
                } else if (entry.unpacked) {
                    unpacked.push(rel);
                }
            }
        };
        walk(raw.header);
    } catch (_err) {}
    return unpacked;
}

function invalidateOwlCache(extractDir, mainRelPosix) {
    const cacheFile = path.join(extractDir, mainRelPosix + '.owl-cjs-cache');
    if (fs.existsSync(cacheFile)) {
        fs.rmSync(cacheFile, { force: true });
    }

    const cacheJsonPath = path.join(extractDir, '.owl-cjs-cache.json');
    if (fs.existsSync(cacheJsonPath)) {
        try {
            const cacheMap = JSON.parse(fs.readFileSync(cacheJsonPath, 'utf8'));
            if (Object.prototype.hasOwnProperty.call(cacheMap, mainRelPosix)) {
                delete cacheMap[mainRelPosix];
                fs.writeFileSync(cacheJsonPath, JSON.stringify(cacheMap), 'utf8');
            }
        } catch (_err) {}
    }
}

function printPermissionHelp(asarPath) {
    const platform = os.platform();
    if (platform === 'win32') {
        const isWindowsApps = asarPath.toLowerCase().includes('\\windowsapps\\');
        if (isWindowsApps) {
            console.error(yellow('\nWindows Store (MSIX) Note:'));
            console.error(yellow('Codex is installed inside C:\\Program Files\\WindowsApps, which is protected by TrustedInstaller.'));
            console.error(yellow('You have two options on Windows:'));
            console.error(yellow('  1) Copy the Codex "app" folder to a user-writable directory (e.g. %LOCALAPPDATA%\\Codex-RTL\\app),'));
            console.error(yellow('     run: npx codex-smart-rtl --path "%LOCALAPPDATA%\\Codex-RTL\\app\\resources\\app.asar"'));
            console.error(yellow('     and launch Codex.exe from that folder.'));
            console.error(yellow('  2) Or run PowerShell as Administrator after granting write permissions to the package folder.\n'));
        } else {
            console.error(yellow('\nPlease run your terminal (PowerShell/CMD) as Administrator and try again.\n'));
        }
    } else if (platform === 'darwin') {
        console.error(yellow('\nPlease run this command with sudo.'));
        console.error(yellow('If macOS still denies access, enable "App Management" for your terminal in:'));
        console.error(yellow('  System Settings > Privacy & Security > App Management\n'));
    } else {
        console.error(yellow('\nPlease run this command with sudo.\n'));
    }
}

function printHelp() {
    console.log(`Usage: codex-smart-rtl [options]\n`);
    console.log('Options:');
    console.log('  --check          Verify Codex app.asar compatibility and patch status (read-only)');
    console.log('  --restore        Restore original Codex app.asar from backup (.bak)');
    console.log('  --force          Re-apply / update the RTL patch even if already patched');
    console.log('  --path <file>    Specify a custom path to Codex app.asar');
    console.log('  --help, -h       Show this help message\n');
}

async function main() {
    printBanner();

    const args = process.argv.slice(2);
    if (args.includes('--help') || args.includes('-h')) {
        printHelp();
        process.exit(0);
    }

    const isRestore = args.includes('--restore');
    const isCheck = args.includes('--check');
    const isForce = args.includes('--force');
    const cliPath = getArgValue(args, '--path');

    const asarPath = await resolveAsarPath(cliPath);
    const backupPath = asarPath + '.bak';

    // Read-only compatibility & status check
    if (isCheck) {
        const spinner = ora('Inspecting Codex app.asar...').start();
        try {
            const appPkgRaw = readAsarFileQuick(asarPath, 'package.json');
            if (!appPkgRaw) {
                throw new Error('package.json not found inside app.asar.');
            }
            const appPkg = JSON.parse(appPkgRaw);
            const mainRelPosix = (appPkg.main || '.vite/build/early-bootstrap.js').replace(/^\.\//, '');
            const mainCode = readAsarFileQuick(asarPath, mainRelPosix);
            if (!mainCode) {
                throw new Error(`Main entry "${mainRelPosix}" not found inside app.asar.`);
            }
            const alreadyPatched = mainCode.includes(PATCH_START);
            const hasOwlCache = Boolean(readAsarFileQuick(asarPath, '.owl-cjs-cache.json'));
            let writable = true;
            try {
                fs.accessSync(path.dirname(asarPath), fs.constants.W_OK);
            } catch (_e) {
                writable = false;
            }

            spinner.succeed('Codex app.asar is compatible!');
            console.log(`  App Name:    ${cyan(appPkg.name || 'unknown')}`);
            console.log(`  App Version: ${cyan(appPkg.version || 'unknown')}`);
            console.log(`  Main Entry:  ${cyan(mainRelPosix)}`);
            console.log(`  Owl Cache:   ${hasOwlCache ? yellow('Detected (will be invalidated cleanly)') : dim('None')}`);
            console.log(`  Writable:    ${writable ? green('Yes') : yellow('No (read-only / elevated permission required)')}`);
            console.log(`  RTL Patch:   ${alreadyPatched ? green('Installed') : yellow('Not installed')}`);
            console.log(`  Backup:      ${fs.existsSync(backupPath) ? green('Present') : dim('None')}\n`);
            process.exit(0);
        } catch (e) {
            spinner.fail('Compatibility check failed.');
            console.error(red(e.message));
            process.exit(1);
        }
    }

    // Restore from backup
    if (isRestore) {
        if (!fs.existsSync(backupPath)) {
            console.error(red('✖ No backup found to restore (' + backupPath + ').\n'));
            process.exit(1);
        }
        const spinner = ora('Restoring original app.asar...').start();
        try {
            fs.copyFileSync(backupPath, asarPath);
            spinner.succeed('Successfully restored original Codex!\n');
            process.exit(0);
        } catch (e) {
            spinner.fail('Failed to restore.');
            console.error(red(e.message));
            printPermissionHelp(asarPath);
            process.exit(1);
        }
    }

    // Check write permissions & create backup
    const spinner = ora('Checking permissions and backing up...').start();
    try {
        fs.accessSync(path.dirname(asarPath), fs.constants.W_OK);
        if (!fs.existsSync(backupPath)) {
            fs.copyFileSync(asarPath, backupPath);
        }
    } catch (e) {
        spinner.fail('Permission Denied.');
        console.error(red('\nSystem Error: ' + e.message));
        printPermissionHelp(asarPath);
        process.exit(1);
    }

    const originalUnpacked = collectUnpackedPaths(asarPath);
    const extractDir = path.join(os.tmpdir(), `codex-rtl-extract-${Date.now()}`);
    spinner.text = 'Extracting app.asar (this may take a few seconds)...';
    try {
        if (fs.existsSync(extractDir)) {
            fs.rmSync(extractDir, { recursive: true, force: true });
        }
        asar.extractAll(asarPath, extractDir);
    } catch (e) {
        spinner.fail('Failed to extract ASAR.');
        console.error(red(e.message));
        process.exit(1);
    }

    spinner.text = 'Injecting Codex Smart RTL engine...';
    try {
        const appPkgPath = path.join(extractDir, 'package.json');
        if (!fs.existsSync(appPkgPath)) {
            throw new Error('package.json not found inside app.asar. Unsupported Codex version.');
        }
        const appPkg = JSON.parse(fs.readFileSync(appPkgPath, 'utf8'));
        const mainRelPosix = (appPkg.main || '.vite/build/early-bootstrap.js').replace(/^\.\//, '');
        const mainAbsPath = path.join(extractDir, ...mainRelPosix.split('/'));

        if (!fs.existsSync(mainAbsPath)) {
            throw new Error(`Main entry (${mainRelPosix}) not found in app.asar. Unsupported Codex version.`);
        }

        let mainCode = fs.readFileSync(mainAbsPath, 'utf8');

        if (mainCode.includes(PATCH_START)) {
            if (!isForce) {
                spinner.succeed('Codex is already patched!');
                fs.rmSync(extractDir, { recursive: true, force: true });
                console.log(green('\n✨ Enjoy your RTL experience! (Use --force to re-apply/update the patch)\n'));
                process.exit(0);
            }
            mainCode = stripExistingPatch(mainCode);
        }

        const payloadPath = path.join(__dirname, 'payload.js');
        const payload = fs.readFileSync(payloadPath, 'utf8');

        // Append payload right before any trailing sourceMappingURL comment
        const sourceMapIdx = mainCode.lastIndexOf('\n//# sourceMappingURL=');
        if (sourceMapIdx !== -1) {
            mainCode = mainCode.slice(0, sourceMapIdx) + '\n' + payload + '\n' + mainCode.slice(sourceMapIdx + 1);
        } else {
            mainCode = mainCode + '\n' + payload + '\n';
        }
        fs.writeFileSync(mainAbsPath, mainCode, 'utf8');

        // Invalidate Owl Electron V8 bytecode cache for the patched entry file
        invalidateOwlCache(extractDir, mainRelPosix);

        // Bundle Vazirmatn variable font next to the main entry
        const fontSource = path.join(__dirname, 'Vazirmatn-Variable.woff2');
        const fontDest = path.join(path.dirname(mainAbsPath), 'Vazirmatn-Variable.woff2');
        if (fs.existsSync(fontSource)) {
            fs.copyFileSync(fontSource, fontDest);
        }
    } catch (e) {
        spinner.fail('Injection failed.');
        console.error(red(e.message));
        if (fs.existsSync(extractDir)) fs.rmSync(extractDir, { recursive: true, force: true });
        process.exit(1);
    }

    spinner.text = 'Repacking app.asar (almost done)...';
    try {
        const packOptions = {};
        if (originalUnpacked.length > 0) {
            const unpackedSet = new Set(originalUnpacked.map((p) => p.replace(/\\/g, '/')));
            const unpackedDirs = new Set();
            for (const p of unpackedSet) {
                const parts = p.split('/');
                if (parts.length > 1) unpackedDirs.add(parts.slice(0, -1).join('/'));
            }
            // Match exact originally-unpacked files using a minimatch brace glob
            const exts = new Set(originalUnpacked.map((p) => path.extname(p).slice(1)).filter(Boolean));
            if (exts.size > 0) {
                packOptions.unpack = `*.{${[...exts].join(',')}}`;
            }
        }
        await asar.createPackageWithOptions(extractDir, asarPath, packOptions);
        fs.rmSync(extractDir, { recursive: true, force: true });
        spinner.succeed('Successfully patched OpenAI Codex!');
        console.log(green('\n✨ RTL features have been enabled. Please restart Codex to see the changes.'));
        console.log(dim('   Press Alt + R inside Codex to toggle RTL, or hover the globe icon at bottom-right.\n'));
    } catch (e) {
        spinner.fail('Failed to repack ASAR.');
        console.error(red(e.message));
        if (fs.existsSync(extractDir)) fs.rmSync(extractDir, { recursive: true, force: true });
        process.exit(1);
    }
}

main().catch((e) => {
    console.error(red('\n✖ An unexpected error occurred:'), e.message);
    process.exit(1);
});
