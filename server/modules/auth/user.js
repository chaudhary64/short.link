export function serializeUser(user, { includeGender = true } = {}) {
  return {
    name: user.name,
    email: user.email,
    ...(includeGender ? { gender: user.gender } : {}),
    created_at: user.created_at,
    password_changed_at: user.password_changed_at,
    has_password: !!user.password,
    has_google: !!user.provider_id,
  };
}
