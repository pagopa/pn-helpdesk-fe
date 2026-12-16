import { act, render } from '@testing-library/react';
import { useEffect } from 'react';
import { Amplify } from 'aws-amplify';
import * as AmplifyAuth from 'aws-amplify/auth';
import { Permission, UserData } from '../../model/user-permission';
import { getConfiguration } from '../../services/configuration.service';
import { useAuth, CUSTOM_PERMISSION_KEY, initAmplify } from '../auth';

jest.mock('../aws-exports', () => ({
  __esModule: true,
  default: { aws_project_region: 'eu-south-1' },
}));

jest.mock('aws-amplify/auth', () => ({
  __esModule: true,
  signIn: jest.fn(),
  signOut: jest.fn(),
  confirmSignIn: jest.fn(),
  signInWithRedirect: jest.fn(),
  fetchAuthSession: jest.fn(),
  fetchUserAttributes: jest.fn(),
}));

// eslint-disable-next-line functional/no-let
let mockParsedUserData: UserData | null = null;

function FakeApp() {
  const { getUserData } = useAuth();

  useEffect(() => {
    const fetchUserData = async () => {
      mockParsedUserData = await getUserData();
    };
    // eslint-disable-next-line
    fetchUserData();
  }, [getUserData]);

  return mockParsedUserData ? (
    <div data-testid="email">{mockParsedUserData.email || 'no mail'}</div>
  ) : (
    <div data-testid="waiting" />
  );
}

