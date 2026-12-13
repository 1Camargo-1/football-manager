'use client'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Manager, Club, Season, Tactics, GameNotification } from '@/types/game'

interface GameStore {
  // Player's game state
  managerId: string | null
  manager: Manager | null
  clubId: number | null
  club: Club | null
  currentDate: string
  season: Season | null
  activeTactics: Tactics | null

  // Notifications
  notifications: GameNotification[]
  unreadCount: number

  // UI State
  isSimulating: boolean
  simulationProgress: number

  // Actions
  setManager: (manager: Manager) => void
  setClub: (club: Club) => void
  setSeason: (season: Season) => void
  setActiveTactics: (tactics: Tactics) => void
  advanceDate: (days: number) => void
  addNotification: (notif: Omit<GameNotification, 'id' | 'timestamp' | 'read'>) => void
  markNotificationsRead: () => void
  setSimulating: (simulating: boolean, progress?: number) => void
  reset: () => void
}

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      managerId: null,
      manager: null,
      clubId: null,
      club: null,
      currentDate: new Date().toISOString().split('T')[0],
      season: null,
      activeTactics: null,
      notifications: [],
      unreadCount: 0,
      isSimulating: false,
      simulationProgress: 0,

      setManager: (manager) => set({ manager, managerId: manager.id }),
      setClub: (club) => set({ club, clubId: club.id }),
      setSeason: (season) => set({ season, currentDate: season.current_game_date }),
      setActiveTactics: (tactics) => set({ activeTactics: tactics }),

      advanceDate: (days) => {
        const { currentDate } = get()
        const d = new Date(currentDate)
        d.setDate(d.getDate() + days)
        set({ currentDate: d.toISOString().split('T')[0] })
      },

      addNotification: (notif) => {
        const notification: GameNotification = {
          ...notif,
          id: Math.random().toString(36).slice(2),
          timestamp: new Date().toISOString(),
          read: false,
        }
        set(state => ({
          notifications: [notification, ...state.notifications].slice(0, 50),
          unreadCount: state.unreadCount + 1,
        }))
      },

      markNotificationsRead: () =>
        set(state => ({
          notifications: state.notifications.map(n => ({ ...n, read: true })),
          unreadCount: 0,
        })),

      setSimulating: (isSimulating, simulationProgress = 0) =>
        set({ isSimulating, simulationProgress }),

      reset: () => set({
        managerId: null, manager: null, clubId: null, club: null,
        currentDate: new Date().toISOString().split('T')[0],
        season: null, activeTactics: null, notifications: [], unreadCount: 0,
      }),
    }),
    {
      name: 'fm-game-state',
      partialize: (state) => ({
        managerId: state.managerId,
        clubId: state.clubId,
        currentDate: state.currentDate,
      }),
    }
  )
)
