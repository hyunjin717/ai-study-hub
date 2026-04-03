export interface ProgressState {
  completed: string[]
  current: string | null
  quizScores: Record<string, number>
}

const STORAGE_KEY = 'ai-study-hub-progress'

const DEFAULT_STATE: ProgressState = {
  completed: [],
  current: null,
  quizScores: {},
}

function isLocalStorageAvailable(): boolean {
  try {
    const key = '__test__'
    localStorage.setItem(key, '1')
    localStorage.removeItem(key)
    return true
  } catch {
    return false
  }
}

export function loadProgress(): ProgressState {
  if (!isLocalStorageAvailable()) return DEFAULT_STATE
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_STATE
    return JSON.parse(raw) as ProgressState
  } catch {
    return DEFAULT_STATE
  }
}

export function saveProgress(state: ProgressState): void {
  if (!isLocalStorageAvailable()) return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // silently fail in restricted environments
  }
}

export function markCompleted(topicId: string): void {
  const state = loadProgress()
  if (!state.completed.includes(topicId)) {
    state.completed.push(topicId)
  }
  saveProgress(state)
}

export function setCurrent(topicId: string | null): void {
  const state = loadProgress()
  state.current = topicId
  saveProgress(state)
}

export function setQuizScore(topicId: string, score: number): void {
  const state = loadProgress()
  state.quizScores[topicId] = score
  saveProgress(state)
}

export function exportProgress(): string {
  return JSON.stringify(loadProgress(), null, 2)
}

export function importProgress(json: string): boolean {
  try {
    const parsed = JSON.parse(json) as ProgressState
    if (!Array.isArray(parsed.completed)) return false
    saveProgress(parsed)
    return true
  } catch {
    return false
  }
}