describe('auth hook', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    sessionStorage.clear();
    Amplify.configure({
      Auth: {
        Cognito: {
          userPoolId: 'eu-south-1_mockPoolId',
          userPoolClientId: 'mockClientId',
        },
      },
    });

    // Default mock per fetchAuthSession (flusso email/password standard senza 'identities')
    (AmplifyAuth.fetchAuthSession as jest.Mock).mockResolvedValue({
      tokens: {
        idToken: {
          toString: () => 'mock-id-token',
          payload: {
            email: 'toto@not.a.mail.it',
            'custom:backoffice_tags': 'log-extract-read,api-key-write,non-existent-tag',
          },
        },
        accessToken: {
          toString: () => 'mock-access-token',
        },
      },
    });

    // Default mock per fetchUserAttributes
    (AmplifyAuth.fetchUserAttributes as jest.Mock).mockResolvedValue({
      email: 'toto@not.a.mail.it',
      'custom:backoffice_tags': 'log-extract-read,api-key-write,non-existent-tag',
    });
  });

  it('getUserData function', async () => {
    mockParsedUserData = null;
    await act(async () => void render(<FakeApp />));

    expect(mockParsedUserData).toBeTruthy();
    expect(mockParsedUserData?.permissions).toHaveLength(2);
    expect(mockParsedUserData?.permissions).toContain(Permission.API_KEY_WRITE);
    expect(mockParsedUserData?.permissions).toContain(Permission.LOG_EXTRACT_READ);
    expect(mockParsedUserData?.email).toEqual('toto@not.a.mail.it');
  });

  it('getUserData function - federated login (Google)', async () => {
    (AmplifyAuth.fetchAuthSession as jest.Mock).mockResolvedValueOnce({
      tokens: {
        idToken: {
          toString: () => 'mock-id-token-federated',
          payload: {
            email: 'google.user@example.com',
            [CUSTOM_PERMISSION_KEY]: 'log-extract-read,api-key-write',
            identities: [
              {
                providerName: getConfiguration().COGNITO_PROVIDER_NAME,
                providerType: 'SAML',
                userId: '123',
              },
            ],
          },
        },
        accessToken: {
          toString: () => 'mock-access-token-federated',
        },
      },
    });

    mockParsedUserData = null;

    await act(async () => void render(<FakeApp />));

    expect(mockParsedUserData).toBeTruthy();
    expect(mockParsedUserData?.permissions).toHaveLength(2);
    expect(mockParsedUserData?.permissions).toContain(Permission.API_KEY_WRITE);
    expect(mockParsedUserData?.permissions).toContain(Permission.LOG_EXTRACT_READ);
    expect(mockParsedUserData?.email).toEqual('google.user@example.com');
    expect(sessionStorage.getItem('token')).toEqual('mock-id-token-federated');
    expect(sessionStorage.getItem('accessToken')).toEqual('mock-access-token-federated');
  });

  it('loginWithSSO calls signInWithRedirect with configured provider', async () => {
    (AmplifyAuth.signInWithRedirect as jest.Mock).mockResolvedValue({});

    function FakeSSOApp() {
      const { loginWithSSO } = useAuth();
      return <button onClick={() => void loginWithSSO()}>SSO</button>;
    }

    const { getByRole } = render(<FakeSSOApp />);
    await act(async () => {
      getByRole('button').click();
    });

    expect(AmplifyAuth.signInWithRedirect).toHaveBeenCalledWith({
      provider: { custom: getConfiguration().COGNITO_PROVIDER_NAME },
    });
  });

  it('loginWithSSO propagates errors', async () => {
    const error = new Error('signInWithRedirect failed');
    (AmplifyAuth.signInWithRedirect as jest.Mock).mockRejectedValue(error);

    // eslint-disable-next-line functional/no-let
    let caughtError: Error | null = null;

    function FakeSSOErrorApp() {
      const { loginWithSSO } = useAuth();
      return (
        <button
          onClick={() =>
            loginWithSSO().catch((e: any) => {
              caughtError = e;
            })
          }
        >
          SSO
        </button>
      );
    }

    const { getByRole } = render(<FakeSSOErrorApp />);
    await act(async () => {
      getByRole('button').click();
    });

    expect(caughtError).toEqual(error);
  });

  it('login stores tokens and sets current user', async () => {
    (AmplifyAuth.signIn as jest.Mock).mockResolvedValue({
      isSignedIn: true,
      nextStep: { signInStep: 'DONE' },
    });

    (AmplifyAuth.fetchAuthSession as jest.Mock).mockResolvedValue({
      tokens: {
        idToken: { toString: () => 'login-id-token' },
        accessToken: { toString: () => 'login-access-token' },
      },
    });

    (AmplifyAuth.fetchUserAttributes as jest.Mock).mockResolvedValue({
      email: 'login@example.com',
      [CUSTOM_PERMISSION_KEY]: 'log-extract-read',
    });

    // eslint-disable-next-line functional/no-let
    let loggedResult: any;
    function FakeLoginApp() {
      const { login } = useAuth();
      return (
        <button
          onClick={() =>
            login({ email: 'login@example.com', password: 'pass' }).then((u) => {
              loggedResult = u;
            })
          }
        >
          Login
        </button>
      );
    }

    const { getByRole } = render(<FakeLoginApp />);
    await act(async () => {
      getByRole('button').click();
    });

    expect(loggedResult?.isSignedIn).toBe(true);
    expect(sessionStorage.getItem('token')).toEqual('login-id-token');
    expect(sessionStorage.getItem('accessToken')).toEqual('login-access-token');
  });

  it('login handles NEW_PASSWORD_REQUIRED challenge', async () => {
    const mockNextStep = { signInStep: 'CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED' };
    (AmplifyAuth.signIn as jest.Mock).mockResolvedValue({
      isSignedIn: false,
      nextStep: mockNextStep,
    });

    // eslint-disable-next-line functional/no-let
    let loggedResult: any;
    // eslint-disable-next-line sonarjs/no-identical-functions
    function FakeLoginChallengeApp() {
      const { login } = useAuth();
      return (
        <button
          onClick={() =>
            login({ email: 'login@example.com', password: 'pass' }).then((u) => {
              loggedResult = u;
            })
          }
        >
          Login
        </button>
      );
    }

    const { getByRole } = render(<FakeLoginChallengeApp />);
    await act(async () => {
      getByRole('button').click();
    });

    expect(sessionStorage.getItem('session')).toEqual('NEW_PASSWORD_REQUIRED');
    expect(loggedResult).toEqual({
      challengeName: 'NEW_PASSWORD_REQUIRED',
      nextStep: mockNextStep,
    });
  });

  it('login propagates errors', async () => {
    const error = new Error('signIn failed');
    (AmplifyAuth.signIn as jest.Mock).mockRejectedValue(error);

    // eslint-disable-next-line functional/no-let
    let caughtError: Error | null = null;
    function FakeLoginErrorApp() {
      const { login } = useAuth();
      return (
        <button
          onClick={() =>
            login({ email: 'e', password: 'p' }).catch((e: any) => {
              caughtError = e;
            })
          }
        >
          Login
        </button>
      );
    }

    const { getByRole } = render(<FakeLoginErrorApp />);
    await act(async () => {
      getByRole('button').click();
    });

    expect(caughtError).toEqual(error);
  });

  it('logout calls signOut and clears storage', async () => {
    (AmplifyAuth.signOut as jest.Mock).mockResolvedValue(undefined);
    sessionStorage.setItem('token', 'some-token');

    function FakeLogoutApp() {
      const { logout } = useAuth();
      return <button onClick={() => void logout()}>Logout</button>;
    }

    const { getByRole } = render(<FakeLogoutApp />);
    await act(async () => {
      getByRole('button').click();
    });

    expect(AmplifyAuth.signOut).toHaveBeenCalled();
    expect(sessionStorage.getItem('token')).toBeNull();
  });

  it('logout propagates errors', async () => {
    const error = new Error('signOut failed');
    (AmplifyAuth.signOut as jest.Mock).mockRejectedValue(error);

    // eslint-disable-next-line functional/no-let
    let caughtError: Error | null = null;
    function FakeLogoutErrorApp() {
      const { logout } = useAuth();
      return (
        <button
          onClick={() =>
            logout().catch((e: any) => {
              caughtError = e;
            })
          }
        >
          Logout
        </button>
      );
    }

    const { getByRole } = render(<FakeLogoutErrorApp />);
    await act(async () => {
      getByRole('button').click();
    });

    expect(caughtError).toEqual(error);
  });

  it('refreshToken calls fetchAuthSession with forceRefresh and updates storage', async () => {
    (AmplifyAuth.fetchAuthSession as jest.Mock).mockResolvedValueOnce({
      tokens: {
        idToken: { toString: () => 'new-id-token' },
        accessToken: { toString: () => 'new-access-token' },
      },
    });

    function FakeRefreshApp() {
      const { refreshToken } = useAuth();
      return <button onClick={() => void refreshToken()}>Refresh</button>;
    }
    const { getByRole } = render(<FakeRefreshApp />);
    await act(async () => {
      getByRole('button').click();
    });
    expect(AmplifyAuth.fetchAuthSession).toHaveBeenCalledWith({ forceRefresh: true });
    expect(sessionStorage.getItem('token')).toEqual('new-id-token');
    expect(sessionStorage.getItem('accessToken')).toEqual('new-access-token');
  });

  it('changePassword stores tokens and removes session', async () => {
    (AmplifyAuth.confirmSignIn as jest.Mock).mockResolvedValue({
      isSignedIn: true,
      nextStep: { signInStep: 'DONE' },
    });
    (AmplifyAuth.fetchAuthSession as jest.Mock).mockResolvedValue({
      tokens: {
        idToken: { toString: () => 'cp-id-token' },
        accessToken: { toString: () => 'cp-access-token' },
      },
    });
    (AmplifyAuth.fetchUserAttributes as jest.Mock).mockResolvedValue({
      email: 'test@example.com',
      [CUSTOM_PERMISSION_KEY]: '',
    });
    sessionStorage.setItem('session', 'old-session');
    function FakeChangePasswordApp() {
      const { changePassword } = useAuth();
      return <button onClick={() => void changePassword({}, 'newPass123')}>Change</button>;
    }
    const { getByRole } = render(<FakeChangePasswordApp />);
    await act(async () => {
      getByRole('button').click();
    });
    expect(AmplifyAuth.confirmSignIn).toHaveBeenCalledWith({ challengeResponse: 'newPass123' });
    expect(sessionStorage.getItem('token')).toEqual('cp-id-token');
    expect(sessionStorage.getItem('accessToken')).toEqual('cp-access-token');
    expect(sessionStorage.getItem('session')).toBeNull();
  });
  it('changePassword propagates errors', async () => {
    const error = new Error('changePassword failed');
    (AmplifyAuth.confirmSignIn as jest.Mock).mockRejectedValue(error);
    // eslint-disable-next-line functional/no-let
    let caughtError: Error | null = null;
    function FakeChangePasswordErrorApp() {
      const { changePassword } = useAuth();
      return (
        <button
          onClick={() =>
            changePassword({}, 'pass').catch((e: any) => {
              caughtError = e;
            })
          }
        >
          Change
        </button>
      );
    }
    const { getByRole } = render(<FakeChangePasswordErrorApp />);
    await act(async () => {
      getByRole('button').click();
    });
    expect(caughtError).toEqual(error);
  });
  it('getUserData returns null when fetchAuthSession fails', async () => {
    (AmplifyAuth.fetchAuthSession as jest.Mock).mockRejectedValueOnce(new Error('no session'));
    // eslint-disable-next-line functional/no-let
    let result: UserData | null | undefined;
    function FakeNullApp() {
      const { getUserData } = useAuth();
      useEffect(() => {
        void getUserData().then((data) => {
          result = data;
        });
      }, [getUserData]);
      return null;
    }
    await act(async () => void render(<FakeNullApp />));
    expect(result).toBeNull();
  });
});

describe('initAmplify', () => {
  it('configures Amplify with aws-exports', async () => {
    const configureSpy = jest.spyOn(Amplify, 'configure').mockReturnValue(undefined);
    await initAmplify();
    expect(configureSpy).toHaveBeenCalledWith({ aws_project_region: 'eu-south-1' });
    configureSpy.mockRestore();
  });
  it('throws when Amplify.configure fails', async () => {
    jest.spyOn(Amplify, 'configure').mockImplementation(() => {
      throw new Error('configure failed');
    });
    await expect(initAmplify()).rejects.toThrow();
    jest.restoreAllMocks();
  });
});