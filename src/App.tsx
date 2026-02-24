import { useEffect, useMemo, useState } from 'react'

const MBTI_TYPES = [
  'INTJ',
  'INTP',
  'ENTJ',
  'ENTP',
  'INFJ',
  'INFP',
  'ENFJ',
  'ENFP',
  'ISTJ',
  'ISFJ',
  'ESTJ',
  'ESFJ',
  'ISTP',
  'ISFP',
  'ESTP',
  'ESFP',
] as const

type MbtiType = (typeof MBTI_TYPES)[number]
type MbtiLetter = 'E' | 'I' | 'S' | 'N' | 'T' | 'F' | 'J' | 'P'
type Screen =
  | 'home'
  | 'realitySetup'
  | 'realityPlay'
  | 'twentySetup'
  | 'twentyHandoff'
  | 'twentyPlay'
  | 'twentyGuess'
  | 'twentyWait'
  | 'result'
type Mode = 'reality' | 'twenty'

type MbtiPair = {
  left: MbtiLetter
  right: MbtiLetter
  label: string
}

type PairTip = {
  axis: string
  left: { letter: MbtiLetter; name: string; summary: string }
  right: { letter: MbtiLetter; name: string; summary: string }
  note: string
}

type QuestionOption = {
  text: string
  weights: Partial<Record<MbtiLetter, number>>
}

type Question = {
  id: number
  prompt: string
  options: [QuestionOption, QuestionOption, QuestionOption, QuestionOption]
}

type RealityDurationId = '30m' | '2h' | '6h'

type RealityDurationOption = {
  id: RealityDurationId
  label: string
  ms: number
}

type ClueNote = {
  id: number
  letter: MbtiLetter
  note: string
}

type RevealItem = {
  key: string
  label: string
  guess: string
  actual: string
  matched: boolean
}

type ResultState = {
  mode: Mode
  guess: MbtiType
  actual: MbtiType
  meta: string
}

const MBTI_PAIRS: MbtiPair[] = [
  { left: 'E', right: 'I', label: '에너지 방향 (E / I)' },
  { left: 'S', right: 'N', label: '정보 인식 (S / N)' },
  { left: 'T', right: 'F', label: '판단 기준 (T / F)' },
  { left: 'J', right: 'P', label: '생활 패턴 (J / P)' },
]

const MBTI_PAIR_TIPS: PairTip[] = [
  {
    axis: 'E / I',
    left: {
      letter: 'E',
      name: '외향',
      summary: '대화/활동으로 에너지를 얻고 생각을 말하면서 정리하는 편',
    },
    right: {
      letter: 'I',
      name: '내향',
      summary: '혼자만의 시간으로 에너지를 회복하고 생각을 내부에서 정리하는 편',
    },
    note: '모임에서 먼저 대화를 여는지, 한두 명과 깊게 대화하는지를 관찰해보세요.',
  },
  {
    axis: 'S / N',
    left: {
      letter: 'S',
      name: '감각',
      summary: '현재 사실, 경험, 디테일 중심으로 파악하는 편',
    },
    right: {
      letter: 'N',
      name: '직관',
      summary: '패턴, 의미, 가능성 중심으로 파악하는 편',
    },
    note: '설명할 때 구체 사례를 말하는지, 큰 그림과 연결을 말하는지를 보세요.',
  },
  {
    axis: 'T / F',
    left: {
      letter: 'T',
      name: '사고',
      summary: '논리와 기준의 일관성을 우선해 판단하는 편',
    },
    right: {
      letter: 'F',
      name: '감정',
      summary: '사람의 감정과 관계의 균형을 우선해 판단하는 편',
    },
    note: '갈등 상황에서 무엇을 먼저 챙기는지(원칙 vs 관계) 확인해보세요.',
  },
  {
    axis: 'J / P',
    left: {
      letter: 'J',
      name: '판단',
      summary: '계획과 마감이 분명할 때 안정감을 느끼는 편',
    },
    right: {
      letter: 'P',
      name: '인식',
      summary: '상황에 따라 유연하게 바꾸는 것을 선호하는 편',
    },
    note: '약속 변경이나 일정 운영에서 즉시 재정렬하는지, 유동적으로 수용하는지를 보세요.',
  },
]

const REALITY_DURATIONS: RealityDurationOption[] = [
  { id: '30m', label: '30분', ms: 30 * 60 * 1000 },
  { id: '2h', label: '2시간', ms: 2 * 60 * 60 * 1000 },
  { id: '6h', label: '6시간', ms: 6 * 60 * 60 * 1000 },
]

