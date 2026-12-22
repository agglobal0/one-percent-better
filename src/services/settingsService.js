import { supabase } from '../lib/supabase'

export async function fetchProfileAndSettings(userId, fallbackEmail = '', fallbackName = '') {
  const [profileRes, settingsRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('user_id', userId).maybeSingle(),
    supabase.from('user_settings').select('*').eq('user_id', userId).maybeSingle(),
  ])

  if (profileRes.error) throw profileRes.error
  if (settingsRes.error) throw settingsRes.error

  let profile = profileRes.data
  let settings = settingsRes.data

  // Safeguard: create if missing (e.g. if user was created before trigger)
  if (!profile) {
    const { data, error } = await supabase
      .from('profiles')
      .upsert(
        {
          id: userId,
          user_id: userId,
          email: fallbackEmail,
          display_name: fallbackName || fallbackEmail.split('@')[0] || 'Grower',
          onboarding_completed: false,
        },
        { onConflict: 'id' }
      )
      .select()
      .single()
    if (error) throw error
    profile = data
  }

  if (!settings) {
    const { data, error } = await supabase
      .from('user_settings')
      .upsert({ user_id: userId }, { onConflict: 'user_id' })
      .select()
      .single()
    if (error) throw error
    settings = data
  }

  return { profile, settings }
}

