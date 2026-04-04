const mockChain = {
  select: jest.fn().mockReturnThis(),
  insert: jest.fn().mockResolvedValue({ data: [], error: null }),
  upsert: jest.fn().mockResolvedValue({ data: [], error: null }),
  delete: jest.fn().mockReturnThis(),
  in: jest.fn().mockReturnThis(),
  eq: jest.fn().mockReturnThis(),
  gt: jest.fn().mockResolvedValue({ data: [], error: null }),
  gte: jest.fn().mockReturnThis(),
  lte: jest.fn().mockReturnThis(),
  order: jest.fn().mockResolvedValue({ data: [], error: null }),
  single: jest.fn().mockResolvedValue({ data: null, error: null }),
  query: jest.fn().mockResolvedValue({ data: [], error: null }),
  fetchCount: jest.fn().mockResolvedValue(0),
};

export const supabase = {
  auth: {
    signOut: jest.fn().mockResolvedValue({ error: null }),
    signInWithPassword: jest.fn().mockResolvedValue({ data: null, error: null }),
    getSession: jest.fn().mockResolvedValue({ data: { session: null } }),
    onAuthStateChange: jest.fn().mockReturnValue({
      data: { subscription: { unsubscribe: jest.fn() } },
    }),
    setSession: jest.fn().mockResolvedValue({ data: null, error: null }),
  },
  from: jest.fn().mockReturnValue(mockChain),
};
