import { useEffect, useRef, useState, useCallback } from 'react'
import { Button, Card, Space, Tag } from 'antd'
import { PlayCircleOutlined, PauseCircleOutlined, ReloadOutlined } from '@ant-design/icons'

// ==================== 游戏常量 ====================

const GRID = 20          // 每格像素
const COLS = 20          // 列数
const ROWS = 20          // 行数
const CANVAS_W = COLS * GRID
const CANVAS_H = ROWS * GRID
const INITIAL_SPEED = 130  // 初始速度（ms/帧），越小越快

// 颜色主题（匹配 APP 橙色主色调）
const COLORS = {
  bg: '#1a1a2e',
  grid: '#16213e',
  snake: '#F59E0B',
  snakeHead: '#F97316',
  food: '#EF4444',
  text: '#ffffff',
}

// 方向向量
const DIR = {
  UP:    { x: 0,  y: -1 },
  DOWN:  { x: 0,  y: 1 },
  LEFT:  { x: -1, y: 0 },
  RIGHT: { x: 1,  y: 0 },
}

type Point = { x: number; y: number }
type GameState = 'IDLE' | 'RUNNING' | 'PAUSED' | 'GAME_OVER'

// ==================== 组件 ====================

export default function SnakeGame(): JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [gameState, setGameState] = useState<GameState>('IDLE')
  const [score, setScore] = useState(0)
  const [highScore, setHighScore] = useState(() => {
    const saved = localStorage.getItem('snake-high-score')
    return saved ? parseInt(saved, 10) : 0
  })

  // 用 ref 保存可变状态，避免 useEffect 重新订阅
  const snakeRef = useRef<Point[]>([])
  const foodRef = useRef<Point>({ x: 10, y: 10 })
  const dirRef     = useRef(DIR.RIGHT)
  const nextDirRef  = useRef(DIR.RIGHT)
  const timerRef    = useRef<ReturnType<typeof setInterval> | null>(null)
  const scoreRef    = useRef(0)
  const stateRef    = useRef<GameState>('IDLE')
  const speedRef    = useRef(INITIAL_SPEED)

  // ==================== 工具函数 ====================

  const randomFood = useCallback((snake: Point[]): Point => {
    const occupied = new Set(snake.map(p => `${p.x},${p.y}`))
    const free: Point[] = []
    for (let x = 0; x < COLS; x++) {
      for (let y = 0; y < ROWS; y++) {
        if (!occupied.has(`${x},${y}`)) free.push({ x, y })
      }
    }
    return free.length > 0 ? free[Math.floor(Math.random() * free.length)] : { x: 0, y: 0 }
  }, [])

  // ==================== 绘制 ====================

  const draw = useCallback(() => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return

    const snake = snakeRef.current
    const food = foodRef.current

    // 背景
    ctx.fillStyle = COLORS.bg
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)

    // 网格线
    ctx.strokeStyle = COLORS.grid
    ctx.lineWidth = 0.5
    for (let x = 0; x <= COLS; x++) {
      ctx.beginPath(); ctx.moveTo(x * GRID, 0); ctx.lineTo(x * GRID, CANVAS_H); ctx.stroke()
    }
    for (let y = 0; y <= ROWS; y++) {
      ctx.beginPath(); ctx.moveTo(0, y * GRID); ctx.lineTo(CANVAS_W, y * GRID); ctx.stroke()
    }

    // 食物（跳动的小圆点）
    ctx.fillStyle = COLORS.food
    ctx.beginPath()
    ctx.arc(food.x * GRID + GRID / 2, food.y * GRID + GRID / 2, GRID / 2 - 2, 0, Math.PI * 2)
    ctx.fill()

    // 蛇身
    snake.forEach((seg, i) => {
      const isHead = i === 0
      ctx.fillStyle = isHead ? COLORS.snakeHead : COLORS.snake
      const pad = 1
      const r = 4
      const x = seg.x * GRID + pad
      const y = seg.y * GRID + pad
      const w = GRID - pad * 2
      const h = GRID - pad * 2
      ctx.beginPath()
      ctx.moveTo(x + r, y)
      ctx.lineTo(x + w - r, y)
      ctx.quadraticCurveTo(x + w, y, x + w, y + r)
      ctx.lineTo(x + w, y + h - r)
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
      ctx.lineTo(x + r, y + h)
      ctx.quadraticCurveTo(x, y + h, x, y + h - r)
      ctx.lineTo(x, y + r)
      ctx.quadraticCurveTo(x, y, x + r, y)
      ctx.closePath()
      ctx.fill()

      // 蛇头画个小眼睛
      if (isHead) {
        ctx.fillStyle = '#fff'
        const d = DIR.RIGHT
        let ex1, ey1, ex2, ey2
        if (dirRef.current === DIR.RIGHT || dirRef.current === DIR.LEFT) {
          ex1 = seg.x * GRID + GRID - 6; ey1 = seg.y * GRID + 6
          ex2 = seg.x * GRID + GRID - 6; ey2 = seg.y * GRID + GRID - 6
        } else {
          ex1 = seg.x * GRID + 6; ey1 = seg.y * GRID + GRID - 6
          ex2 = seg.x * GRID + GRID - 6; ey2 = seg.y * GRID + GRID - 6
        }
        ctx.beginPath(); ctx.arc(ex1, ey1, 2, 0, Math.PI * 2); ctx.fill()
        ctx.beginPath(); ctx.arc(ex2, ey2, 2, 0, Math.PI * 2); ctx.fill()
      }
    })
  }, [])

  // ==================== 游戏逻辑 ====================

  const tick = useCallback(() => {
    const snake = snakeRef.current
    dirRef.current = nextDirRef.current

    const head = snake[0]
    const newHead: Point = {
      x: head.x + dirRef.current.x,
      y: head.y + dirRef.current.y,
    }

    // 撞墙检测
    if (newHead.x < 0 || newHead.x >= COLS || newHead.y < 0 || newHead.y >= ROWS) {
      gameOver()
      return
    }

    // 撞自己检测
    if (snake.some(s => s.x === newHead.x && s.y === newHead.y)) {
      gameOver()
      return
    }

    const ate = newHead.x === foodRef.current.x && newHead.y === foodRef.current.y
    const newSnake = [newHead, ...snake]
    if (!ate) {
      newSnake.pop()
    } else {
      // 得分越高速度越快
      const newScore = scoreRef.current + 10
      scoreRef.current = newScore
      setScore(newScore)
      speedRef.current = Math.max(50, INITIAL_SPEED - Math.floor(newScore / 50) * 10)
      foodRef.current = randomFood(newSnake)

      // 重新设置定时器以应用新速度
      if (timerRef.current) clearInterval(timerRef.current)
      timerRef.current = setInterval(tick, speedRef.current)
    }

    snakeRef.current = newSnake
    draw()
  }, [draw, randomFood])

  const gameOver = useCallback(() => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null }
    stateRef.current = 'GAME_OVER'
    setGameState('GAME_OVER')
    // 更新最高分
    if (scoreRef.current > highScore) {
      setHighScore(scoreRef.current)
      localStorage.setItem('snake-high-score', String(scoreRef.current))
    }
  }, [highScore])

  // ==================== 控制 ====================

  const startGame = useCallback(() => {
    // 初始化蛇（中间偏左，向右移动）
    const midY = Math.floor(ROWS / 2)
    const initSnake: Point[] = [
      { x: 5, y: midY },
      { x: 4, y: midY },
      { x: 3, y: midY },
    ]
    snakeRef.current = initSnake
    dirRef.current = DIR.RIGHT
    nextDirRef.current = DIR.RIGHT
    scoreRef.current = 0
    speedRef.current = INITIAL_SPEED
    setScore(0)
    foodRef.current = randomFood(initSnake)
    stateRef.current = 'RUNNING'
    setGameState('RUNNING')
    draw()

    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = setInterval(tick, INITIAL_SPEED)
  }, [tick, draw, randomFood])

  const togglePause = useCallback(() => {
    if (stateRef.current === 'RUNNING') {
      if (timerRef.current) clearInterval(timerRef.current)
      timerRef.current = null
      stateRef.current = 'PAUSED'
      setGameState('PAUSED')
    } else if (stateRef.current === 'PAUSED') {
      stateRef.current = 'RUNNING'
      setGameState('RUNNING')
      timerRef.current = setInterval(tick, speedRef.current)
    }
  }, [tick])

  // ==================== 键盘事件 ====================

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // 阻止方向键滚动页面
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault()
      }

      if (stateRef.current !== 'RUNNING') return

      const d = nextDirRef.current
      switch (e.key) {
        case 'ArrowUp':    if (d !== DIR.DOWN)  nextDirRef.current = DIR.UP;    break
        case 'ArrowDown':  if (d !== DIR.UP)    nextDirRef.current = DIR.DOWN;  break
        case 'ArrowLeft':  if (d !== DIR.RIGHT) nextDirRef.current = DIR.LEFT;  break
        case 'ArrowRight': if (d !== DIR.LEFT)  nextDirRef.current = DIR.RIGHT; break
        case ' ': togglePause(); break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [togglePause])

  // 清理
  useEffect(() => {
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [])

  // ==================== UI ====================

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
      {/* 分数栏 */}
      <div style={{
        display: 'flex', gap: 24, alignItems: 'center',
        background: '#1a1a2e', borderRadius: 8, padding: '8px 24px',
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ color: '#888', fontSize: 12 }}>得分</div>
          <div style={{ color: '#F59E0B', fontSize: 24, fontWeight: 700 }}>{score}</div>
        </div>
        <div style={{ width: 1, height: 32, background: '#333' }} />
        <div style={{ textAlign: 'center' }}>
          <div style={{ color: '#888', fontSize: 12 }}>最高分</div>
          <div style={{ color: '#EF4444', fontSize: 24, fontWeight: 700 }}>{highScore}</div>
        </div>
        <div style={{ width: 1, height: 32, background: '#333' }} />
        <Space>
          {gameState === 'IDLE' || gameState === 'GAME_OVER' ? (
            <Button type="primary" icon={<PlayCircleOutlined />} onClick={startGame}>
              开始游戏
            </Button>
          ) : (
            <Button icon={gameState === 'PAUSED' ? <PlayCircleOutlined /> : <PauseCircleOutlined />}
              onClick={togglePause}>
              {gameState === 'PAUSED' ? '继续' : '暂停'}
            </Button>
          )}
          {(gameState === 'GAME_OVER' || gameState === 'RUNNING' || gameState === 'PAUSED') && (
            <Button icon={<ReloadOutlined />} onClick={startGame}>重新开始</Button>
          )}
        </Space>
      </div>

      {/* 游戏画布 */}
      <Card
        styles={{ body: { padding: 0, lineHeight: 0 } }}
        style={{
          border: '3px solid #F59E0B',
          borderRadius: 8,
          overflow: 'hidden',
          boxShadow: '0 0 30px rgba(245, 158, 11, 0.15)',
        }}
      >
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          style={{ display: 'block' }}
        />
      </Card>

      {/* 状态提示 */}
      {gameState === 'IDLE' && (
        <div style={{ color: '#888', fontSize: 14 }}>点击「开始游戏」或按方向键开始</div>
      )}
      {gameState === 'GAME_OVER' && (
        <Tag color="error" style={{ fontSize: 14, padding: '4px 16px' }}>
          💀 游戏结束！得分：{score}
        </Tag>
      )}
      {gameState === 'PAUSED' && (
        <Tag color="warning" style={{ fontSize: 14, padding: '4px 16px' }}>⏸ 已暂停</Tag>
      )}

      <div style={{ color: '#aaa', fontSize: 12 }}>
        ↑ ↓ ← → 控制方向 &nbsp;|&nbsp; 空格键 暂停/继续
      </div>
    </div>
  )
}