const TWENTY_QUESTIONS: Question[] = [
  {
    id: 1,
    prompt: '처음 만난 사람들과 함께 있을 때 가장 편한 방식은?',
    options: [
      { text: '내가 먼저 말을 걸어 대화를 연다', weights: { E: 2 } },
      { text: '몇 명과 깊게 이야기하며 분위기를 본다', weights: { I: 2 } },
      { text: '게임이나 활동을 제안해 판을 키운다', weights: { E: 1, P: 1 } },
      { text: '관찰하다가 필요한 순간에만 말한다', weights: { I: 1, J: 1 } },
    ],
  },
  {
    id: 2,
    prompt: '여행 계획을 세울 때 더 가까운 쪽은?',
    options: [
      { text: '일정과 동선을 먼저 확정한다', weights: { J: 2, S: 1 } },
      { text: '큰 틀만 정하고 현장에서 바꾼다', weights: { P: 2, N: 1 } },
      { text: '후기와 교통 정보를 꼼꼼히 본다', weights: { S: 2 } },
      { text: '새롭고 독특한 경험 위주로 고른다', weights: { N: 2 } },
    ],
  },
  {
    id: 3,
    prompt: '친구가 고민을 털어놓으면 보통 어떻게 반응하나요?',
    options: [
      { text: '문제 원인과 해결 순서를 정리한다', weights: { T: 2, J: 1 } },
      { text: '감정을 먼저 공감하고 위로한다', weights: { F: 2 } },
      { text: '현실적인 사례와 팁을 제시한다', weights: { S: 2, T: 1 } },
      { text: '가능한 미래 시나리오를 함께 상상한다', weights: { N: 2, F: 1 } },
    ],
  },
  {
    id: 4,
    prompt: '일을 맡았을 때 선호하는 진행 방식은?',
    options: [
      { text: '체크리스트를 만들어 순서대로 처리', weights: { J: 2 } },
      { text: '마감 직전 집중해서 몰아 처리', weights: { P: 2 } },
      { text: '중간중간 의견을 자주 나누며 진행', weights: { E: 1, J: 1 } },
      { text: '혼자 집중해 완성도를 높인다', weights: { I: 1, T: 1 } },
    ],
  },
  {
    id: 5,
    prompt: '새 취미를 시작할 때 가장 먼저 하는 행동은?',
    options: [
      { text: '기본 규칙과 사용법부터 익힌다', weights: { S: 2, J: 1 } },
      { text: '일단 해보며 감으로 익힌다', weights: { P: 2, S: 1 } },
      { text: '확장 가능한 아이디어부터 떠올린다', weights: { N: 2 } },
      { text: '같이할 사람을 먼저 구한다', weights: { E: 1, F: 1 } },
    ],
  },
  {
    id: 6,
    prompt: '갈등 상황에서 더 중요하게 보는 건?',
    options: [
      { text: '사실과 원칙이 맞는지', weights: { T: 2, J: 1 } },
      { text: '사람들이 상처받지 않는지', weights: { F: 2 } },
      { text: '바로 실행 가능한 타협안인지', weights: { S: 1, T: 1 } },
      { text: '관계가 앞으로 좋아질 가능성인지', weights: { N: 1, F: 1 } },
    ],
  },
  {
    id: 7,
    prompt: '휴식 시간이 생기면 가장 먼저 떠오르는 건?',
    options: [
      { text: '누군가를 만나 같이 시간 보낸다', weights: { E: 2 } },
      { text: '혼자 조용히 쉬며 충전한다', weights: { I: 2 } },
      { text: '즉흥적으로 새 장소를 찾아간다', weights: { P: 1, N: 1 } },
      { text: '루틴대로 안정적으로 쉰다', weights: { J: 1, S: 1 } },
    ],
  },
  {
    id: 8,
    prompt: '회의에서 의견을 낼 때 더 가까운 스타일은?',
    options: [
      { text: '근거를 구조화해 논리적으로 말한다', weights: { T: 2, J: 1 } },
      { text: '분위기를 고려해 부드럽게 말한다', weights: { F: 2 } },
      { text: '즉시 적용 가능한 내용을 강조한다', weights: { S: 2 } },
      { text: '장기 방향과 가능성을 강조한다', weights: { N: 2 } },
    ],
  },
  {
    id: 9,
    prompt: '처음 가는 식당을 고를 때 기준은?',
    options: [
      { text: '평점과 메뉴를 꼼꼼히 확인한다', weights: { S: 2, J: 1 } },
      { text: '느낌 좋은 곳을 즉흥적으로 간다', weights: { N: 1, P: 2 } },
      { text: '대화하기 좋은 분위기인지 본다', weights: { E: 1, F: 1 } },
      { text: '조용히 먹기 편한지 본다', weights: { I: 1, T: 1 } },
    ],
  },
  {
    id: 10,
    prompt: '미래 계획을 말할 때 자주 쓰는 표현은?',
    options: [
      { text: '일정, 숫자, 조건 등 구체 정보', weights: { S: 2, J: 1 } },
      { text: '가능성, 방향성, 큰 그림', weights: { N: 2 } },
      { text: '리스크와 자원 관리 포인트', weights: { T: 1, J: 1 } },
      { text: '함께할 사람과 팀 분위기', weights: { F: 1, E: 1 } },
    ],
  },
  {
    id: 11,
    prompt: '메시지 답장 습관에 가까운 것은?',
    options: [
      { text: '핵심만 빠르게 답한다', weights: { T: 1, E: 1 } },
      { text: '말투를 다듬어 감정까지 고려한다', weights: { F: 2 } },
      { text: '정해둔 시간에 몰아서 처리한다', weights: { J: 2 } },
      { text: '상황에 따라 유동적으로 답한다', weights: { P: 2 } },
    ],
  },
  {
    id: 12,
    prompt: '게임에서 더 재미있는 순간은?',
    options: [
      { text: '전략이 정확히 맞아떨어질 때', weights: { T: 2, J: 1 } },
      { text: '예상 못한 변수가 터질 때', weights: { N: 1, P: 2 } },
      { text: '팀원과 호흡이 잘 맞을 때', weights: { F: 1, E: 1 } },
      { text: '개인 실력으로 조용히 이길 때', weights: { I: 1, S: 1 } },
    ],
  },
  {
    id: 13,
    prompt: '중요한 결정을 앞두고 먼저 하는 것은?',
    options: [
      { text: '자료를 모아 장단점을 비교한다', weights: { T: 2, S: 1 } },
      { text: '가치관과 감정에 맞는지 본다', weights: { F: 2, N: 1 } },
      { text: '결정 기한과 절차를 먼저 정한다', weights: { J: 2 } },
      { text: '가능성을 더 열어두고 탐색한다', weights: { P: 2 } },
    ],
  },
  {
    id: 14,
    prompt: '새 프로젝트에서 먼저 잡는 축은?',
    options: [
      { text: '요구사항과 완료 기준', weights: { J: 2, T: 1 } },
      { text: '협업 분위기와 팀 동기', weights: { F: 1, E: 1 } },
      { text: '현실 자원과 제약 조건', weights: { S: 2 } },
      { text: '장기 비전과 확장 가능성', weights: { N: 2 } },
    ],
  },
  {
    id: 15,
    prompt: '하루 일정이 비었을 때 가장 가능성 높은 선택은?',
    options: [
      { text: '미뤄둔 일을 정리한다', weights: { J: 2 } },
      { text: '그때 끌리는 걸 즉흥적으로 한다', weights: { P: 2 } },
      { text: '사람을 만나 에너지를 얻는다', weights: { E: 2 } },
      { text: '혼자 보내며 머리를 비운다', weights: { I: 2 } },
    ],
  },
  {
    id: 16,
    prompt: '정보가 기억될 때 더 강한 방식은?',
    options: [
      { text: '실제 장면과 구체 디테일', weights: { S: 2 } },
      { text: '의미, 패턴, 아이디어 연결', weights: { N: 2 } },
      { text: '숫자, 규칙, 논리 구조', weights: { T: 1, S: 1 } },
      { text: '감정선과 관계 맥락', weights: { F: 1, N: 1 } },
    ],
  },
  {
    id: 17,
    prompt: '약속이 갑자기 바뀌면 보통 어떻게 하나요?',
    options: [
      { text: '대체 일정을 빠르게 확정한다', weights: { J: 2 } },
      { text: '상황에 맞춰 유연하게 수용한다', weights: { P: 2 } },
      { text: '변경 이유와 영향을 먼저 파악한다', weights: { T: 1, S: 1 } },
      { text: '상대의 불편함부터 확인한다', weights: { F: 1, E: 1 } },
    ],
  },
  {
    id: 18,
    prompt: '콘텐츠를 볼 때 더 끌리는 전개는?',
    options: [
      { text: '현실적이고 개연성 높은 전개', weights: { S: 2 } },
      { text: '새로운 세계관과 해석의 여지', weights: { N: 2 } },
      { text: '치밀한 논리와 복선 회수', weights: { T: 1, J: 1 } },
      { text: '감정선이 살아있는 캐릭터 중심 전개', weights: { F: 1, P: 1 } },
    ],
  },
  {
    id: 19,
    prompt: '팀에서 자신 있는 역할은?',
    options: [
      { text: '일정과 진행을 관리하는 역할', weights: { J: 2 } },
      { text: '아이디어를 던져 흐름을 여는 역할', weights: { N: 1, E: 1 } },
      { text: '품질을 검토하고 오류를 잡는 역할', weights: { T: 1, S: 1 } },
      { text: '갈등을 완화하고 분위기를 살리는 역할', weights: { F: 1, E: 1 } },
    ],
  },
  {
    id: 20,
    prompt: '하루를 마무리할 때 먼저 떠올리는 것은?',
    options: [
      { text: '계획 대비 달성률', weights: { J: 2, T: 1 } },
      { text: '새롭게 얻은 영감과 가능성', weights: { N: 1, P: 1 } },
      { text: '사람들과의 관계 만족도', weights: { F: 1, E: 1 } },
      { text: '컨디션, 환경, 루틴의 안정감', weights: { S: 1, I: 1 } },
    ],
  },
]

