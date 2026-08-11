import { Layout, Tabs } from 'antd'
import { PlusCircleOutlined, UnorderedListOutlined, AppstoreOutlined, ExperimentOutlined } from '@ant-design/icons'
import AddExpense from './pages/AddExpense'
import ExpenseList from './pages/ExpenseList'
import CategoryManage from './pages/CategoryManage'
import SnakeGame from './pages/SnakeGame'

const { Header, Content } = Layout

const tabItems = [
  {
    key: 'add',
    label: (
      <span>
        <PlusCircleOutlined />
        记一笔
      </span>
    ),
    children: <AddExpense />
  },
  {
    key: 'list',
    label: (
      <span>
        <UnorderedListOutlined />
        账单
      </span>
    ),
    children: <ExpenseList />
  },
  {
    key: 'categories',
    label: (
      <span>
        <AppstoreOutlined />
        分类管理
      </span>
    ),
    children: <CategoryManage />
  },
  {
    key: 'snake',
    label: (
      <span>
        <ExperimentOutlined />
        贪吃蛇
      </span>
    ),
    children: <SnakeGame />
  }
]

export default function App(): JSX.Element {
  return (
    <Layout style={{ height: '100vh' }}>
      <Header
        style={{
          background: 'linear-gradient(135deg, #F59E0B 0%, #F97316 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: 56
        }}
      >
        <h1 style={{ color: '#fff', margin: 0, fontSize: 20, fontWeight: 600 }}>
          📒 九末记账
        </h1>
      </Header>
      <Content style={{ padding: '16px 24px', overflow: 'auto', background: '#f5f5f5' }}>
        <Tabs
          defaultActiveKey="add"
          items={tabItems}
          size="large"
          centered
          style={{ maxWidth: 800, margin: '0 auto' }}
        />
      </Content>
    </Layout>
  )
}
