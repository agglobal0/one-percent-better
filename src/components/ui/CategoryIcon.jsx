import React from 'react'
import {
  Dumbbell,
  BookOpen,
  Code2,
  Brain,
  ShieldCheck,
  Heart,
  Layers,
  Sparkles,
  Target,
  Flame,
} from 'lucide-react'

const ICON_MAP = {
  Dumbbell,
  BookOpen,
  Code2,
  Brain,
  ShieldCheck,
  Heart,
  Layers,
  Sparkles,
  Target,
  Flame,
}

export function CategoryIcon({ name = 'Layers', className = 'w-4 h-4', style }) {
  const Icon = ICON_MAP[name] || Layers
  return <Icon className={className} style={style} />
}
