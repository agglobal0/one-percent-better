import { supabase } from '../lib/supabase'

function ensureClient() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file.')
  }
  return supabase
}

export async function signInWithEmail(email, password) {
  const client = ensureClient()
  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  })
  if (error) throw error
  return data
}

export async function signUpWithEmail(email, password, displayName) {
  const client = ensureClient()
  const redirectTo = `${window.location.origin}/login`
  const { data, error } = await client.auth.signUp({
    email: email.trim(),
    password,
    options: {
      emailRedirectTo: redirectTo,
      data: {
        display_name: displayName?.trim() || email.split('@')[0],
      },
    },
  })
  if (error) throw error
  return data
}

export async function signOut() {
  const client = ensureClient()
  const { error } = await client.auth.signOut()
  if (error) throw error
}

export async function sendPasswordReset(email) {
  const client = ensureClient()
  const redirectTo = `${window.location.origin}/reset-password`
  const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
    redirectTo,
  })
  if (error) throw error
}

export async function updatePassword(newPassword) {
  const client = ensureClient()
  const { data, error } = await client.auth.updateUser({
    password: newPassword,
  })
  if (error) throw error
  return data
}
