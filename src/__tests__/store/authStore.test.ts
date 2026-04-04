import { useAuthStore } from '../../store/authStore';

const mockSignOut = jest.fn().mockResolvedValue({ error: null });

jest.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      signOut: (...args: unknown[]) => mockSignOut(...args),
    },
  },
}));

function resetStore() {
  useAuthStore.setState({ session: null, user: null, loading: true });
}

beforeEach(() => {
  jest.clearAllMocks();
  resetStore();
});

describe('authStore – initial state', () => {
  it('starts with null session and loading true', () => {
    const { session, user, loading } = useAuthStore.getState();
    expect(session).toBeNull();
    expect(user).toBeNull();
    expect(loading).toBe(true);
  });
});

describe('authStore – setSession', () => {
  const fakeUser = { id: 'user-123', email: 'test@example.com' } as any;
  const fakeSession = { user: fakeUser, access_token: 'tok', refresh_token: 'ref' } as any;

  it('sets session, user, and loading: false when called with a session', () => {
    useAuthStore.getState().setSession(fakeSession);
    const state = useAuthStore.getState();
    expect(state.session).toBe(fakeSession);
    expect(state.user).toBe(fakeUser);
    expect(state.loading).toBe(false);
  });

  it('clears session and user when called with null', () => {
    useAuthStore.getState().setSession(fakeSession);
    useAuthStore.getState().setSession(null);
    const state = useAuthStore.getState();
    expect(state.session).toBeNull();
    expect(state.user).toBeNull();
    expect(state.loading).toBe(false);
  });

  it('loading is false after setSession with null', () => {
    useAuthStore.getState().setSession(null);
    expect(useAuthStore.getState().loading).toBe(false);
  });
});

describe('authStore – signOut', () => {
  it('calls supabase.auth.signOut', async () => {
    await useAuthStore.getState().signOut();
    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });

  it('clears session and user after signOut', async () => {
    const fakeSession = { user: { id: 'u1' }, access_token: 'tok', refresh_token: 'ref' } as any;
    useAuthStore.getState().setSession(fakeSession);
    await useAuthStore.getState().signOut();
    const { session, user } = useAuthStore.getState();
    expect(session).toBeNull();
    expect(user).toBeNull();
  });
});
