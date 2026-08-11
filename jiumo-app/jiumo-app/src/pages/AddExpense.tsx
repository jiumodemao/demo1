import { useState, useEffect } from 'react'
import {
  Card,
  InputNumber,
  Select,
  DatePicker,
  Input,
  Button,
  message,
  Space
} from 'antd'
import { CheckCircleOutlined } from '@ant-design/icons'
import { useStore } from '../store/useStore'
import type { Category } from '../types/global'
import dayjs from 'dayjs'

export default function AddExpense(): JSX.Element {
  const { categories, loadCategories, addExpense, addingExpense } = useStore()

  const [amount, setAmount] = useState<number | null>(null)
  const [parentCategoryId, setParentCategoryId] = useState<number | null>(null)
  const [categoryId, setCategoryId] = useState<number | null>(null)
  const [date, setDate] = useState<string>(dayjs().format('YYYY-MM-DD'))
  const [note, setNote] = useState('')

  useEffect(() => {
    loadCategories()
  }, [])

  const subCategories = categories.find(c => c.id === parentCategoryId)?.children || []

  const handleSubmit = async (): Promise<void> => {
    if (!amount || amount <= 0) {
      message.warning('请输入金额')
      return
    }
    if (!categoryId) {
      message.warning('请选择分类')
      return
    }
    if (!date) {
      message.warning('请选择日期')
      return
    }

    const record = await addExpense({
      amount,
      categoryId,
      date,
      note: note.trim() || undefined
    })

    if (record) {
      message.success('记账成功！')
      setAmount(null)
      setParentCategoryId(null)
      setCategoryId(null)
      setNote('')
    }
  }

  const handleParentChange = (value: number): void => {
    setParentCategoryId(value)
    setCategoryId(null)
  }

  return (
    <Card style={{ maxWidth: 500, margin: '0 auto' }}>
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        {/* 金额 */}
        <div>
          <div style={{ marginBottom: 8, fontWeight: 500, color: '#555' }}>💰 金额（元）</div>
          <InputNumber
            style={{ width: '100%' }}
            size="large"
            placeholder="0.00"
            min={0.01}
            max={999999.99}
            precision={2}
            value={amount}
            onChange={setAmount}
            suffix="CNY"
          />
        </div>

        {/* 分类 */}
        <div>
          <div style={{ marginBottom: 8, fontWeight: 500, color: '#555' }}>📂 分类</div>
          <Select
            style={{ width: '100%', marginBottom: 12 }}
            size="large"
            placeholder="选择一级分类"
            value={parentCategoryId}
            onChange={handleParentChange}
            options={categories.map(c => ({
              value: c.id,
              label: `${c.icon} ${c.name}`
            }))}
          />
          <Select
            style={{ width: '100%' }}
            size="large"
            placeholder="选择二级分类"
            value={categoryId}
            onChange={setCategoryId}
            disabled={!parentCategoryId}
            options={subCategories.map((c: Category) => ({
              value: c.id,
              label: c.name
            }))}
          />
        </div>

        {/* 日期 */}
        <div>
          <div style={{ marginBottom: 8, fontWeight: 500, color: '#555' }}>📅 日期</div>
          <DatePicker
            style={{ width: '100%' }}
            size="large"
            value={date ? dayjs(date) : null}
            onChange={(d) => setDate(d ? d.format('YYYY-MM-DD') : '')}
            format="YYYY-MM-DD"
          />
        </div>

        {/* 备注 */}
        <div>
          <div style={{ marginBottom: 8, fontWeight: 500, color: '#555' }}>📝 备注（选填）</div>
          <Input.TextArea
            size="large"
            placeholder="例如：和同事AA午餐"
            maxLength={200}
            rows={2}
            value={note}
            onChange={e => setNote(e.target.value)}
            showCount
          />
        </div>

        {/* 提交 */}
        <Button
          type="primary"
          size="large"
          block
          icon={<CheckCircleOutlined />}
          onClick={handleSubmit}
          loading={addingExpense}
        >
          记一笔
        </Button>
      </Space>
    </Card>
  )
}
