import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { BottomNav } from '../components/layout/bottom-nav';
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
      <body className="min-h-screen bg-[#0b0f17] text-slate-100 transition-colors">
        <TeamProvider initialUser={user} locale={locale}>
          <Navbar locale={locale} dictionary={dictionary} />
          <main className="mx-auto max-w-md px-3.5 pb-28 pt-2 sm:max-w-3xl lg:max-w-6xl lg:px-6">
            {children}
          </main>
          <BottomNav dictionary={dictionary} />
        </TeamProvider>
      </body>
    </html>
  );
}
