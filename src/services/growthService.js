import { supabase } from '../lib/supabase'
import { getTodayKey } from '../utils/dateUtils'

// --- Daily Priorities (Most Important Task) ---
export async function fetchDailyPriorities(userId) {
  const { data, error } = await supabase
    .from('daily_priorities')
    .select('*')
    .eq('user_id', userId)
    .order('priority_date', { ascending: false })

  if (error) throw error
  return data || []
}

export async function upsertDailyPriority(userId, dateKey, title, isCompleted = false) {
  const { data, error } = await supabase
    .from('daily_priorities')
    .upsert(
      {
        user_id: userId,
        priority_date: dateKey,
        title: title.trim(),
        is_completed: Boolean(isCompleted),
      },
      { onConflict: 'user_id,priority_date' }
    )
    .select()
    .single()

  if (error) throw error
  return data
}

export async function deleteDailyPriority(userId, dateKey) {
  const { error } = await supabase
    .from('daily_priorities')
    .delete()
    .eq('user_id', userId)
    .eq('priority_date', dateKey)

  if (error) throw error
}

// --- Goals ---
export async function fetchGoals(userId) {
  const { data, error } = await supabase
    .from('goals')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data || []
}

export async function createGoal(userId, payload) {
  const progress = Math.min(100, Math.max(0, Number(payload.progress ?? 0)))
  const status = progress === 100 ? 'completed' : payload.status || 'in_progress'

  const { data, error } = await supabase
    .from('goals')
    .insert({
      user_id: userId,
      category_id: payload.category_id || null,
      category_name: payload.category_name || 'Personal Discipline',
      title: payload.title.trim(),
      description: (payload.description || '').trim(),
      timeframe: payload.timeframe || 'weekly',
      start_date: payload.start_date || getTodayKey(),
      target_date: payload.target_date || null,
      status,
      progress,
      completed_at: status === 'completed' ? new Date().toISOString() : null,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateGoal(goalId, userId, payload) {
  const progress =
    payload.progress !== undefined ? Math.min(100, Math.max(0, Number(payload.progress))) : undefined
  let status = payload.status
  if (progress === 100 && status !== 'completed') status = 'completed'
  if (status === 'completed' && progress === undefined) {
    payload.progress = 100
  }

  const updateData = {
    ...payload,
    ...(payload.title !== undefined ? { title: payload.title.trim() } : {}),
    ...(payload.description !== undefined ? { description: payload.description.trim() } : {}),
    ...(status !== undefined ? { status } : {}),
    ...(status === 'completed' ? { completed_at: new Date().toISOString(), progress: 100 } : {}),
    ...(status && status !== 'completed' ? { completed_at: null } : {}),
  }

  const { data, error } = await supabase
    .from('goals')
    .update(updateData)
    .eq('id', goalId)
    .eq('user_id', userId)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function deleteGoal(goalId, userId) {
  const { error } = await supabase
    .from('goals')
    .delete()
    .eq('id', goalId)
    .eq('user_id', userId)

  if (error) throw error
}

// --- Journal Entries ---
export async function fetchJournalEntries(userId) {
  const { data, error } = await supabase
    .from('journal_entries')
    .select('*')
    .eq('user_id', userId)
    .order('entry_date', { ascending: false })

  if (error) throw error
  return data || []
}

export async function upsertJournalEntry(userId, payload) {
  const { data, error } = await supabase
    .from('journal_entries')
    .upsert(
      {
        user_id: userId,
        entry_date: payload.entry_date,
        biggest_achievement: (payload.biggest_achievement || '').trim(),
        learned_today: (payload.learned_today || '').trim(),
        improve_tomorrow: (payload.improve_tomorrow || '').trim(),
        grateful_for: (payload.grateful_for || '').trim(),
        biggest_challenge: (payload.biggest_challenge || '').trim(),
        freeform_notes: (payload.freeform_notes || '').trim(),
        mood_rating: payload.mood_rating ? Number(payload.mood_rating) : null,
      },
      { onConflict: 'user_id,entry_date' }
    )
    .select()
    .single()

  if (error) throw error
  return data
}

export async function deleteJournalEntry(entryId, userId) {
  const { error } = await supabase
    .from('journal_entries')
    .delete()
    .eq('id', entryId)
    .eq('user_id', userId)

  if (error) throw error
}

// --- Focus Sessions ---
export async function fetchFocusSessions(userId) {
  const { data, error } = await supabase
    .from('focus_sessions')
    .select('*')
    .eq('user_id', userId)
    .order('completed_at', { ascending: false })

  if (error) throw error
  return data || []
}

export async function createFocusSession(userId, payload) {
  const { data, error } = await supabase
    .from('focus_sessions')
    .insert({
      user_id: userId,
      session_date: payload.session_date || getTodayKey(),
      session_type: payload.session_type || 'focus',
      preset_name: payload.preset_name || '25m Focus',
      planned_minutes: Number(payload.planned_minutes),
      actual_minutes: Number(payload.actual_minutes),
      label: (payload.label || '').trim(),
      completed_at: new Date().toISOString(),
    })
    .select()
    .single()

  if (error) throw error
  return data
}

// --- Bad Habits & Logs ---
export async function fetchBadHabits(userId) {
  const { data, error } = await supabase
    .from('bad_habits')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })

  if (error) throw error
  return data || []
}

export async function createBadHabit(userId, payload) {
  const { data, error } = await supabase
    .from('bad_habits')
    .insert({
      user_id: userId,
      title: payload.title.trim(),
      description: (payload.description || '').trim(),
      daily_limit: Number(payload.daily_limit ?? 0),
      unit: (payload.unit || 'times').trim(),
      is_active: true,
      is_archived: false,
      created_date: getTodayKey(),
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateBadHabit(id, userId, payload) {
  const { data, error } = await supabase
    .from('bad_habits')
    .update({
      title: payload.title?.trim(),
      description: payload.description?.trim(),
      daily_limit: payload.daily_limit !== undefined ? Number(payload.daily_limit) : undefined,
      unit: payload.unit?.trim(),
      is_active: payload.is_active,
    })
    .eq('id', id)
    .eq('user_id', userId)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function archiveBadHabit(id, userId) {
  const { data, error } = await supabase
    .from('bad_habits')
    .update({ is_archived: true, is_active: false })
    .eq('id', id)
    .eq('user_id', userId)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function fetchBadHabitLogs(userId) {
  const { data, error } = await supabase
    .from('bad_habit_logs')
    .select('*')
    .eq('user_id', userId)
    .order('log_date', { ascending: false })

  if (error) throw error
  return data || []
}

export async function upsertBadHabitLog(userId, payload) {
  const { data, error } = await supabase
    .from('bad_habit_logs')
    .upsert(
      {
        user_id: userId,
        bad_habit_id: payload.bad_habit_id,
        log_date: payload.log_date,
        avoided: Boolean(payload.avoided),
        occurrence_count: Math.max(0, Number(payload.occurrence_count ?? 0)),
        notes: (payload.notes || '').trim(),
        bad_habit_title_snapshot: payload.bad_habit_title_snapshot,
      },
      { onConflict: 'bad_habit_id,log_date' }
    )
    .select()
    .single()

  if (error) throw error
  return data
}
