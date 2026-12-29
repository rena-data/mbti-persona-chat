// 진단 질문 데이터 — 12문항 균형 진단 (축당 3문항: EI·SN·TF·JP × 3)
// 문항별 가중치(weight) + 선택 강도(확실히 1.0 / 대체로 0.55)로 4축 양극 스펙트럼을 세밀하게 분화

export const AXES = [
  { key: 'EI', poles: ['E', 'I'] },
  { key: 'SN', poles: ['S', 'N'] },
  { key: 'TF', poles: ['T', 'F'] },
  { key: 'JP', poles: ['J', 'P'] },
]

export const MAX_QUESTIONS = 12

export const SKELETON = [
  // Round 1 (핵심 상황, weight 1.05)
  {
    id: 'EI-0',
    axis: 'EI',
    weight: 1.05,
    text: '처음 보는 사람들이 잔뜩 있는 모임에 갔어. 너는 보통 어떤 편이야?',
    options: [
      { pole: 'E', label: '먼저 다가가서 말 걸고 금방 어울리는 편', react: '오~ 분위기 메이커구나! 어디서든 금방 친구 사귀겠다 😄' },
      { pole: 'I', label: '아는 사람 옆에서 조용히 있는 편, 낯을 좀 가려', react: '알지 알지, 낯선 자리는 일단 조용히 스캔부터 하게 되지 🙂' },
    ],
  },
  {
    id: 'SN-0',
    axis: 'SN',
    weight: 1.05,
    text: '평소에 "만약에 ~라면?" 같은 상상을 많이 하는 편이야?',
    options: [
      { pole: 'N', label: '완전 자주! 상상이 꼬리에 꼬리를 물어', react: '역시 상상력 부자! 그 "만약에" 속에서 아이디어가 나오는 거지 ✨' },
      { pole: 'S', label: '별로 안 해, 눈앞의 현실적인 것들을 주로 생각해', react: '오, 현실에 딱 집중하는 타입! 그래서 일처리가 깔끔하지' },
    ],
  },
  {
    id: 'TF-0',
    axis: 'TF',
    weight: 1.05,
    text: '친구가 고민 상담을 해오면, 너는 먼저 어떤 반응이 나와?',
    options: [
      { pole: 'T', label: '"이렇게 해보는 건 어때?" 해결책부터 떠올라', react: '해결사 스타일! 친구들이 조언 구하러 많이 오겠는데?' },
      { pole: 'F', label: '"헐, 진짜 힘들었겠다…" 공감부터 나와', react: '따뜻하다 진짜. 그런 말 한마디가 제일 위로되지 🥹' },
    ],
  },
  {
    id: 'JP-0',
    axis: 'JP',
    weight: 1.05,
    text: '여행 갈 때 너는 어느 쪽이야?',
    options: [
      { pole: 'J', label: '일정이랑 동선을 미리 짜놔야 마음이 편해', react: '계획표 보는 맛이 있지! 준비된 여행이 제일 든든해 📝' },
      { pole: 'P', label: '큰 것만 정하고 나머지는 즉흥으로 움직여', react: '역시 여행은 발길 닿는 대로지~ 그게 진짜 낭만이야 ✈️' },
    ],
  },

  // Round 2 (일상 습관, weight 0.92)
  {
    id: 'EI-1',
    axis: 'EI',
    weight: 0.92,
    text: '지친 하루 끝, 에너지는 어떻게 충전하는 편이야?',
    options: [
      { pole: 'E', label: '사람들 만나서 수다 떨면 오히려 살아나', react: '사람이 비타민인 타입! 만나면 에너지 뿜뿜이구나 ⚡' },
      { pole: 'I', label: '혼자만의 시간이 있어야 충전돼', react: '집 도착하자마자 침대에 눕는 그 행복, 알지 🛌' },
    ],
  },
  {
    id: 'SN-1',
    axis: 'SN',
    weight: 0.92,
    text: '영화 보고 나면 어떤 얘기를 많이 하는 편이야?',
    options: [
      { pole: 'S', label: '인상 깊었던 장면·연기·스토리 얘기', react: '디테일 캐치 장인! 같이 보면 놓친 장면 다시 듣는 재미가 있겠다' },
      { pole: 'N', label: '숨은 의미나 해석, "만약에?" 같은 상상 얘기', react: '오, 해석러! 영화 한 편으로 밤새 얘기할 수 있는 타입이네 ✨' },
    ],
  },
  {
    id: 'TF-1',
    axis: 'TF',
    weight: 0.92,
    text: '뭔가 결정할 때 먼저 드는 생각은?',
    options: [
      { pole: 'T', label: '"뭐가 제일 합리적인 선택이지?"', react: '깔끔한 판단파! 기준이 명확하니까 결정이 빠르겠어' },
      { pole: 'F', label: '"이 결정에 사람들 기분은 어떨까?"', react: '주변을 먼저 살피는 마음, 그게 아무나 못 하는 거야 🍀' },
    ],
  },
  {
    id: 'JP-1',
    axis: 'JP',
    weight: 0.92,
    text: '마감이 일주일 남은 과제가 있으면 언제 시작해?',
    options: [
      { pole: 'J', label: '미리 계획 세워서 일찍부터 조금씩', react: '갓생 그 자체… 마감 전날의 평화는 계획러의 특권이지' },
      { pole: 'P', label: '마감이 임박해야 진짜 시동이 걸려', react: 'ㅋㅋㅋ 마감 직전의 나 = 능력치 2배, 그 스릴 알지' },
    ],
  },

  // Round 3 (세부 디테일, weight 0.78)
  {
    id: 'EI-2',
    axis: 'EI',
    weight: 0.78,
    text: '단톡방에 메시지가 쌓여 있으면?',
    options: [
      { pole: 'E', label: '실시간으로 참여하면서 대화를 즐겨', react: '단톡 지분율 높은 편이지? ㅋㅋ 대화가 재밌으니까!' },
      { pole: 'I', label: '눈팅하다가 필요할 때만 답해', react: 'ㅋㅋ 조용히 다 보고는 있는 스타일, 완전 이해해' },
    ],
  },
  {
    id: 'SN-2',
    axis: 'SN',
    weight: 0.78,
    text: '새로운 걸 배울 때, 너는 어떤 방식이 더 편해?',
    options: [
      { pole: 'S', label: '구체적인 예시랑 실제 경험으로 하나씩 익히기', react: '실전파네! 직접 해봐야 진짜 내 것이 되는 타입 👍' },
      { pole: 'N', label: '전체 그림이랑 원리를 먼저 이해하기', react: '오, 큰 그림부터 그리는 스타일! 원리가 잡혀야 속이 시원하지' },
    ],
  },
  {
    id: 'TF-2',
    axis: 'TF',
    weight: 0.78,
    text: '드라마에서 주인공이 손해 보면서까지 남을 돕는 장면, 어떻게 봐?',
    options: [
      { pole: 'T', label: '"아니 왜 저렇게까지…?" 살짝 답답할 때가 있어', react: 'ㅋㅋ 냉정과 열정 사이에서 냉정 쪽! 합리적인 시선이지' },
      { pole: 'F', label: '뭉클해서 같이 울컥해', react: '감정 이입 만렙 🥹 그 장면 만든 사람이 노린 게 바로 너야' },
    ],
  },
  {
    id: 'JP-2',
    axis: 'JP',
    weight: 0.78,
    text: '약속이 갑자기 취소되면 어떤 기분이야?',
    options: [
      { pole: 'J', label: '계획이 틀어져서 좀 별로야', react: '머릿속 시간표가 흐트러지는 느낌이지, 이해해' },
      { pole: 'P', label: '오히려 좋아! 갑자기 자유시간 생김', react: 'ㅋㅋ "오히려 좋아" 완전 즉흥파의 국룰 반응이야' },
    ],
  },
]

// 하위 호환용: 빈 여분 풀 유지 (12문항이 모두 SKELETON에 포함됨)
export const SPARE_POOL = {
  EI: [],
  SN: [],
  TF: [],
  JP: [],
}

export function questionById(id) {
  return (
    SKELETON.find((q) => q.id === id) ||
    Object.values(SPARE_POOL)
      .flat()
      .find((q) => q.id === id)
  )
}
