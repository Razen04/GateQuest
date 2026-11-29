export const SUPERUSER_TAG = 'role:superuser';

/** Client-only visibility check — server RPCs always re-check via is_superuser(). */
export function isSuperuser(tags: string[] | null | undefined): boolean {
    return Boolean(tags?.includes(SUPERUSER_TAG));
}
