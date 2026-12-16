import { Amplify } from 'aws-amplify';
import {
  signIn,
  signOut,
  confirmSignIn,
  signInWithRedirect,
  fetchAuthSession,
  fetchUserAttributes,
} from 'aws-amplify/auth';
import { useCallback } from 'react';
import { Permission, UserData } from '../model/user-permission';
import { useCurrentUser } from '../hooks/useCurrentUser';
import { getConfiguration } from '../services/configuration.service';
import { setStorage, resetStorage, deleteStorage } from './storage';

export const CUSTOM_PERMISSION_KEY = 'custom:backoffice_tags';

type Props = {
  email: string;
  password: string;
};

export async function initAmplify() {
  try {
    const { default: awsmobile } = await import('./aws-exports');
    Amplify.configure(awsmobile);
  } catch (e: any) {
    throw new Error(e);
  }
}

function userDataForAttributes(attributes: Record<string, string | undefined>): UserData {
  const rawPermissions = attributes[CUSTOM_PERMISSION_KEY];

  const possiblePermissions: Array<string> = rawPermissions?.length
    ? rawPermissions.split(',').map((permission) => permission.trim())
    : [];
  const allLegalPermissions = Object.values(Permission) as Array<string>;
  const validatedPermissions = possiblePermissions.filter((perm) =>
    allLegalPermissions.includes(perm)
  );

  return {
    email: attributes.email ?? '',
    permissions: validatedPermissions as Array<Permission>,
  };
}

export function useAuth() {
  const { setCurrentUser, clearCurrentUser } = useCurrentUser();
  const COGNITO_PROVIDER_NAME = getConfiguration().COGNITO_PROVIDER_NAME;

  const login = useCallback(
    async ({ email, password }: Props): Promise<any> => {
      const { isSignedIn, nextStep } = await signIn({
        username: email,
        password,
      });

      if (nextStep.signInStep === 'CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED') {
        // In v6 Amplify gestisce internamente la sessione della challenge
        await setStorage('session', 'NEW_PASSWORD_REQUIRED');
        return { challengeName: 'NEW_PASSWORD_REQUIRED', nextStep };
      }

      if (isSignedIn) {
        const session = await fetchAuthSession();
        const attributes = await fetchUserAttributes();

        const token = session.tokens?.idToken?.toString() ?? '';
        const accessToken = session.tokens?.accessToken?.toString() ?? '';

        // Nota: in v6 Amplify non espone più il refreshToken grezzo per sicurezza
        await Promise.allSettled([
          setStorage('token', token),
          setStorage('accessToken', accessToken),
        ]);

        setCurrentUser(userDataForAttributes(attributes));
        return { isSignedIn, attributes };
      }

      return { isSignedIn, nextStep };
    },
    [setCurrentUser]
  );

  const loginWithSSO = useCallback(async (): Promise<void> => {
    await signInWithRedirect({
      provider: { custom: COGNITO_PROVIDER_NAME },
    });
  }, [COGNITO_PROVIDER_NAME]);

  const logout = useCallback(async (): Promise<any> => {
    await signOut();
    const res = await resetStorage();
    clearCurrentUser();
    return res;
  }, [clearCurrentUser]);

  const refreshToken = useCallback(async (): Promise<void> => {
    // forceRefresh: true forza Amplify v6 a rinnovare i token usando il refresh token interno
    const session = await fetchAuthSession({ forceRefresh: true });
    const token = session.tokens?.idToken?.toString();
    const accessToken = session.tokens?.accessToken?.toString();

    if (token) await setStorage('token', token);
    if (accessToken) await setStorage('accessToken', accessToken);
  }, []);

  const changePassword = useCallback(
    async (_user: any, newPassword: string): Promise<any> => {
      // In v6 non serve più passare l'oggetto `user`: la sessione attiva è gestita da Amplify
      const { isSignedIn, nextStep } = await confirmSignIn({
        challengeResponse: newPassword,
      });

      if (isSignedIn) {
        const session = await fetchAuthSession();
        const attributes = await fetchUserAttributes();

        const token = session.tokens?.idToken?.toString() ?? '';
        const accessToken = session.tokens?.accessToken?.toString() ?? '';

        await Promise.allSettled([
          setStorage('token', token),
          setStorage('accessToken', accessToken),
          deleteStorage('session'),
        ]);

        setCurrentUser(userDataForAttributes(attributes));
      }

      return { isSignedIn, nextStep };
    },
    [setCurrentUser]
  );

  const getUserData = useCallback(async (): Promise<UserData | null> => {
    try {
      const session = await fetchAuthSession();
      if (!session.tokens) return null;

      const payload = session.tokens.idToken?.payload ?? {};
      const identities = payload.identities as Array<{ providerName?: string }> | undefined;
      const isFederatedUser = identities?.some(
        (identity) => identity.providerName === COGNITO_PROVIDER_NAME
      );

      if (isFederatedUser) {
        const token = session.tokens.idToken?.toString() ?? '';
        const accessToken = session.tokens.accessToken?.toString() ?? '';

        await Promise.allSettled([
          setStorage('token', token),
          setStorage('accessToken', accessToken),
        ]);

        return userDataForAttributes({
          email: payload.email as string,
          [CUSTOM_PERMISSION_KEY]: payload[CUSTOM_PERMISSION_KEY] as string,
        });
      } else {
        const attributes = await fetchUserAttributes();
        return userDataForAttributes(attributes);
      }
    } catch {
      return null;
    }
  }, [COGNITO_PROVIDER_NAME]);

  return { login, logout, refreshToken, changePassword, getUserData, loginWithSSO };
}