export async function updateProfile(userId, payload) {
  const { data, error } = await supabase
    .from('profiles')
    .update(payload)
    .eq('user_id', userId)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateUserSettings(userId, payload) {
  const { data, error } = await supabase
    .from('user_settings')
    .update(payload)
    .eq('user_id', userId)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function exportAllUserData(userId) {
  const [
    profile,
    settings,
    categories,
    habits,
    habitCompletions,
    dailyPriorities,
    journalEntries,
    goals,
    focusSessions,
    badHabits,
    badHabitLogs,
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('user_id', userId).maybeSingle(),
    supabase.from('user_settings').select('*').eq('user_id', userId).maybeSingle(),
    supabase.from('categories').select('*').eq('user_id', userId),
    supabase.from('habits').select('*').eq('user_id', userId),
    supabase.from('habit_completions').select('*').eq('user_id', userId),
    supabase.from('daily_priorities').select('*').eq('user_id', userId),
    supabase.from('journal_entries').select('*').eq('user_id', userId),
    supabase.from('goals').select('*').eq('user_id', userId),
    supabase.from('focus_sessions').select('*').eq('user_id', userId),
    supabase.from('bad_habits').select('*').eq('user_id', userId),
    supabase.from('bad_habit_logs').select('*').eq('user_id', userId),
  ])

  const responses = [
    profile, settings, categories, habits, habitCompletions,
    dailyPriorities, journalEntries, goals, focusSessions, badHabits, badHabitLogs,
  ]
  const firstError = responses.find((r) => r.error)?.error
  if (firstError) throw firstError

  return {
    app: '1% BETTER',
    schema_version: 1,
    exported_at: new Date().toISOString(),
    data: {
      profile: profile.data,
      settings: settings.data,
      categories: categories.data || [],
      habits: habits.data || [],
      habit_completions: habitCompletions.data || [],
      daily_priorities: dailyPriorities.data || [],
      journal_entries: journalEntries.data || [],
      goals: goals.data || [],
      focus_sessions: focusSessions.data || [],
      bad_habits: badHabits.data || [],
      bad_habit_logs: badHabitLogs.data || [],
    },
  }
}

export async function restoreUserDataFromJson(userId, backup) {
  if (!backup || backup.app !== '1% BETTER' || !backup.data) {
    throw new Error('Invalid 1% BETTER backup file format.')
  }

  const d = backup.data

  // Clear existing user data first via secure RPC
  const { error: clearErr } = await supabase.rpc('clear_own_personal_data')
  if (clearErr) throw clearErr

  // Restore categories
  if (Array.isArray(d.categories) && d.categories.length > 0) {
    const rows = d.categories.map((c) => ({
      id: c.id,
      user_id: userId,
      name: c.name,
      slug: c.slug,
      color: c.color,
      icon: c.icon,
      sort_order: c.sort_order ?? 0,
      is_default: Boolean(c.is_default),
    }))
    const { error } = await supabase.from('categories').upsert(rows, { onConflict: 'id' })
    if (error) throw error
  }

  // Restore habits
  if (Array.isArray(d.habits) && d.habits.length > 0) {
    const rows = d.habits.map((h) => ({
      id: h.id,
      user_id: userId,
      category_id: h.category_id || null,
      title: h.title,
      description: h.description || '',
      frequency_type: h.frequency_type || 'daily',
      weekdays: h.weekdays || [0, 1, 2, 3, 4, 5, 6],
      target_value: h.target_value ?? null,
      target_unit: h.target_unit || '',
      sort_order: h.sort_order ?? 0,
      is_active: h.is_active ?? true,
      is_archived: h.is_archived ?? false,
      archived_at: h.archived_at || null,
      created_date: h.created_date,
      active_periods: h.active_periods || [],
      reminder_enabled: Boolean(h.reminder_enabled),
      reminder_time: h.reminder_time || null,
    }))
    const { error } = await supabase.from('habits').upsert(rows, { onConflict: 'id' })
    if (error) throw error
  }

  // Restore habit completions
  if (Array.isArray(d.habit_completions) && d.habit_completions.length > 0) {
    const rows = d.habit_completions.map((c) => ({
      id: c.id,
      user_id: userId,
      habit_id: c.habit_id,
      completion_date: c.completion_date,
      completed: Boolean(c.completed),
      completed_value: c.completed_value ?? null,
      habit_title_snapshot: c.habit_title_snapshot,
      category_name_snapshot: c.category_name_snapshot || 'Uncategorized',
      target_snapshot: c.target_snapshot || '',
      completed_at: c.completed_at || new Date().toISOString(),
    }))
    const { error } = await supabase.from('habit_completions').upsert(rows, { onConflict: 'habit_id,completion_date' })
    if (error) throw error
  }

  // Restore daily priorities
  if (Array.isArray(d.daily_priorities) && d.daily_priorities.length > 0) {
    const rows = d.daily_priorities.map((p) => ({
      user_id: userId,
      priority_date: p.priority_date,
      title: p.title,
      is_completed: Boolean(p.is_completed),
    }))
    const { error } = await supabase.from('daily_priorities').upsert(rows, { onConflict: 'user_id,priority_date' })
    if (error) throw error
  }

  // Restore journal entries
  if (Array.isArray(d.journal_entries) && d.journal_entries.length > 0) {
    const rows = d.journal_entries.map((j) => ({
      user_id: userId,
      entry_date: j.entry_date,
      biggest_achievement: j.biggest_achievement || '',
      learned_today: j.learned_today || '',
      improve_tomorrow: j.improve_tomorrow || '',
      grateful_for: j.grateful_for || '',
      biggest_challenge: j.biggest_challenge || '',
      freeform_notes: j.freeform_notes || '',
      mood_rating: j.mood_rating ?? null,
    }))
    const { error } = await supabase.from('journal_entries').upsert(rows, { onConflict: 'user_id,entry_date' })
    if (error) throw error
  }

  // Restore goals
  if (Array.isArray(d.goals) && d.goals.length > 0) {
    const rows = d.goals.map((g) => ({
      id: g.id,
      user_id: userId,
      category_id: g.category_id || null,
      category_name: g.category_name || 'Personal Discipline',
      title: g.title,
      description: g.description || '',
      timeframe: g.timeframe || 'weekly',
      start_date: g.start_date,
      target_date: g.target_date || null,
      status: g.status || 'in_progress',
      progress: g.progress ?? 0,
      completed_at: g.completed_at || null,
    }))
    const { error } = await supabase.from('goals').upsert(rows, { onConflict: 'id' })
    if (error) throw error
  }

  // Restore focus sessions
  if (Array.isArray(d.focus_sessions) && d.focus_sessions.length > 0) {
    const rows = d.focus_sessions.map((f) => ({
      id: f.id,
      user_id: userId,
      session_date: f.session_date,
      session_type: f.session_type || 'focus',
      preset_name: f.preset_name || '25m Focus',
      planned_minutes: f.planned_minutes,
      actual_minutes: f.actual_minutes,
      label: f.label || '',
      completed_at: f.completed_at || new Date().toISOString(),
    }))
    const { error } = await supabase.from('focus_sessions').upsert(rows, { onConflict: 'id' })
    if (error) throw error
  }

  // Restore bad habits
  if (Array.isArray(d.bad_habits) && d.bad_habits.length > 0) {
    const rows = d.bad_habits.map((b) => ({
      id: b.id,
      user_id: userId,
      title: b.title,
      description: b.description || '',
      daily_limit: b.daily_limit ?? 0,
      unit: b.unit || 'times',
      is_active: b.is_active ?? true,
      is_archived: b.is_archived ?? false,
      created_date: b.created_date,
    }))
    const { error } = await supabase.from('bad_habits').upsert(rows, { onConflict: 'id' })
    if (error) throw error
  }

  // Restore bad habit logs
  if (Array.isArray(d.bad_habit_logs) && d.bad_habit_logs.length > 0) {
    const rows = d.bad_habit_logs.map((l) => ({
      user_id: userId,
      bad_habit_id: l.bad_habit_id,
      log_date: l.log_date,
      avoided: Boolean(l.avoided),
      occurrence_count: l.occurrence_count ?? 0,
      notes: l.notes || '',
      bad_habit_title_snapshot: l.bad_habit_title_snapshot,
    }))
    const { error } = await supabase.from('bad_habit_logs').upsert(rows, { onConflict: 'bad_habit_id,log_date' })
    if (error) throw error
  }

  // Mark onboarding completed if habits exist
  if (Array.isArray(d.habits) && d.habits.length > 0) {
    await updateProfile(userId, {
      onboarding_completed: true,
      longest_streak_record: d.profile?.longest_streak_record ?? 0,
    })
  }
}

export async function clearAllPersonalData() {
  const { error } = await supabase.rpc('clear_own_personal_data')
  if (error) throw error
}

export async function deleteUserAccount() {
  const { error } = await supabase.rpc('delete_own_account')
  if (error) throw error
}
