import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Navbar } from '../components/layout/navbar';
import { THEME_INIT_SCRIPT } from '../components/layout/theme-switcher';
import { TeamProvider } from '../features/team/team-provider';
import { getRequestI18n } from '../i18n/request';
import { serverApiClient } from '../lib/api/api-client';
import './global.css';

export async function generateMetadata(): Promise<Metadata> {
  const { dictionary } = await getRequestI18n();
  return {
    title: dictionary.meta.siteTitle,
    description: dictionary.meta.siteDescription,
  };
}

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [{ locale, dictionary }, incomingHeaders] = await Promise.all([
    getRequestI18n(),
    headers(),
  ]);

  const cookieHeader = incomingHeaders.get('cookie');
  const user = cookieHeader
    ? await serverApiClient.getSession({
        headers: { cookie: cookieHeader },
        cache: 'no-store',
      })
    : null;

  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
        <TeamProvider initialUser={user} locale={locale}>
          <Navbar locale={locale} dictionary={dictionary} />
          <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </main>
        </TeamProvider>
      </body>
    </html>
  );
}
