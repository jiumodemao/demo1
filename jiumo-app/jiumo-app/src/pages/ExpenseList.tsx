import { useEffect, useState } from 'react'
import {
  Card,
  Table,
  Select,
  DatePicker,
  Space,
  Empty,
  Typography
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useStore } from '../store/useStore'
import type { ExpenseRecord } from '../types/global'
import dayjs from 'dayjs'

const { Text } = Typography
const { RangePicker } = DatePicker

export default function ExpenseList(): JSX.Element {
  const { expenses, loadExpenses, loadingExpenses, categories, loadCategories } = useStore()

  const [filterCategory, setFilterCategory] = useState<number | undefined>(undefined)
  const [dateRange, setDateRange] = useState<[string, string] | undefined>(undefined)

  useEffect(() => {
    loadCategories()
    loadExpenses()
  }, [])

  const handleFilter = (): void => {
    loadExpenses({
      startDate: dateRange?.[0],
      endDate: dateRange?.[1],
      categoryId: filterCategory
    })
  }

  const totalAmount = expenses.reduce((sum, e) => sum + e.amount, 0)

  const columns: ColumnsType<ExpenseRecord> = [
    {
      title: '日期',
      dataIndex: 'date',
      key: 'date',
      width: 120,
      render: (date: string) => <Text>{dayjs(date).format('MM/DD')}</Text>,
      sorter: (a, b) => a.date.localeCompare(b.date)
    },
    {
      title: '分类',
      dataIndex: 'category_name',
      key: 'category',
      width: 180,
      render: (name: string, record: ExpenseRecord) => (
        <Space size={4}>
          <span>{record.category_icon}</span>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {record.parent_category_name}
          </Text>
          <Text>{name}</Text>
        </Space>
      )
    },
    {
      title: '金额',
      dataIndex: 'amount',
      key: 'amount',
      width: 120,
      align: 'right',
      render: (amount: number) => (
        <Text strong style={{ color: '#F97316', fontSize: 16 }}>
          ¥{amount.toFixed(2)}
        </Text>
      ),
      sorter: (a, b) => a.amount - b.amount
    },
    {
      title: '备注',
      dataIndex: 'note',
      key: 'note',
      ellipsis: true,
      render: (note: string) => (
        note ? <Text type="secondary">{note}</Text> : <Text type="secondary">-</Text>
      )
    }
  ]

  return (
    <div>
      {/* 筛选栏 */}
      <Card size="small" style={{ marginBottom: 16 }}>
        <Space wrap>
          <Select
            style={{ width: 160 }}
            placeholder="全部分类"
            allowClear
            value={filterCategory}
            onChange={(val) => {
              setFilterCategory(val)
              setTimeout(() => handleFilter(), 0)
            }}
            options={categories.map(c => ({
              value: c.id,
              label: `${c.icon} ${c.name}`
            }))}
          />
          <RangePicker
            onChange={(dates) => {
              if (dates && dates[0] && dates[1]) {
                setDateRange([
                  dates[0].format('YYYY-MM-DD'),
                  dates[1].format('YYYY-MM-DD')
                ])
              } else {
                setDateRange(undefined)
              }
              setTimeout(() => handleFilter(), 0)
            }}
            format="YYYY-MM-DD"
            placeholder={['开始日期', '结束日期']}
          />
        </Space>
        <div style={{ marginTop: 12 }}>
          <Text type="secondary">
            共 {expenses.length} 笔记录，合计{' '}
            <Text strong style={{ color: '#F97316', fontSize: 16 }}>
              ¥{totalAmount.toFixed(2)}
            </Text>
          </Text>
        </div>
      </Card>

      {/* 账单列表 */}
      <Card>
        {expenses.length === 0 ? (
          <Empty description="还没有账单记录，快去记一笔吧 📝" />
        ) : (
          <Table
            columns={columns}
            dataSource={expenses}
            rowKey="id"
            loading={loadingExpenses}
            size="middle"
            pagination={{
              pageSize: 20,
              showSizeChanger: false,
              showTotal: (total) => `共 ${total} 条`
            }}
            summary={() => (
              <Table.Summary.Row>
                <Table.Summary.Cell index={0} colSpan={2}>
                  <Text strong>合计</Text>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={1} align="right">
                  <Text strong style={{ color: '#F97316', fontSize: 16 }}>
                    ¥{totalAmount.toFixed(2)}
                  </Text>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={2} />
              </Table.Summary.Row>
            )}
          />
        )}
      </Card>
    </div>
  )
}
