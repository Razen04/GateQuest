import React, { useEffect, useRef, useState } from 'react';

type TikzDiagramProps = {
    code: string;
};

const TikzDiagram: React.FC<TikzDiagramProps> = ({ code }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [hasRendered, setHasRendered] = useState(false);

    useEffect(() => {
        const container = containerRef.current;
        if (!container || !code?.trim()) return;

        let cancelled = false;
        let intervalId: number | null = null;
        setHasRendered(false);
        container.innerHTML = '';

        // TikZJax needs a <script type="text/tikz"> element as its input.
        const script = document.createElement('script');
        script.type = 'text/tikz';
        script.textContent = code;
        container.appendChild(script);

        // Process manually — TikZJax only auto-scans on window.onload,
        //    and React mounts after that.
        const process = (): boolean => {
            const w = window as unknown as {
                TikZJax?: (root: Element) => unknown;
                tikzjax?: (root: Element) => unknown;
            };
            const fn = w.TikZJax ?? w.tikzjax;
            if (typeof fn === 'function') {
                try {
                    fn(container);
                } catch (err) {
                    console.warn('[TikzDiagram] TikZJax call failed', err);
                }
                return true;
            }
            return false;
        };

        // If the defer script hasn't loaded yet, poll briefly.
        if (!process()) {
            let attempts = 0;
            intervalId = window.setInterval(() => {
                if (cancelled) {
                    if (intervalId) window.clearInterval(intervalId);
                    return;
                }
                if (process() || ++attempts > 50) {
                    if (intervalId) window.clearInterval(intervalId);
                }
            }, 100);
        }

        // Hide the loader once the <svg> appears.
        const observer = new MutationObserver(() => {
            if (container.querySelector('svg')) {
                setHasRendered(true);
                observer.disconnect();
            }
        });
        observer.observe(container, { childList: true, subtree: true });

        // Safety net — TeX compilation can take several seconds on first load.
        const timeout = window.setTimeout(() => setHasRendered(true), 15000);

        return () => {
            cancelled = true;
            if (intervalId) window.clearInterval(intervalId);
            observer.disconnect();
            window.clearTimeout(timeout);
        };
    }, [code]);

    if (!code?.trim()) {
        return <div className="text-xs italic text-gray-400">No TikZ code</div>;
    }

    return (
        <div className="tikz-wrapper relative">
            {!hasRendered && (
                <div className="text-xs italic text-gray-500">
                    Rendering diagram…
                </div>
            )}
            <div key={code} ref={containerRef} className="tikz-diagram" />
        </div>
    );
};

export default TikzDiagram;
