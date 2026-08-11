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

  // 添加分类（直接更新本地状态，避免全量刷新闪烁）
  addCategory: async (data) => {
    const category = await invoke<Category>('add_category', { data })
    set(state => {
      // 如果新增的是子分类，将其插入到对应父分类的 children 中
      if (category.parent_id) {
        const updated = state.categories.map(c => {
          if (c.id === category.parent_id) {
            return { ...c, children: [...(c.children || []), category] }
          }
          return c
        })
        return { categories: updated }
      }
      // 新增大类，直接加到列表末尾
      return { categories: [...state.categories, { ...category, children: [] }] }
    })
    return category
  },

  // 修改分类
  updateCategory: async (data) => {
    const category = await invoke<Category>('update_category', { data })
    set(state => {
      const updateInTree = (list: Category[]): Category[] => list.map(c => {
        if (c.id === category.id) return { ...c, ...category, children: c.children }
        if (c.children) return { ...c, children: updateInTree(c.children) }
        return c
      })
      return { categories: updateInTree(state.categories) }
    })
    return category
  },

  // 删除分类
  deleteCategory: async (id) => {
    await invoke('delete_category', { id })
    set(state => {
      // 先从顶层移除
      const filtered = state.categories.filter(c => c.id !== id)
      // 再从所有父分类的 children 中移除
      return {
        categories: filtered.map(c => ({
          ...c,
          children: c.children?.filter(child => child.id !== id)
        }))
      }
    })
    return true
  }
}))
