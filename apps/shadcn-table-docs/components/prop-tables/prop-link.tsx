import type { ReactNode } from 'react';
import { IntentLink } from '@/components/dev-home/shared/intent-link';
import { cn } from '@/lib/utils';

interface Props {
  href?: string;
  children: ReactNode;
  source?: string;
}

/** "More Info Links" cell; colored by the option's source like MRT's docs. */
export const PropLink = ({ href, children, source }: Props) => {
  if (!href) return null;
  const className = cn(
    'whitespace-normal underline-offset-4 hover:underline',
    source === 'ST'
      ? 'text-foreground'
      : source === 'shadcn/ui'
        ? 'text-primary'
        : source === 'TanStack Table' || source === 'TanStack Virtual'
          ? 'text-muted-foreground'
          : undefined,
  );
  if (href.startsWith('http')) {
    return (
      <a className={className} href={href} rel="noopener" target="_blank">
        {children}
      </a>
    );
  }
  return (
    <IntentLink className={className} href={href}>
      {children}
    </IntentLink>
  );
};
