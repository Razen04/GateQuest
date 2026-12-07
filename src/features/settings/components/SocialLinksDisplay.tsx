import {
    DiscordLogoIcon,
    FediverseLogoIcon,
    GithubLogoIcon,
    LinkedinLogoIcon,
    MastodonLogoIcon,
    RedditLogoIcon,
    SpotifyLogoIcon,
    XLogoIcon,
    YoutubeLogoIcon,
} from '@phosphor-icons/react';
import { toast } from 'sonner';
import CodeforcesIcon from '@/icons/codeforces.svg';
import LeetcodeIcon from '@/icons/leetcode.svg';
import { normalizeSocialUrl } from '@/shared/utils/socialLinks';

interface SocialLinksDisplayProps {
    links: Record<string, string>;
}

export default function SocialLinksDisplay({ links }: SocialLinksDisplayProps) {
    const safeUrl = (value: string | undefined) =>
        normalizeSocialUrl(value) ?? undefined;

    if (Object.keys(links).length === 0) return null;

    return (
        <div className="flex items-center gap-3 mt-3 text-muted-foreground">
            {links.github_url && (
                <a
                    href={safeUrl(links.github_url)}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-chart-1 transition-colors"
                >
                    <GithubLogoIcon size={20} />
                </a>
            )}
            {links.linkedin_url && (
                <a
                    href={safeUrl(links.linkedin_url)}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-chart-1 transition-colors"
                >
                    <LinkedinLogoIcon size={20} />
                </a>
            )}
            {links.x_url && (
                <a
                    href={safeUrl(links.x_url)}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-chart-1 transition-colors"
                >
                    <XLogoIcon size={20} />
                </a>
            )}
            {links.youtube_url && (
                <a
                    href={safeUrl(links.youtube_url)}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-red-500 transition-colors"
                >
                    <YoutubeLogoIcon size={20} />
                </a>
            )}
            {links.reddit_url && (
                <a
                    href={safeUrl(links.reddit_url)}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-orange-500 transition-colors"
                >
                    <RedditLogoIcon size={20} />
                </a>
            )}
            {links.spotify_url && (
                <a
                    href={safeUrl(links.spotify_url)}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-green-500 transition-colors"
                >
                    <SpotifyLogoIcon size={20} />
                </a>
            )}
            {links.mastodon_url && (
                <a
                    href={safeUrl(links.mastodon_url)}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-purple-500 transition-colors"
                >
                    <MastodonLogoIcon size={20} />
                </a>
            )}
            {links.discord_url && (
                <button
                    onClick={() => {
                        navigator.clipboard.writeText(links.discord_url || '');
                        toast.success('Discord username copied!');
                    }}
                    title={`Copy Discord Username: ${links.discord_url}`}
                    className="hover:text-indigo-500 transition-colors"
                >
                    <DiscordLogoIcon size={20} />
                </button>
            )}
            {links.lemmy_url && (
                <button
                    onClick={() => {
                        navigator.clipboard.writeText(links.lemmy_url || '');
                        toast.success('Lemmy handle copied!');
                    }}
                    title={`Copy Lemmy Handle: ${links.lemmy_url}`}
                    className="hover:text-chart-1 transition-colors"
                >
                    <FediverseLogoIcon size={20} />
                </button>
            )}
            {links.leetcode_url && (
                <a
                    href={safeUrl(links.leetcode_url)}
                    target="_blank"
                    rel="noreferrer"
                >
                    <img
                        src={LeetcodeIcon}
                        className="w-4 h-4 dark:brightness-0 dark:invert"
                    />
                </a>
            )}
            {links.codeforces_url && (
                <a
                    href={safeUrl(links.codeforces_url)}
                    target="_blank"
                    rel="noreferrer"
                >
                    <img
                        src={CodeforcesIcon}
                        className="w-4 h-4 dark:brightness-0 dark:invert"
                    />
                </a>
            )}
        </div>
    );
}
