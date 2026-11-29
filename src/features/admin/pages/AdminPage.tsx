import { ShieldIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/app/stores/useAuthStore';
import PageHeader from '@/shared/components/PageHeader';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { isSuperuser } from '@/shared/utils/superuser';

export default function AdminPage() {
    const navigate = useNavigate();
    const tags = useAuthStore((s) => s.user?.notification_tags);
    const [mockId, setMockId] = useState('');

    // Server RPCs re-check is_superuser(); this only hides the page.
    if (!isSuperuser(tags)) return <Navigate to="/" replace />;

    return (
        <div className="mx-auto max-w-2xl space-y-6 px-4 py-10">
            <PageHeader
                primaryTitle="Admin"
                secondaryTitle="Private preview"
                caption="Only visible to the superuser account."
            />

            <section className="space-y-4 border border-border bg-card/60 p-6">
                <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-chart-4">
                    <ShieldIcon size={18} weight="fill" />
                    Leaderboard preview
                </div>
                <p className="text-sm text-muted-foreground">
                    Open a mock's full leaderboard before its results are
                    released. The board will be marked as an admin preview and
                    remains private to you.
                </p>
                <div className="flex flex-col gap-2 sm:flex-row">
                    <Input
                        value={mockId}
                        onChange={(e) => setMockId(e.target.value)}
                        placeholder="mock-cs-os-2027-00"
                        aria-label="Mock ID"
                    />
                    <Button
                        className="shrink-0 rounded-none"
                        disabled={!mockId.trim()}
                        onClick={() =>
                            navigate(
                                `/mock-tests/${encodeURIComponent(mockId.trim())}/leaderboard`
                            )
                        }
                    >
                        Open preview
                    </Button>
                </div>
            </section>
        </div>
    );
}
