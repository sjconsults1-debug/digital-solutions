// Future Supabase integration: public.profiles (linked to auth.users).
// In this DEMO stage, NO authentication or passwords exist in frontend code.
export async function getCurrentAdminDemo() {
  return {
    id: 'demo-admin',
    email: 'demo-mode@local.invalid',
    is_admin: true,
    demo_mode: true,
  }
}
