import { create } from 'zustand'
import { invoke } from '@tauri-apps/api/core'
import type { Category, ExpenseRecord } from '../types/global'

interface AppState {
  // 分类数据
  categories: Category[]
  loadingCategories: boolean
  loadCategories: () => Promise<void>

  // 支出记录
  expenses: ExpenseRecord[]
  loadingExpenses: boolean
  loadExpenses: (filters?: {
    startDate?: string
    endDate?: string
    categoryId?: number
  }) => Promise<void>

  // 添加支出
  addingExpense: boolean
  addExpense: (data: {
    amount: number
    categoryId: number
    date: string
    note?: string
  }) => Promise<ExpenseRecord | null>
}

export const useStore = create<AppState>((set) => ({
  // 分类
  categories: [],
  loadingCategories: false,
  loadCategories: async () => {
    set({ loadingCategories: true })
    try {
      const categories = await invoke<Category[]>('get_categories')
      set({ categories })
    } finally {
      set({ loadingCategories: false })
    }
  },

  // 支出记录
  expenses: [],
  loadingExpenses: false,
  loadExpenses: async (filters) => {
    set({ loadingExpenses: true })
    try {
      const expenses = await invoke<ExpenseRecord[]>('get_expenses', { filters })
      set({ expenses })
    } finally {
      set({ loadingExpenses: false })
    }
  },

  // 添加支出
  addingExpense: false,
  addExpense: async (data) => {
    set({ addingExpense: true })
    try {
      const record = await invoke<ExpenseRecord>('add_expense', { data })
      await useStore.getState().loadExpenses()
      return record
    } finally {
      set({ addingExpense: false })
    }
  }
}))