function createEmptyScores(): Record<MbtiLetter, number> {
  return { E: 0, I: 0, S: 0, N: 0, T: 0, F: 0, J: 0, P: 0 }
}

function describeTopAxis(scores: Record<MbtiLetter, number>): string {
  const sorted = MBTI_PAIRS.map((pair) => {
    const leftScore = scores[pair.left]
    const rightScore = scores[pair.right]
    const winner = leftScore >= rightScore ? pair.left : pair.right
    return { label: pair.label, winner, diff: Math.abs(leftScore - rightScore) }
  }).sort((a, b) => b.diff - a.diff)

  const top = sorted[0]
  return `${top.label}에서 ${top.winner} 우세`
}

function buildRevealOrder(guess: MbtiType, actual: MbtiType): RevealItem[] {
  const base = MBTI_PAIRS.map((pair, index) => {
    const guessed = guess[index]
    const real = actual[index]
    return {
      key: `${pair.left}${pair.right}`,
      label: pair.label,
      guess: guessed,
      actual: real,
      matched: guessed === real,
    }
  })
  return [...base.filter((item) => item.matched), ...base.filter((item) => !item.matched)]
}

function formatCountdown(ms: number): string {
  const clamped = Math.max(0, ms)
  const totalSeconds = Math.floor(clamped / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return [hours, minutes, seconds].map((value) => String(value).padStart(2, '0')).join(':')
}

function App() {
  const [screen, setScreen] = useState<Screen>('home')
  const [actualMbti, setActualMbti] = useState<MbtiType>('ENFP')

  const [selectedDuration, setSelectedDuration] = useState<RealityDurationId>('6h')
  const [realityStartAt, setRealityStartAt] = useState<number | null>(null)
  const [realityEndAt, setRealityEndAt] = useState<number | null>(null)
  const [realityGuess, setRealityGuess] = useState<MbtiType>('ENFP')
  const [realityFinished, setRealityFinished] = useState(false)
  const [clues, setClues] = useState<ClueNote[]>([])
  const [clueLetter, setClueLetter] = useState<MbtiLetter>('E')
  const [clueText, setClueText] = useState('')
  const [clockNow, setClockNow] = useState<number>(Date.now())

  const [twentyQuestionIndex, setTwentyQuestionIndex] = useState(0)
  const [twentyScores, setTwentyScores] = useState<Record<MbtiLetter, number>>(createEmptyScores())
  const [twentyAnswers, setTwentyAnswers] = useState<number[]>([])
  const [twentyGuess, setTwentyGuess] = useState<MbtiType>('ENFP')

  const [result, setResult] = useState<ResultState | null>(null)
  const [revealStep, setRevealStep] = useState(0)

  useEffect(() => {
    if (screen !== 'realityPlay' || realityFinished) {
      return
    }
    const timer = window.setInterval(() => {
      setClockNow(Date.now())
    }, 1000)
    return () => window.clearInterval(timer)
  }, [screen, realityFinished])

  useEffect(() => {
    if (screen !== 'realityPlay' || realityFinished || !realityEndAt) {
      return
    }
    if (clockNow >= realityEndAt) {
      setRealityFinished(true)
    }
  }, [clockNow, realityEndAt, realityFinished, screen])

  const revealItems = useMemo(() => {
    if (!result) {
      return []
    }
    return buildRevealOrder(result.guess, result.actual)
  }, [result])

  useEffect(() => {
    if (!result || revealStep >= revealItems.length) {
      return
    }
    const timer = window.setTimeout(() => {
      setRevealStep((current) => current + 1)
    }, 800)
    return () => window.clearTimeout(timer)
  }, [result, revealItems.length, revealStep])

  const confettiPieces = useMemo(
    () =>
      Array.from({ length: 26 }, (_, index) => ({
        id: index,
        left: `${5 + ((index * 31) % 90)}%`,
        delay: `${(index % 7) * 90}ms`,
        duration: `${1200 + (index % 5) * 160}ms`,
        color: ['#21a784', '#ef7f3a', '#2c84c6', '#f4b73f'][index % 4],
      })),
    [],
  )

  const remainingMs = realityEndAt ? Math.max(0, realityEndAt - clockNow) : 0
  const resultMatchedCount = result
    ? MBTI_PAIRS.filter((_, index) => result.guess[index] === result.actual[index]).length
    : 0
  const revealDone = !!result && revealStep >= revealItems.length
  const isExactMatch = !!result && result.guess === result.actual
  const resultTitle = result?.mode === 'reality' ? '현실 모드 결과' : '스무고개 결과'

  function resetToHome() {
    setScreen('home')
    setResult(null)
    setRevealStep(0)
    setRealityFinished(false)
    setTwentyQuestionIndex(0)
    setTwentyScores(createEmptyScores())
    setTwentyAnswers([])
    setTwentyGuess('ENFP')
  }

  function openRealitySetup() {
    setScreen('realitySetup')
    setRealityGuess(actualMbti)
  }

  function openTwentySetup() {
    setTwentyQuestionIndex(0)
    setTwentyScores(createEmptyScores())
    setTwentyAnswers([])
    setTwentyGuess('ENFP')
    setScreen('twentySetup')
  }

  function startRealityMode() {
    const duration = REALITY_DURATIONS.find((option) => option.id === selectedDuration)
    if (!duration) {
      return
    }
    const startAt = Date.now()
    setRealityStartAt(startAt)
    setRealityEndAt(startAt + duration.ms)
    setRealityGuess(actualMbti)
    setClues([])
    setClueLetter('E')
    setClueText('')
    setClockNow(startAt)
    setRealityFinished(false)
    setScreen('realityPlay')
  }

  function addClue() {
    const trimmed = clueText.trim()
    if (!trimmed) {
      return
    }
    setClues((current) => [{ id: Date.now(), letter: clueLetter, note: trimmed }, ...current])
    setClueText('')
  }

  function finishRealityNow() {
    setRealityFinished(true)
    setClockNow(Date.now())
  }

  function submitRealityGuess() {
    if (!realityStartAt || !realityEndAt) {
      return
    }
    const durationLabel = REALITY_DURATIONS.find((option) => option.id === selectedDuration)?.label ?? ''
    setResult({
      mode: 'reality',
      guess: realityGuess,
      actual: actualMbti,
      meta: `${durationLabel} 관찰, 메모 ${clues.length}개`,
    })
    setRevealStep(0)
    setScreen('result')
  }

  function startTwentyMode() {
    setTwentyQuestionIndex(0)
    setTwentyScores(createEmptyScores())
    setTwentyAnswers([])
    setTwentyGuess('ENFP')
    setScreen('twentyHandoff')
  }

  function startTwentyPlay() {
    setScreen('twentyPlay')
  }

  function answerTwenty(optionIndex: number) {
    const question = TWENTY_QUESTIONS[twentyQuestionIndex]
    const selected = question.options[optionIndex]
    const nextScores = { ...twentyScores }

    Object.entries(selected.weights).forEach(([letter, weight]) => {
      nextScores[letter as MbtiLetter] += weight ?? 0
    })

    setTwentyScores(nextScores)
    setTwentyAnswers((current) => [...current, optionIndex])

    const isLast = twentyQuestionIndex === TWENTY_QUESTIONS.length - 1
    if (isLast) {
      setScreen('twentyGuess')
      return
    }

    setTwentyQuestionIndex((current) => current + 1)
  }

  function submitTwentyGuess() {
    setScreen('twentyWait')
  }

  function revealTwentyResult() {
    setResult({
      mode: 'twenty',
      guess: twentyGuess,
      actual: actualMbti,
      meta: `${TWENTY_QUESTIONS.length}문항 완료, ${describeTopAxis(twentyScores)}`,
    })
    setRevealStep(0)
    setScreen('result')
  }

  return (
    <main className="page-shell">
      <div className="backdrop-glow" aria-hidden />
      <section className="panel">
        <header className="hero">
          <p className="eyebrow">Guess My MBTI</p>
          <h1>현실 모드 + 스무고개</h1>
          <p className="subtitle">모바일에서 빠르게 플레이하기 좋은 사람 VS 사람 MBTI 추리 게임</p>
        </header>

        {screen === 'home' && (
          <>
            <section className="guide-card">
              <h2>MBTI 문자 짝별 가이드</h2>
              <p className="guide-desc">
                추리는 글자 하나보다 축 단위로 보는 게 정확합니다. 각 짝에서 어느 쪽이 더 가까운지
                체크하세요.
              </p>

              <div className="pair-tip-list">
                {MBTI_PAIR_TIPS.map((tip) => (
                  <article key={tip.axis} className="pair-tip-card">
                    <h3>{tip.axis}</h3>
                    <div className="pair-tip-dual">
                      <section className="pair-side">
                        <strong>{tip.left.letter}</strong>
                        <p className="pair-name">{tip.left.name}</p>
                        <p>{tip.left.summary}</p>
                      </section>
                      <span className="pair-vs">VS</span>
                      <section className="pair-side">
                        <strong>{tip.right.letter}</strong>
                        <p className="pair-name">{tip.right.name}</p>
                        <p>{tip.right.summary}</p>
                      </section>
                    </div>
                    <p className="pair-note">{tip.note}</p>
                  </article>
                ))}
              </div>

              <a
                className="guide-link"
                href="https://www.16personalities.com/"
                target="_blank"
                rel="noreferrer"
              >
                MBTI가 없다면 16Personalities에서 먼저 검사하기
              </a>
            </section>

            <section className="mode-grid">
              <article className="mode-card">
                <p className="mode-pill">사람 VS 사람</p>
                <h2>현실 모드</h2>
                <p>관찰 시간을 정하고 상대 성향을 메모한 뒤 시간이 끝나면 MBTI를 추리합니다.</p>
                <button className="primary-btn" onClick={openRealitySetup} type="button">
                  현실 모드 시작
                </button>
              </article>
              <article className="mode-card">
                <p className="mode-pill">사람 VS 사람</p>
                <h2>스무고개 모드</h2>
                <p>
                  B가 비밀 MBTI를 먼저 설정하고 A가 질문을 진행한 뒤, 마지막에 A가 B의 MBTI를 추정하는
                  전달형 모드입니다.
                </p>
                <button className="secondary-btn" onClick={openTwentySetup} type="button">
                  스무고개 시작
                </button>
              </article>
            </section>
          </>
        )}

        {screen === 'realitySetup' && (
          <section className="flow-card">
            <h2>현실 모드 설정</h2>
            <p className="pvp-note">
              사람 A가 실제 MBTI를 입력하고 시작하면, 사람 B가 관찰 메모를 남기며 추리합니다.
            </p>

            <div className="field-row">
              <label htmlFor="duration-select">관찰 시간</label>
              <select
                id="duration-select"
                value={selectedDuration}
                onChange={(event) => setSelectedDuration(event.target.value as RealityDurationId)}
              >
                {REALITY_DURATIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-row">
              <label htmlFor="reality-answer">사람 A 실제 MBTI</label>
              <select
                id="reality-answer"
                value={actualMbti}
                onChange={(event) => setActualMbti(event.target.value as MbtiType)}
              >
                {MBTI_TYPES.map((mbti) => (
                  <option key={mbti} value={mbti}>
                    {mbti}
                  </option>
                ))}
              </select>
            </div>

            <div className="action-row">
              <button className="primary-btn" onClick={startRealityMode} type="button">
                챌린지 시작
              </button>
              <button className="ghost-btn" onClick={resetToHome} type="button">
                홈으로
              </button>
            </div>
          </section>
        )}

        {screen === 'realityPlay' && (
          <section className="flow-card">
            <h2>현실 모드 진행</h2>

            <div className="timer-box">
              <p>남은 시간</p>
              <strong>{formatCountdown(remainingMs)}</strong>
            </div>

            <div className="field-row">
              <label htmlFor="clue-letter">관찰 지표</label>
              <select
                id="clue-letter"
                value={clueLetter}
                onChange={(event) => setClueLetter(event.target.value as MbtiLetter)}
              >
                {['E', 'I', 'S', 'N', 'T', 'F', 'J', 'P'].map((letter) => (
                  <option key={letter} value={letter}>
                    {letter}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-row">
              <label htmlFor="clue-note">관찰 메모</label>
              <textarea
                id="clue-note"
                placeholder="예: 모임에서 대화를 주도하고 즉흥 제안을 자주 함"
                value={clueText}
                onChange={(event) => setClueText(event.target.value)}
              />
            </div>

            <div className="action-row">
              <button className="secondary-btn" onClick={addClue} type="button">
                메모 추가
              </button>
              {!realityFinished && (
                <button className="ghost-btn" onClick={finishRealityNow} type="button">
                  테스트용 즉시 종료
                </button>
              )}
            </div>

            <div className="note-list">
              {clues.length === 0 ? (
                <p className="empty-note">아직 메모가 없습니다.</p>
              ) : (
                clues.map((item) => (
                  <article className="note-item" key={item.id}>
                    <span>{item.letter}</span>
                    <p>{item.note}</p>
                  </article>
                ))
              )}
            </div>

            {realityFinished && (
              <div className="result-input-block">
                <div className="field-row">
                  <label htmlFor="reality-guess">최종 추정 MBTI</label>
                  <select
                    id="reality-guess"
                    value={realityGuess}
                    onChange={(event) => setRealityGuess(event.target.value as MbtiType)}
                  >
                    {MBTI_TYPES.map((mbti) => (
                      <option key={mbti} value={mbti}>
                        {mbti}
                      </option>
                    ))}
                  </select>
                </div>
                <button className="primary-btn" onClick={submitRealityGuess} type="button">
                  결과 보기
                </button>
              </div>
            )}
          </section>
        )}

        {screen === 'twentySetup' && (
          <section className="flow-card">
            <h2>스무고개 비밀 설정</h2>
            <p className="pvp-note">
              A의 폰을 B에게 먼저 건네주세요. B가 자신의 MBTI를 비밀로 설정한 뒤 A에게 다시 넘깁니다.
            </p>

            <div className="field-row">
              <label htmlFor="twenty-answer">B의 실제 MBTI (비밀)</label>
              <select
                id="twenty-answer"
                value={actualMbti}
                onChange={(event) => setActualMbti(event.target.value as MbtiType)}
              >
                {MBTI_TYPES.map((mbti) => (
                  <option key={mbti} value={mbti}>
                    {mbti}
                  </option>
                ))}
              </select>
            </div>

            <div className="action-row">
              <button className="primary-btn" onClick={startTwentyMode} type="button">
                B 설정 완료
              </button>
              <button className="ghost-btn" onClick={resetToHome} type="button">
                홈으로
              </button>
            </div>
          </section>
        )}

        {screen === 'twentyHandoff' && (
          <section className="flow-card">
            <h2>A에게 폰 전달</h2>
            <div className="handoff-box">
              <p>1. B는 설정을 마쳤습니다.</p>
              <p>2. 이제 A가 폰을 받아 스무고개를 진행하세요.</p>
              <p>3. 질문은 A가 보고, 답변은 B가 말해줍니다.</p>
            </div>
            <div className="action-row">
              <button className="primary-btn" onClick={startTwentyPlay} type="button">
                A 준비 완료, 질문 시작
              </button>
            </div>
          </section>
        )}

        {screen === 'twentyPlay' && (
          <section className="flow-card">
            <div className="progress-row">
              <p>
                진행 {twentyQuestionIndex + 1} / {TWENTY_QUESTIONS.length}
              </p>
              <p>응답 수 {twentyAnswers.length}</p>
            </div>
            <h2>{TWENTY_QUESTIONS[twentyQuestionIndex].prompt}</h2>
            <div className="choice-grid">
              {TWENTY_QUESTIONS[twentyQuestionIndex].options.map((option, index) => (
                <button
                  className="choice-btn"
                  key={`${TWENTY_QUESTIONS[twentyQuestionIndex].id}-${option.text}`}
                  onClick={() => answerTwenty(index)}
                  type="button"
                >
                  <strong>{index + 1}</strong>
                  <span>{option.text}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {screen === 'twentyGuess' && (
          <section className="flow-card">
            <h2>A의 최종 추정 입력</h2>
            <p className="pvp-note">
              A가 지금까지의 답변을 바탕으로 B의 MBTI를 선택하세요.
            </p>
            <div className="field-row">
              <label htmlFor="twenty-guess">A가 추정한 B의 MBTI</label>
              <select
                id="twenty-guess"
                value={twentyGuess}
                onChange={(event) => setTwentyGuess(event.target.value as MbtiType)}
              >
                {MBTI_TYPES.map((mbti) => (
                  <option key={mbti} value={mbti}>
                    {mbti}
                  </option>
                ))}
              </select>
            </div>
            <div className="action-row">
              <button className="primary-btn" onClick={submitTwentyGuess} type="button">
                추정 제출
              </button>
            </div>
          </section>
        )}

        {screen === 'twentyWait' && (
          <section className="flow-card">
            <h2>B의 결과 확인 대기</h2>
            <div className="wait-box">
              <p>A의 추정이 제출되었습니다.</p>
              <p>이제 폰을 B에게 다시 건네고 결과를 공개하세요.</p>
            </div>
            <div className="action-row">
              <button className="secondary-btn" onClick={revealTwentyResult} type="button">
                B가 결과 보기
              </button>
            </div>
          </section>
        )}

        {screen === 'result' && result && (
          <section
            className={`flow-card result-stage ${
              revealDone ? (isExactMatch ? 'result-success' : 'result-fail') : ''
            }`}
          >
            {revealDone && isExactMatch && (
              <div className="celebrate-layer" aria-hidden>
                {confettiPieces.map((piece) => (
                  <span
                    key={piece.id}
                    className="confetti-piece"
                    style={{
                      left: piece.left,
                      animationDelay: piece.delay,
                      animationDuration: piece.duration,
                      backgroundColor: piece.color,
                    }}
                  />
                ))}
              </div>
            )}

            {revealDone && !isExactMatch && (
              <div className="fail-layer" aria-hidden>
                <span />
                <span />
                <span />
              </div>
            )}

            <h2>{resultTitle}</h2>
            <p className="result-meta">{result.meta}</p>

            {revealDone && (
              <div className={`outcome-banner ${isExactMatch ? 'success' : 'fail'}`}>
                <p>{isExactMatch ? '정확히 맞혔습니다' : '아쉽게 빗나갔습니다'}</p>
                <strong>
                  {isExactMatch
                    ? '완벽 추리 성공'
                    : `${resultMatchedCount}/4 축 일치 - 다음 라운드에서 보완해보세요`}
                </strong>
              </div>
            )}

            <div className="stat-row">
              <article>
                <span>추정 MBTI</span>
                <strong>{result.guess}</strong>
              </article>
              <article>
                <span>일치 지표</span>
                <strong>
                  {resultMatchedCount} / 4
                </strong>
              </article>
            </div>

            <div className="reveal-progress">
              <p>지표 공개 진행</p>
              <strong>
                {Math.min(revealStep, revealItems.length)} / {revealItems.length}
              </strong>
            </div>

            <ul className="reveal-list">
              {revealItems.map((item, index) => (
                <li className={`reveal-item ${index < revealStep ? 'visible' : ''}`} key={item.key}>
                  <p>{item.label}</p>
                  {index < revealStep ? (
                    <strong>
                      {item.matched ? `${item.actual} 맞춤` : `${item.guess} -> 실제 ${item.actual}`}
                    </strong>
                  ) : (
                    <span>공개 대기</span>
                  )}
                </li>
              ))}
            </ul>

            {revealDone && (
              <div className="final-answer">
                <p>최종 실제 MBTI</p>
                <strong>{result.actual}</strong>
              </div>
            )}

            <div className="action-row">
              <button className="primary-btn" onClick={resetToHome} type="button">
                다시 시작
              </button>
            </div>
          </section>
        )}
      </section>
    </main>
  )
}

export default App
