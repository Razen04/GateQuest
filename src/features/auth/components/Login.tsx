import { GoogleLogoIcon, X } from '@phosphor-icons/react';
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuthStore } from '@/app/stores/useAuthStore';
import { Button } from '@/shared/components/ui/button';
import { supabase } from '@/shared/utils/supabaseClient.ts';

const GOOGLE_CLIENT_ID =
    import.meta.env.VITE_GOOGLE_CLIENT_ID ||
    '635706138983-n2tb8pl1iltjs112g2faeoq26um4hj4r.apps.googleusercontent.com';

type LoginProp = {
    canClose?: boolean;
    onClose?: () => void;
};

const Login = ({ canClose = true, onClose }: LoginProp) => {
    const navigate = useNavigate();
    const handleDevLogin = async () => {
        const { error } = await supabase.auth.signInWithPassword({
            email: 'test@example.com',
            password: 'password',
        });

        if (error) {
            console.error('Error logging in:', error.message);
            toast.error('Error logging in');
        } else {
            window.location.reload();
        }
    };

    const handleLogin = useAuthStore((s) => s.handleLogin);

    return (
        <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
            <div className="relative px-4 md:px-0 flex h-full w-full items-center justify-center bg-background backdrop-blur-3xl">
                <div className="relative flex max-h-full w-full max-w-md flex-col items-center overflow-y-auto border border-border bg-card p-8 text-card-foreground shadow-2xl backdrop-blur-2xl backdrop-saturate-150 animate-fade-in">
                    {canClose && (
                        <button
                            aria-label="Close"
                            onClick={onClose}
                            className="absolute right-3 top-3 cursor-pointer p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                        >
                            <X className="text-xl font-bold" />
                        </button>
                    )}

                    <div className="mb-8 mt-4 w-full text-center">
                        <h1 className="mb-2 text-3xl font-bold tracking-tight text-card-foreground">
                            Welcome to{' '}
                            <span className="bg-gradient-to-r from-chart-1 to-primary bg-clip-text text-transparent">
                                GATE
                            </span>
                            Quest
                        </h1>

                        <p className="text-base text-muted-foreground">
                            Sign up or log in to track your progress, bookmark
                            important questions, and join the leaderboard (in
                            future)!
                        </p>
                    </div>

                    <div className="relative my-2 flex w-full max-w-[300px] justify-center">
                        <Button
                            type="button"
                            className="rounded-none w-full gap-2 border border-border bg-primary text-primary-foreground"
                        >
                            <GoogleLogoIcon size={18} />
                            Continue with Google
                        </Button>
                        {/* The official Google button stays in the workflow,
                            invisibly overlaid so clicks still produce the ID
                            token Supabase verifies. */}
                        <div
                            aria-hidden
                            className="absolute inset-0 flex cursor-pointer items-center justify-center opacity-0"
                        >
                            <GoogleLogin
                                onSuccess={async (credentialResponse) => {
                                    if (!credentialResponse.credential) return;
                                    const ok = await handleLogin(
                                        credentialResponse.credential
                                    );
                                    if (ok && onClose) onClose();
                                }}
                                onError={() => {
                                    console.error('Google login widget failed');
                                }}
                                theme="outline"
                                shape="rectangular"
                                text="continue_with"
                                width={300}
                            />
                        </div>
                    </div>

                    <div className="mt-6 w-full border-t border-border pt-6 text-center">
                        <p className="text-sm text-muted-foreground">
                            Want to explore first, without signing up? Try{' '}
                            <button
                                type="button"
                                onClick={() => navigate('/practice')}
                                className="font-medium text-primary underline underline-offset-4 hover:text-chart-1"
                            >
                                Computer Science Practice Questions
                            </button>
                        </p>
                    </div>

                    {import.meta.env.DEV && (
                        <div className="mt-5 w-full border border-destructive/50 bg-destructive/10 p-3 backdrop-blur-xl">
                            <h3 className="text-center font-semibold text-foreground">
                                Dev Tools
                            </h3>
                            <p className="mb-2 text-center text-sm text-foreground">
                                Login as `test@example.com`
                            </p>

                            <button
                                onClick={handleDevLogin}
                                className="w-full cursor-pointer bg-destructive p-2 text-destructive-foreground transition-all hover:bg-destructive/90"
                            >
                                Log In (Local Dev)
                            </button>
                        </div>
                    )}

                    <div className="mt-6 w-full text-center text-xs text-muted-foreground">
                        <p className="mt-4 text-center text-[11px] leading-relaxed text-muted-foreground">
                            By continuing, you agree to our{' '}
                            <Link
                                to="/terms"
                                className="text-chart-1 hover:underline"
                            >
                                Terms of Service
                            </Link>{' '}
                            and{' '}
                            <Link
                                to="/privacy"
                                className="text-chart-1 hover:underline"
                            >
                                Privacy Policy
                            </Link>
                            .
                        </p>
                    </div>
                </div>
            </div>
        </GoogleOAuthProvider>
    );
};

export default Login;
