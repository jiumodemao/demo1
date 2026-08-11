// 分类类型
export interface Category {
  id: number
  name: string
  icon: string
  parent_id: number | null
  sort_order: number
  is_preset: boolean
  children?: Category[]
}

// 支出记录类型
export interface ExpenseRecord {
  id: number
  amount: number
  category_id: number
  date: string
  note: string
  created_at: string
  category_name?: string
  parent_category_name?: string
  category_icon?: string
}
