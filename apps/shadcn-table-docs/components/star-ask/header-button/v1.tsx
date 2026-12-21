import { GitHubIcon } from '@/components/github-icon';
import { STAR_URL } from '@/components/star-ask/shared';

/** Today's header link: the GitHub mark alone. */
export function HeaderButtonV1() {
  return (
    <a
      href={STAR_URL}
      target="_blank"
      rel="noreferrer"
      aria-label="GitHub"
      className="site-nav-icon"
    >
      <GitHubIcon />
    </a>
  );
}
