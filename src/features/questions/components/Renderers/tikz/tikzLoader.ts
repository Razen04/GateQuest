const TIKZ_SCRIPT = '/tikzjax/tikzjax.js';
const FONT_CSS = '/tikzjax/fonts.css';
const MAX_CODE_LENGTH = 20_000;
export const TIKZ_TIMEOUT_MS = 20_000;

type Pending = {
    resolve: (svg: string) => void;
    reject: (error: Error) => void;
    timer: ReturnType<typeof setTimeout>;
};

const cache = new Map<string, string>();
const pending = new Map<string, Pending[]>();
let queue: string[] = [];
let running = false;
let assetsLoaded = false;

export const tikzHash = (code: string): string => {
    let hash = 5381;
    for (let i = 0; i < code.length; i++) {
        hash = (hash * 33) ^ code.charCodeAt(i);
    }
    return (hash >>> 0).toString(36);
};

const loadAssets = async (): Promise<void> => {
    if (assetsLoaded) return;
    assetsLoaded = true;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = FONT_CSS;
    document.head.appendChild(link);
};

const onEngineLoaded = () => {
    // TikZJax schedules its scan via window.onload. When injected after the
    // initial page load that event never fires, so run it explicitly.
    if (document.readyState === 'complete') {
        const handler = window.onload as (() => void) | null;
        handler?.call(window);
    }
};

const loadEngine = (): Promise<void> =>
    new Promise((resolve, reject) => {
        const existing = document.querySelector<HTMLScriptElement>(
            'script[data-tikzjax-loader]'
        );
        if (existing) {
            existing.addEventListener(
                'load',
                () => {
                    onEngineLoaded();
                    resolve();
                },
                { once: true }
            );
            existing.addEventListener(
                'error',
                () => reject(new Error('TikZ engine load failed')),
                { once: true }
            );
            return;
        }

        const script = document.createElement('script');
        script.src = TIKZ_SCRIPT;
        script.async = true;
        script.dataset.tikzjaxLoader = 'true';
        script.addEventListener(
            'load',
            () => {
                onEngineLoaded();
                resolve();
            },
            { once: true }
        );
        script.addEventListener(
            'error',
            () => reject(new Error('TikZ engine load failed')),
            { once: true }
        );
        document.head.appendChild(script);
    });

/** Strip anything executable from the SVG produced by the engine. */
const sanitizeSvg = (svg: string): string =>
    svg
        .replace(/<script[\s\S]*?<\/script>/gi, '')
        .replace(/\son\w+\s*=\s*(['"]).*?\1/gi, '')
        .replace(/\son\w+\s*=\s*[^\s>]+/gi, '')
        .replace(/\swidth="[^"]*"/, '')
        .replace(/\sheight="[^"]*"/, '');

const settle = (hash: string, svg: string | null, error?: Error) => {
    const listeners = pending.get(hash) ?? [];
    pending.delete(hash);
    for (const listener of listeners) {
        clearTimeout(listener.timer);
        if (svg) listener.resolve(svg);
        else listener.reject(error ?? new Error('TikZ compilation failed'));
    }
};

/**
 * TikZJax scans the DOM once per load, so unseen diagrams are queued into a
 * hidden container and the engine script is re-injected to process them.
 * Compiled SVGs are cached, so repeated diagrams never recompile.
 */
const runQueue = async (): Promise<void> => {
    if (running || queue.length === 0) return;
    running = true;

    try {
        await loadAssets();
        while (queue.length > 0) {
            const codes = queue.splice(0, queue.length);
            const container = document.createElement('div');
            container.style.cssText =
                'position:absolute;left:-99999px;top:0;width:1px;height:1px;overflow:hidden';
            container.dataset.tikzjaxCompiler = 'true';
            document.body.appendChild(container);

            for (const code of codes) {
                const script = document.createElement('script');
                script.type = 'text/tikz';
                script.textContent = code;
                container.appendChild(script);
            }

            const observer = new MutationObserver(() => {
                const scripts = Array.from(
                    container.querySelectorAll<HTMLScriptElement>(
                        'script[type="text/tikz"]'
                    )
                );
                if (scripts.length > 0) return;

                observer.disconnect();
                const svgs = Array.from(container.querySelectorAll('svg'));
                codes.forEach((code, index) => {
                    const svg = svgs[index];
                    const hash = tikzHash(code);
                    if (svg?.outerHTML) {
                        const clean = sanitizeSvg(svg.outerHTML);
                        cache.set(hash, clean);
                        settle(hash, clean);
                    } else {
                        settle(hash, null, new Error('No SVG produced'));
                    }
                });
                container.remove();
            });
            observer.observe(container, { childList: true, subtree: true });

            await loadEngine();
            // Re-executing the cached script re-scans the container.
            document
                .querySelectorAll<HTMLScriptElement>(
                    'script[data-tikzjax-loader]'
                )
                .forEach((script) => {
                    script.remove();
                });
        }
    } catch (error) {
        for (const [hash] of pending) {
            settle(
                hash,
                null,
                error instanceof Error ? error : new Error('TikZ failed')
            );
        }
        queue = [];
    } finally {
        running = false;
        if (queue.length > 0) void runQueue();
    }
};

export function compileTikz(code: string): Promise<string> {
    const clean = code.trim();
    if (!clean) return Promise.reject(new Error('Empty TikZ code'));
    if (clean.length > MAX_CODE_LENGTH) {
        return Promise.reject(new Error('TikZ code is too large'));
    }

    const hash = tikzHash(clean);
    const cached = cache.get(hash);
    if (cached) return Promise.resolve(cached);

    return new Promise((resolve, reject) => {
        const timer = setTimeout(
            () => settle(hash, null, new Error('TikZ timeout')),
            TIKZ_TIMEOUT_MS
        );
        const listeners = pending.get(hash) ?? [];
        listeners.push({ resolve, reject, timer });
        pending.set(hash, listeners);
        if (!queue.includes(clean)) queue.push(clean);
        void runQueue();
    });
}
