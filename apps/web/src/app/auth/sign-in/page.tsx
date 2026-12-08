import { SignInForm } from '../../../features/auth/components/auth-form';
import { getRequestI18n } from '../../../i18n/request';

export default async function SignInPage() {
  const { dictionary } = await getRequestI18n();
  return <SignInForm dictionary={dictionary} />;
}
