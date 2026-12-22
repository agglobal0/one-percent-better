import { supabase } from '../lib/supabase'
import { addDays, getTodayKey } from '../utils/dateUtils'

function slugify(text) {
  return (
    text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `cat-${Date.now()}`
  )
}

export async function fetchCategories(userId) {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('user_id', userId)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true })

  if (error) throw error
  return data || []
}

export async function createCategory(userId, payload) {
  const baseSlug = slugify(payload.name)
  const slug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`
  const { data, error } = await supabase
    .from('categories')
    .insert({
      user_id: userId,
      name: payload.name.trim(),
      slug: payload.slug || slug,
      color: payload.color || '#22C55E',
      icon: payload.icon || 'Layers',
      sort_order: payload.sort_order ?? 99,
      is_default: Boolean(payload.is_default),
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateCategory(categoryId, userId, payload) {
  const { data, error } = await supabase
    .from('categories')
    .update({
      name: payload.name.trim(),
      color: payload.color,
      icon: payload.icon,
      sort_order: payload.sort_order,
    })
    .eq('id', categoryId)
    .eq('user_id', userId)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function deleteCategory(categoryId, userId) {
  const { error } = await supabase
    .from('categories')
    .delete()
    .eq('id', categoryId)
    .eq('user_id', userId)

  if (error) throw error
}

export async function fetchHabits(userId) {
  const { data, error } = await supabase
    .from('habits')
    .select('*')
    .eq('user_id', userId)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true })

  if (error) throw error
  return data || []
}

export async function createHabit(userId, payload) {
  const todayKey = getTodayKey()
  const { data, error } = await supabase
    .from('habits')
    .insert({
      user_id: userId,
      category_id: payload.category_id || null,
      title: payload.title.trim(),
      description: (payload.description || '').trim(),
      frequency_type: payload.frequency_type || 'daily',
      weekdays: Array.isArray(payload.weekdays) && payload.weekdays.length > 0
        ? payload.weekdays
        : [0, 1, 2, 3, 4, 5, 6],
      target_value: payload.target_value !== '' && payload.target_value != null
        ? Number(payload.target_value)
        : null,
      target_unit: (payload.target_unit || '').trim(),
      sort_order: payload.sort_order ?? 0,
      is_active: payload.is_active !== undefined ? Boolean(payload.is_active) : true,
      is_archived: false,
      created_date: payload.created_date || todayKey,
      active_periods: payload.active_periods || [{ start: todayKey, end: null }],
      reminder_enabled: Boolean(payload.reminder_enabled),
      reminder_time: payload.reminder_enabled ? payload.reminder_time || '09:00' : null,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

function updateActivePeriods(currentPeriods, wasActive, willBeActive, todayKey) {
  const periods = Array.isArray(currentPeriods) ? [...currentPeriods.map((p) => ({ ...p }))] : []
  if (wasActive === willBeActive) return periods

  if (!willBeActive && periods.length > 0) {
    const last = periods[periods.length - 1]
    if (!last.end) {
      // Close the active period cleanly; if started today, close at yesterday so today isn't counted
      last.end = last.start === todayKey ? addDays(todayKey, -1) : addDays(todayKey, -1)
    }
  } else if (willBeActive) {
    const last = periods[periods.length - 1]
    if (!last || last.end) {
      periods.push({ start: todayKey, end: null })
    }
  }
  return periods
}

export async function updateHabit(habitId, userId, payload, currentHabit) {
  const todayKey = getTodayKey()
  const nextActive = payload.is_active !== undefined ? Boolean(payload.is_active) : currentHabit?.is_active ?? true
  const nextPeriods = currentHabit
    ? updateActivePeriods(currentHabit.active_periods, currentHabit.is_active, nextActive, todayKey)
    : undefined

  const updateFields = {
    category_id: payload.category_id !== undefined ? payload.category_id || null : currentHabit?.category_id,
    title: payload.title !== undefined ? payload.title.trim() : currentHabit?.title,
    description: payload.description !== undefined ? payload.description.trim() : currentHabit?.description,
    frequency_type: payload.frequency_type ?? currentHabit?.frequency_type,
    weekdays: payload.weekdays ?? currentHabit?.weekdays,
    target_value:
      payload.target_value !== undefined
        ? payload.target_value !== '' && payload.target_value != null
          ? Number(payload.target_value)
          : null
        : currentHabit?.target_value,
    target_unit: payload.target_unit !== undefined ? payload.target_unit.trim() : currentHabit?.target_unit,
    sort_order: payload.sort_order ?? currentHabit?.sort_order,
    is_active: nextActive,
    reminder_enabled: payload.reminder_enabled !== undefined ? Boolean(payload.reminder_enabled) : currentHabit?.reminder_enabled,
    reminder_time:
      payload.reminder_enabled === false
        ? null
        : payload.reminder_time !== undefined
        ? payload.reminder_time
        : currentHabit?.reminder_time,
  }

  if (nextPeriods !== undefined) {
    updateFields.active_periods = nextPeriods
  }

  const { data, error } = await supabase
    .from('habits')
    .update(updateFields)
    .eq('id', habitId)
    .eq('user_id', userId)
    .select()
    .single()

  if (error) throw error
  return data
}

/**
 * Soft-deletes (archives) a habit so historical completion records & analytics are preserved.
 */
export async function archiveHabit(habitId, userId, currentHabit, completedToday = false) {
  const todayKey = getTodayKey()
  const periods = Array.isArray(currentHabit?.active_periods)
    ? currentHabit.active_periods.map((p) => ({ ...p }))
    : [{ start: currentHabit?.created_date || todayKey, end: null }]

  const last = periods[periods.length - 1]
  if (last && !last.end) {
    last.end = completedToday ? todayKey : addDays(todayKey, -1)
  }

  const { data, error } = await supabase
    .from('habits')
    .update({
      is_archived: true,
      is_active: false,
      archived_at: new Date().toISOString(),
      active_periods: periods,
    })
    .eq('id', habitId)
    .eq('user_id', userId)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function reorderHabits(userId, orderedHabits) {
  const updates = orderedHabits.map((habit, index) =>
    supabase
      .from('habits')
      .update({ sort_order: index })
      .eq('id', habit.id)
      .eq('user_id', userId)
  )
  const results = await Promise.all(updates)
  const failed = results.find((r) => r.error)
  if (failed?.error) throw failed.error
}

export async function fetchHabitCompletions(userId) {
  const { data, error } = await supabase
    .from('habit_completions')
    .select('*')
    .eq('user_id', userId)
    .order('completion_date', { ascending: false })

  if (error) throw error
  return data || []
}

export async function setHabitCompletion(userId, habit, categoryName, dateKey, shouldComplete) {
  if (shouldComplete) {
    const targetSnapshot =
      habit.target_value != null && habit.target_unit
        ? `${habit.target_value} ${habit.target_unit}`
        : habit.target_value != null
        ? `${habit.target_value}`
        : ''

    const { data, error } = await supabase
      .from('habit_completions')
      .upsert(
        {
          user_id: userId,
          habit_id: habit.id,
          completion_date: dateKey,
          completed: true,
          completed_value: habit.target_value ?? null,
          habit_title_snapshot: habit.title,
          category_name_snapshot: categoryName || 'Uncategorized',
          target_snapshot: targetSnapshot,
          completed_at: new Date().toISOString(),
        },
        { onConflict: 'habit_id,completion_date' }
      )
      .select()
      .single()

    if (error) throw error
    return data
  } else {
    const { error } = await supabase
      .from('habit_completions')
      .delete()
      .eq('user_id', userId)
      .eq('habit_id', habit.id)
      .eq('completion_date', dateKey)

    if (error) throw error
    return null
  }
}

export async function seedOnboardingData(userId, categoriesToCreate, habitsByCategorySlug) {
  const todayKey = getTodayKey()

  // Insert selected categories
  const categoryRows = categoriesToCreate.map((cat, index) => ({
    user_id: userId,
    name: cat.name,
    slug: cat.slug,
    color: cat.color,
    icon: cat.icon,
    sort_order: index + 1,
    is_default: true,
  }))

  let insertedCategories = []
  if (categoryRows.length > 0) {
    const { data: catData, error: catErr } = await supabase
      .from('categories')
      .upsert(categoryRows, { onConflict: 'user_id,slug' })
      .select()

    if (catErr) throw catErr
    insertedCategories = catData || []
  }

  const slugToId = new Map(insertedCategories.map((c) => [c.slug, c.id]))

  const habitRows = []
  let sortIdx = 0
  for (const cat of categoriesToCreate) {
    const selectedHabits = habitsByCategorySlug[cat.slug] || []
    const catId = slugToId.get(cat.slug) || null
    for (const h of selectedHabits) {
      habitRows.push({
        user_id: userId,
        category_id: catId,
        title: h.title,
        description: h.description || '',
        frequency_type: 'daily',
        weekdays: [0, 1, 2, 3, 4, 5, 6],
        target_value: h.target_value ?? null,
        target_unit: h.target_unit || '',
        sort_order: sortIdx++,
        is_active: true,
        is_archived: false,
        created_date: todayKey,
        active_periods: [{ start: todayKey, end: null }],
        reminder_enabled: false,
      })
    }
  }

  let insertedHabits = []
  if (habitRows.length > 0) {
    const { data: hData, error: hErr } = await supabase
      .from('habits')
      .insert(habitRows)
      .select()

    if (hErr) throw hErr
    insertedHabits = hData || []
  }

  return { categories: insertedCategories, habits: insertedHabits }
}
