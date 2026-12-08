import { TeamPageView } from '../../features/team/components/team-page-view';
import { getRequestI18n } from '../../i18n/request';

export default async function TeamPage() {
  const { dictionary } = await getRequestI18n();
  return <TeamPageView dictionary={dictionary} />;
}
