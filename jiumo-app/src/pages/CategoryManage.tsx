import { useEffect, useState } from 'react'
import {
  Button, Modal, Input, Select, Space, Card, Tag, Popconfirm,
  message, Spin, Empty, Tooltip
} from 'antd'
import {
  PlusOutlined, EditOutlined, DeleteOutlined, LockOutlined
} from '@ant-design/icons'
import { useStore } from '../store/useStore'
import type { Category } from '../types/global'

const EMOJI_OPTIONS = ['🍜', '🚗', '🛒', '🏠', '🎮', '💊', '📚', '🎁', '💰', '📦', '☕', '🐱', '💄', '👶', '✈️', '📱', '🎬', '🏥', '💪', '📌']

interface FormData {
  name: string
  icon: string
  parent_id: number | null
}

export default function CategoryManage(): JSX.Element {
  const { categories, loadingCategories, loadCategories, addCategory, updateCategory, deleteCategory } = useStore()
  const [modalOpen, setModalOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [formData, setFormData] = useState<FormData>({ name: '', icon: '📌', parent_id: null })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadCategories()
  }, [loadCategories])

  const openAdd = (parentId: number | null = null) => {
    setEditingCategory(null)
    setFormData({ name: '', icon: '📌', parent_id: parentId })
    setModalOpen(true)
  }

  const openEdit = (cat: Category) => {
    setEditingCategory(cat)
    setFormData({ name: cat.name, icon: cat.icon || '📌', parent_id: cat.parent_id ?? null })
    setModalOpen(true)
  }

  const handleSave = async () => {
    if (!formData.name.trim()) {
      message.warning('请输入分类名称')
      return
    }
    setSaving(true)
    try {
      if (editingCategory) {
        await updateCategory({
          id: editingCategory.id,
          name: formData.name.trim(),
          icon: formData.icon
        })
        message.success('分类已修改')
      } else {
        await addCategory({
          name: formData.name.trim(),
          icon: formData.icon,
          parent_id: formData.parent_id
        })
        message.success('分类已添加')
      }
      setModalOpen(false)
    } catch (e) {
      message.error(String(e))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: number) => {
    try {
      await deleteCategory(id)
      message.success('分类已删除')
    } catch (e) {
      message.error(String(e))
    }
  }

  // 构建分类树（categories 已是树形结构，子分类嵌套在 parent.children 中）
  const parentCategories = categories.filter(c => !c.parent_id)
  const getChildren = (parentId: number) => categories.find(c => c.id === parentId)?.children || []

  return (
    <div style={{ maxWidth: 700, margin: '0 auto' }}>
      {/* 顶部操作栏 */}
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ color: '#888', fontSize: 13 }}>
          🔒 = 预设分类（不可修改）&nbsp;|&nbsp;共 {parentCategories.length} 个大类
        </span>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => openAdd(null)}>
            新增大类
          </Button>
        </Space>
      </div>

      {loadingCategories ? (
        <div style={{ textAlign: 'center', padding: 60 }}><Spin size="large" /></div>
      ) : categories.length === 0 ? (
        <Empty description="暂无分类" />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {parentCategories.map(parent => {
            const children = getChildren(parent.id)
            const userChildren = children.filter(c => !c.is_preset)
            const presetChildren = children.filter(c => c.is_preset)

            return (
              <Card
                key={parent.id}
                size="small"
                title={
                  <Space>
                    <span style={{ fontSize: 18 }}>{parent.icon}</span>
                    <span style={{ fontWeight: 600 }}>{parent.name}</span>
                    <Tag color="orange" style={{ marginLeft: 4 }}>一级</Tag>
                    {parent.is_preset ? (
                      <Tooltip title="预设分类，不可修改">
                        <LockOutlined style={{ color: '#bbb', fontSize: 12 }} />
                      </Tooltip>
                    ) : (
                      <Space size={4}>
                        <Button type="text" size="small" icon={<EditOutlined />}
                          onClick={() => openEdit(parent)} />
                        <Popconfirm title="删除此分类同时会删除其下所有子分类，确定删除？"
                          onConfirm={() => handleDelete(parent.id)}>
                          <Button type="text" size="small" danger icon={<DeleteOutlined />} />
                        </Popconfirm>
                      </Space>
                    )}
                  </Space>
                }
                styles={{ body: { padding: '8px 16px' } }}
              >
                {/* 子分类列表 */}
                {children.length === 0 ? (
                  <div style={{ color: '#bbb', fontSize: 13, padding: '4px 0' }}>暂无子分类</div>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {presetChildren.map(child => (
                      <Tag key={child.id} style={{ padding: '4px 10px', fontSize: 13, borderRadius: 6 }}>
                        {child.name}
                        <Tooltip title="预设分类，不可修改">
                          <LockOutlined style={{ color: '#bbb', fontSize: 10, marginLeft: 4 }} />
                        </Tooltip>
                      </Tag>
                    ))}
                    {userChildren.map(child => (
                      <Tag key={child.id} color="blue" style={{ padding: '4px 10px', fontSize: 13, borderRadius: 6 }}
                        closable={false}
                      >
                        <Space size={2}>
                          <span>{child.icon}</span>
                          <span>{child.name}</span>
                          <Button type="text" size="small" icon={<EditOutlined />}
                            style={{ fontSize: 10, height: 18, padding: '0 2px' }}
                            onClick={() => openEdit(child)} />
                          <Popconfirm title="确定删除此分类？"
                            onConfirm={() => handleDelete(child.id)}>
                            <Button type="text" size="small" danger icon={<DeleteOutlined />}
                              style={{ fontSize: 10, height: 18, padding: '0 2px' }} />
                          </Popconfirm>
                        </Space>
                      </Tag>
                    ))}
                  </div>
                )}
                {/* 在此大类下新增小类 */}
                <div style={{ marginTop: 8 }}>
                  <Button type="dashed" size="small" icon={<PlusOutlined />}
                    onClick={() => openAdd(parent.id)}>
                    新增子分类
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* 新增/编辑弹窗 */}
      <Modal
        title={editingCategory ? '编辑分类' : '新增分类'}
        open={modalOpen}
        onOk={handleSave}
        onCancel={() => setModalOpen(false)}
        confirmLoading={saving}
        okText="保存"
        cancelText="取消"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingTop: 8 }}>
          <div>
            <div style={{ marginBottom: 4, fontWeight: 500 }}>分类名称</div>
            <Input
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              placeholder="如：咖啡、宠物用品"
              maxLength={20}
              onPressEnter={handleSave}
            />
          </div>

          <div>
            <div style={{ marginBottom: 4, fontWeight: 500 }}>图标（选一个 emoji）</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
              {EMOJI_OPTIONS.map(emoji => (
                <span
                  key={emoji}
                  onClick={() => setFormData({ ...formData, icon: emoji })}
                  style={{
                    fontSize: 22,
                    cursor: 'pointer',
                    padding: '2px 4px',
                    borderRadius: 4,
                    background: formData.icon === emoji ? '#fff3cd' : 'transparent',
                    border: formData.icon === emoji ? '2px solid #F59E0B' : '2px solid transparent'
                  }}
                >
                  {emoji}
                </span>
              ))}
            </div>
          </div>

          {/* 编辑时不显示父分类选择 */}
          {!editingCategory && (
            <div>
              <div style={{ marginBottom: 4, fontWeight: 500 }}>所属大类（可选）</div>
              <Select
                allowClear
                placeholder="留空则创建为新大类"
                style={{ width: '100%' }}
                value={formData.parent_id}
                onChange={val => setFormData({ ...formData, parent_id: val ?? null })}
                options={parentCategories.map(p => ({
                  value: p.id,
                  label: `${p.icon} ${p.name}`
                }))}
              />
            </div>
          )}
        </div>
      </Modal>
    </div>
  )
}
