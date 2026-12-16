import { useEffect, useRef, useState } from 'react';
import { compileTikz, tikzHash } from './tikzLoader';

const TikzDiagram = ({ code }: { code: string }) => {
    const ref = useRef<HTMLDivElement>(null);
    const [state, setState] = useState<
        | { status: 'waiting' }
        | { status: 'ready'; svg: string }
        | { status: 'failed' }
    >({ status: 'waiting' });

    useEffect(() => {
        const node = ref.current;
        if (!node) return;

        let active = true;
        let started = false;
        const start = () => {
            if (started) return;
            started = true;
            compileTikz(code)
                .then((svg) => {
                    if (active) setState({ status: 'ready', svg });
                })
                .catch(() => {
                    if (active) setState({ status: 'failed' });
                });
        };

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) {
                    observer.disconnect();
                    start();
                }
            },
            { rootMargin: '200px' }
        );
        observer.observe(node);

        return () => {
            active = false;
            observer.disconnect();
        };
    }, [code]);

    if (state.status === 'failed') {
        return (
            <div className="my-3 w-full">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Diagram unavailable — TikZ source
                </p>
                <pre className="overflow-x-auto border border-border bg-muted/40 p-3 font-mono text-[11px] leading-relaxed text-foreground">
                    {code}
                </pre>
            </div>
        );
    }

    return (
        <div
            ref={ref}
            className="my-3 flex w-full justify-center overflow-x-auto py-1"
            data-tikz-id={tikzHash(code)}
        >
            {state.status === 'ready' ? (
                <div
                    className="max-w-full [&>svg]:h-auto [&>svg]:max-w-full [&>svg]:min-w-[12rem] dark:[&>svg]:invert dark:[&>svg]:brightness-90"
                    dangerouslySetInnerHTML={{ __html: state.svg }}
                />
            ) : (
                <div className="h-32 w-full max-w-md animate-pulse border border-border/60 bg-muted/30" />
            )}
        </div>
    );
};

export default TikzDiagram;
