import { SignUpForm } from '../../../features/auth/components/auth-form';
import { getRequestI18n } from '../../../i18n/request';

export default async function SignUpPage() {
  const { dictionary } = await getRequestI18n();
  return <SignUpForm dictionary={dictionary} />;
}
