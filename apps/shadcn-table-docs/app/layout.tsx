import type { Metadata, Viewport } from 'next';
import { RootProvider } from 'fumadocs-ui/provider/next';
import { TooltipProvider } from '@/components/ui-radix/tooltip';
import { PostHogProvider } from '@/components/posthog-provider';
import { DesignSystemProvider } from '@/components/design-system-provider';
import { ExampleIcons } from '@/components/example-icons';
import { StarAskProvider } from '@/components/star-ask/site/provider';
import { SearchDialog } from '@/components/search-dialog';
import { SitePageChange } from '@/components/page-change/page-change';
import './global.css';
import { Inter } from 'next/font/google';
import { archivo } from '@/lib/fonts';
import { designSystemScript } from '@/lib/design-system/config';
import { designSystemFontVariables } from '@/lib/design-system/fonts';
import { SIDEBAR_STATE_SCRIPT } from '@/lib/sidebar-state';
import { getStarCount } from '@/lib/github-stars';
import { siteDescription, siteName, siteUrl } from '@/lib/shared';

/** The home page title: the brand first, then the category words (D73). */
const siteTitle = 'shadcn-table: React Data Table for shadcn/ui and TanStack';

export const metadata: Metadata = {
  title: { default: siteTitle, template: `%s | ${siteName}` },
  description: siteDescription,
  metadataBase: new URL(siteUrl),
  // './' resolves per route against metadataBase: every page names its own
  // slash-less URL as canonical (D53).
  alternates: { canonical: './' },
  applicationName: siteName,
  openGraph: { siteName, type: 'website', url: './' },
  twitter: { card: 'summary_large_image' },
};

/** Dark is the default theme. */
export const viewport: Viewport = {
  themeColor: '#000000',
};

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
});

/** Search-match highlight; see the note in app/global.css (Lightning CSS rejects ::highlight()). */
const searchHighlightStyle = `::highlight(fd-search){color:var(--color-fd-primary);text-decoration-line:underline}`;

export default async function Layout({ children }: LayoutProps<'/'>) {
  const starCount = await getStarCount();
  return (
    <html
      lang="en"
      className={`${inter.variable} ${archivo.variable} ${designSystemFontVariables}`}
      suppressHydrationWarning
    >
      <head>
        {/* The stored design system (or the default) before first paint,
            the active style's sheet included (D29): lib/design-system/config.ts,
            kept in sync by DesignSystemProvider. */}
        <script dangerouslySetInnerHTML={{ __html: designSystemScript }} />
        {/* Docs sidebar width and collapsed state from localStorage before
            the first paint (components/sidebar-resize-handle.tsx,
            components/sidebar-collapse-button.tsx), so the layout does not
            jump. Here, not in app/docs/layout.tsx: a script there never runs
            when the docs open by client navigation from the home page. It
            only marks <html>; app/global.css reads the marks in the docs
            layout alone. */}
        <script dangerouslySetInnerHTML={{ __html: SIDEBAR_STATE_SCRIPT }} />
      </head>
      <body className="flex flex-col min-h-screen" suppressHydrationWarning>
        <style dangerouslySetInnerHTML={{ __html: searchHighlightStyle }} />
        {/* ST sub-components (ST_TopToolbar, ST_ToggleFiltersButton, row
            drag handles, ...) and the example playground render Radix
            tooltips, which throw without a provider. <ShadcnTable>
            mounts its own; standalone compositions (custom-headless,
            external-toolbar, row ordering) and the home page examples need
            this one. */}
        {/* The search dialog renders only in the browser:
            components/search-dialog.tsx. */}
        <RootProvider
          theme={{ defaultTheme: 'dark', enableSystem: false }}
          search={{ SearchDialog }}
        >
          {/* Analytics (components/posthog-provider.tsx); a no-op without
              NEXT_PUBLIC_POSTHOG_KEY. */}
          <PostHogProvider>
            <TooltipProvider skipDelayDuration={0}>
              <DesignSystemProvider>
                {/* The Icon Library pick for every example table, one
                    ST_DefaultsProvider per base copy
                    (components/example-icons.tsx). */}
                <ExampleIcons>
                  <StarAskProvider count={starCount}>
                    <SitePageChange>{children}</SitePageChange>
                  </StarAskProvider>
                </ExampleIcons>
              </DesignSystemProvider>
            </TooltipProvider>
          </PostHogProvider>
        </RootProvider>
      </body>
    </html>
  );
}
