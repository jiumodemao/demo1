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
  // 分类管理
  addCategory: (data: {
    name: string
    icon?: string
    parent_id?: number | null
  }) => Promise<Category | null>
  updateCategory: (data: {
    id: number
    name: string
    icon?: string
  }) => Promise<Category | null>
  deleteCategory: (id: number) => Promise<boolean>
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
  },

  // 添加分类
  addCategory: async (data) => {
    try {
      const category = await invoke<Category>('add_category', { data })
      await useStore.getState().loadCategories()
      return category
    } catch (e) {
      throw e
    }
  },

  // 修改分类
  updateCategory: async (data) => {
    try {
      const category = await invoke<Category>('update_category', { data })
      await useStore.getState().loadCategories()
      return category
    } catch (e) {
      throw e
    }
  },

  // 删除分类
  deleteCategory: async (id) => {
    try {
      await invoke('delete_category', { id })
      await useStore.getState().loadCategories()
      return true
    } catch (e) {
      throw e
    }
  }
}))
