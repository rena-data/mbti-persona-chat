// 진단 질문 데이터 — 12문항 균형 진단 (축당 3문항: EI·SN·TF·JP × 3)
// 문항별 4단계 뉘앙스 선택지(강한 A 1.0 / 부드러운 A 0.55 / 부드러운 B 0.55 / 강한 B 1.0) + 문항 가중치로
// 4축 양극 스펙트럼(52%~96%)을 자연스럽고 정밀하게 분화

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
      {
        pole: 'E',
        intensity: 1.0,
        strength: 'strong',
        label: '먼저 말 걸고 분위기 띄우면서 금방 어울려',
        react: '오~ 분위기 메이커구나! 어디서든 금방 친구 사귀겠다 😄',
      },
      {
        pole: 'E',
        intensity: 0.55,
        strength: 'gentle',
        label: '분위기 좀 보다가 편해지면 먼저 대화를 이어가는 편',
        react: '적당히 템포 맞추다가 자연스럽게 녹아드는 스타일이네!',
      },
      {
        pole: 'I',
        intensity: 0.55,
        strength: 'gentle',
        label: '누가 말 걸어주면 잘 얘기하지만, 먼저 다가가긴 조금 쑥스러워',
        react: '맞아, 말 트기까지 살짝 예열 시간이 필요한 편이지 🙂',
      },
      {
        pole: 'I',
        intensity: 1.0,
        strength: 'strong',
        label: '아는 사람 옆에 조용히 있거나, 일찍 집에 가고 싶어져',
        react: '알지 알지, 낯선 자리는 일단 에너지부터 쭉 빠지잖아 🫠',
      },
    ],
  },
  {
    id: 'SN-0',
    axis: 'SN',
    weight: 1.05,
    text: '평소에 "만약에 ~라면?" 같은 상상을 얼마나 자주 하는 편이야?',
    options: [
      {
        pole: 'N',
        intensity: 1.0,
        strength: 'strong',
        label: '완전 자주! 상상이 꼬리에 꼬리를 물어서 시간 가는 줄 몰라',
        react: '역시 상상력 부자! 그 "만약에" 속에서 아이디어가 나오는 거지 ✨',
      },
      {
        pole: 'N',
        intensity: 0.55,
        strength: 'gentle',
        label: '가끔 멍 때릴 때 미래나 새로운 가능성을 그려보는 편이야',
        react: '은근히 머릿속에서 시뮬레이션 돌려보는 타입이구나!',
      },
      {
        pole: 'S',
        intensity: 0.55,
        strength: 'gentle',
        label: '상상도 하긴 하는데, 결국 현실적으로 가능한지부터 따져봐',
        react: '균형감 좋네! 땅에 발을 디딘 현실 감각이 살아있어.',
      },
      {
        pole: 'S',
        intensity: 1.0,
        strength: 'strong',
        label: '거의 안 해, 눈앞의 사실이랑 지금 할 일에 집중하는 게 편해',
        react: '오, 현실에 딱 집중하는 타입! 그래서 일처리가 깔끔하지 👍',
      },
    ],
  },
  {
    id: 'TF-0',
    axis: 'TF',
    weight: 1.05,
    text: '친구가 고민 상담을 해오면, 너는 먼저 어떤 반응이 나와?',
    options: [
      {
        pole: 'T',
        intensity: 1.0,
        strength: 'strong',
        label: '"원인이 뭐야? 이렇게 해보는 건 어때?" 해결책부터 떠올라',
        react: '해결사 스타일! 친구들이 현실 조언 구하러 많이 오겠는데?',
      },
      {
        pole: 'T',
        intensity: 0.55,
        strength: 'gentle',
        label: '일단 들어주긴 하는데, 속으론 정리랑 대안이 먼저 떠올라',
        react: '배려하면서도 핵심을 놓치지 않는 스타일이네!',
      },
      {
        pole: 'F',
        intensity: 0.55,
        strength: 'gentle',
        label: '먼저 기분을 살피고 나서, 필요해 보이면 조심스레 조언해',
        react: '마음부터 다독여주고 타이밍 보는 센스가 있네 🍀',
      },
      {
        pole: 'F',
        intensity: 1.0,
        strength: 'strong',
        label: '"헐, 진짜 힘들었겠다…" 해결책보다 공감과 위로가 먼저 나와',
        react: '따뜻하다 진짜. 그런 말 한마디가 제일 큰 위로가 되지 🥹',
      },
    ],
  },
  {
    id: 'JP-0',
    axis: 'JP',
    weight: 1.05,
    text: '여행 갈 때 너는 보통 어떤 스타일이야?',
    options: [
      {
        pole: 'J',
        intensity: 1.0,
        strength: 'strong',
        label: '시간표·동선·맛집 플랜B까지 미리 짜놔야 마음이 편해',
        react: '계획표 보는 맛이 있지! 준비된 여행이 제일 든든해 📝',
      },
      {
        pole: 'J',
        intensity: 0.55,
        strength: 'gentle',
        label: '큰 일정이랑 예약은 미리 잡아두고, 중간엔 조금 여유를 둬',
        react: '탄탄한 뼈대에 여유까지 챙기는 스마트한 스타일이네!',
      },
      {
        pole: 'P',
        intensity: 0.55,
        strength: 'gentle',
        label: '꼭 가고 싶은 곳 두세 군데만 찍고 나머지는 현지에서 정해',
        react: '적당히 열어두고 기분 따라 움직이는 재미가 있지 ✈️',
      },
      {
        pole: 'P',
        intensity: 1.0,
        strength: 'strong',
        label: '숙소만 잡으면 끝! 그날 날씨랑 기분 따라 발길 닿는 대로 가',
        react: '역시 여행은 즉흥이 낭만이지~ 예상 못 한 발견이 제일 재밌잖아!',
      },
    ],
  },

  // Round 2 (일상 습관, weight 0.92)
  {
    id: 'EI-1',
    axis: 'EI',
    weight: 0.92,
    text: '지친 하루 끝, 에너지는 보통 어떻게 충전해?',
    options: [
      {
        pole: 'E',
        intensity: 1.0,
        strength: 'strong',
        label: '친구 만나서 수다 떨거나 밖에 나가 놀면 오히려 살아나',
        react: '사람이 비타민인 타입! 만나면 에너지 뿜뿜이구나 ⚡',
      },
      {
        pole: 'E',
        intensity: 0.55,
        strength: 'gentle',
        label: '편한 사람 한두 명이랑 가볍게 통화하거나 밥 먹으면 풀려',
        react: '소수로 도란도란 얘기 나눌 때 피로가 확 풀리는구나!',
      },
      {
        pole: 'I',
        intensity: 0.55,
        strength: 'gentle',
        label: '잠깐 얘기하는 건 좋지만, 마무리는 꼭 혼자 조용히 쉬어야 해',
        react: '하루의 마지막 1시간은 나만의 평화가 꼭 필요한 법이지 🌙',
      },
      {
        pole: 'I',
        intensity: 1.0,
        strength: 'strong',
        label: '아무도 안 만나고 방에서 혼자만의 시간을 보내야 충전돼',
        react: '집 도착하자마자 문 닫고 침대에 눕는 그 행복, 완전 알지 🛌',
      },
    ],
  },
  {
    id: 'SN-1',
    axis: 'SN',
    weight: 0.92,
    text: '영화나 드라마 보고 나면 어떤 얘기를 제일 많이 해?',
    options: [
      {
        pole: 'S',
        intensity: 1.0,
        strength: 'strong',
        label: '인상 깊었던 장면·배우 연기·현실적인 디테일 얘기',
        react: '디테일 캐치 장인! 같이 보면 놓친 장면 다시 듣는 재미가 있겠다',
      },
      {
        pole: 'S',
        intensity: 0.55,
        strength: 'gentle',
        label: '줄거리랑 재밌었던 포인트 위주로, 가끔 결말 얘기도 곁들여',
        react: '핵심 장면 위주로 깔끔하게 감상 나누는 스타일이네!',
      },
      {
        pole: 'N',
        intensity: 0.55,
        strength: 'gentle',
        label: '장면도 좋지만 "왜 그런 선택을 했을까?" 의미를 같이 짚어봐',
        react: '인물 심리나 맥락을 자연스럽게 곱씹어보는 편이구나!',
      },
      {
        pole: 'N',
        intensity: 1.0,
        strength: 'strong',
        label: '숨은 복선·상징 해석이랑 "다른 결말이었으면?" 상상으로 밤새워',
        react: '오, 해석러! 영화 한 편으로 2시간 수다 떨 수 있는 타입이네 ✨',
      },
    ],
  },
  {
    id: 'TF-1',
    axis: 'TF',
    weight: 0.92,
    text: '중요한 결정을 내릴 때, 가장 먼저 떠올리는 기준은 뭐야?',
    options: [
      {
        pole: 'T',
        intensity: 1.0,
        strength: 'strong',
        label: '"객관적으로 뭐가 제일 합리적이고 효율적인 선택이지?"',
        react: '깔끔한 판단파! 기준이 명확하니까 결정이 흔들리지 않겠어',
      },
      {
        pole: 'T',
        intensity: 0.55,
        strength: 'gentle',
        label: '근거와 장단점을 먼저 따져보고, 마지막에 주변 상황도 체크해',
        react: '논리를 뼈대로 두고 상황까지 살피는 실용적인 균형이네!',
      },
      {
        pole: 'F',
        intensity: 0.55,
        strength: 'gentle',
        label: '현실 조건도 보지만, 결국 내 마음이 편하고 납득되는 쪽을 골라',
        react: '마음이 움직여야 진짜 후회 없는 선택이 되는 타입이구나 🍀',
      },
      {
        pole: 'F',
        intensity: 1.0,
        strength: 'strong',
        label: '"이 선택이 나랑 소중한 사람들 기분에 어떤 영향을 줄까?"',
        react: '주변의 온도를 먼저 살피는 마음, 그게 아무나 못 하는 거야',
      },
    ],
  },
  {
    id: 'JP-1',
    axis: 'JP',
    weight: 0.92,
    text: '마감이 일주일 남은 과제가 있으면 언제쯤 시작해?',
    options: [
      {
        pole: 'J',
        intensity: 1.0,
        strength: 'strong',
        label: '받은 날 바로 일정 쪼개서 마감 이틀 전엔 끝내놔',
        react: '갓생 그 자체… 마감 전날의 평화는 계획러의 특권이지!',
      },
      {
        pole: 'J',
        intensity: 0.55,
        strength: 'gentle',
        label: '중간쯤엔 대략 틀을 잡아두고, 마감 전에 여유 있게 마무리해',
        react: '너무 조급하지도, 밀리지도 않게 페이스를 잘 잡네 👍',
      },
      {
        pole: 'P',
        intensity: 0.55,
        strength: 'gentle',
        label: '머릿속으로만 구상하다가 이삼일 남았을 때 본격적으로 달려',
        react: '머릿속 예열을 충분히 했다가 집중해서 끝내는 편이구나!',
      },
      {
        pole: 'P',
        intensity: 1.0,
        strength: 'strong',
        label: '마감이 코앞에 닥쳐야 아드레날린이 솟으면서 진짜 시동이 걸려',
        react: 'ㅋㅋㅋ 마감 직전의 나 = 능력치 2배, 그 스릴 완전 알지!',
      },
    ],
  },

  // Round 3 (세부 디테일, weight 0.78)
  {
    id: 'EI-2',
    axis: 'EI',
    weight: 0.78,
    text: '단톡방에 메시지가 잔뜩 쌓여 있으면 보통 어떻게 해?',
    options: [
      {
        pole: 'E',
        intensity: 1.0,
        strength: 'strong',
        label: '바로 들어가서 리액션하고 새 주제까지 던지면서 대화 주도해',
        react: '단톡 지분율 최상위권이지? ㅋㅋ 대화가 재밌으니까!',
      },
      {
        pole: 'E',
        intensity: 0.55,
        strength: 'gentle',
        label: '재밌는 얘기 나오면 자연스럽게 끼어들어서 맞장구치는 편',
        react: '타이밍 좋게 웃음 포인트 챙겨주는 센스쟁이네!',
      },
      {
        pole: 'I',
        intensity: 0.55,
        strength: 'gentle',
        label: '대충 훑어보고 내 얘기나 필요한 질문에만 깔끔하게 답해',
        react: '핵심만 챙기고 에너지는 아끼는 스마트한 눈팅러지 🙂',
      },
      {
        pole: 'I',
        intensity: 1.0,
        strength: 'strong',
        label: '알림 꺼두고 나중에 한 번에 읽거나, 대부분 조용히 눈팅만 해',
        react: 'ㅋㅋ 조용히 다 보고는 있는 스타일, 완전 이해해!',
      },
    ],
  },
  {
    id: 'SN-2',
    axis: 'SN',
    weight: 0.78,
    text: '새로운 걸 배울 때, 어떤 방식이 머리에 제일 잘 들어와?',
    options: [
      {
        pole: 'S',
        intensity: 1.0,
        strength: 'strong',
        label: '구체적인 예제랑 매뉴얼 따라 직접 손으로 해보면서 익히기',
        react: '실전파네! 직접 해봐야 진짜 내 것이 되는 타입 👍',
      },
      {
        pole: 'S',
        intensity: 0.55,
        strength: 'gentle',
        label: '기본 예시를 먼저 보고 나면 전체 흐름도 자연스럽게 잡혀',
        react: '구체적인 사례에서 감을 딱 잡는 현실적인 학습법이네!',
      },
      {
        pole: 'N',
        intensity: 0.55,
        strength: 'gentle',
        label: '대략적인 구조부터 훑고 나서 필요한 부분만 디테일하게 파',
        react: '지도를 먼저 펼치고 길을 찾아가는 스타일이구나!',
      },
      {
        pole: 'N',
        intensity: 1.0,
        strength: 'strong',
        label: '전체 큰 그림과 근본 원리부터 이해해야 속이 시원해져',
        react: '오, 본질부터 꿰뚫는 스타일! 원리가 잡히면 응용이 빠르지 ✨',
      },
    ],
  },
  {
    id: 'TF-2',
    axis: 'TF',
    weight: 0.78,
    text: '회의나 팀플에서 내 아이디어에 솔직한 피드백이 들어오면?',
    options: [
      {
        pole: 'T',
        intensity: 1.0,
        strength: 'strong',
        label: '감정 빼고 내용만 봐! 근거가 맞으면 오히려 고맙고 바로 반영해',
        react: '프로페셔널 그 자체! 일과 감정을 깔끔하게 분리하네',
      },
      {
        pole: 'T',
        intensity: 0.55,
        strength: 'gentle',
        label: '살짝 아쉽긴 해도 논리적으로 납득되면 금방 수긍하는 편이야',
        react: '객관적인 시선으로 빠르게 정리할 줄 아는 타입이네!',
      },
      {
        pole: 'F',
        intensity: 0.55,
        strength: 'gentle',
        label: '내용은 알겠는데, 말투가 너무 차가우면 조금 신경이 쓰여',
        react: '맞아, 같은 말도 어떻게 건네느냐가 분위기엔 진짜 크지',
      },
      {
        pole: 'F',
        intensity: 1.0,
        strength: 'strong',
        label: '피드백 자체보다 상대 표정이나 말투가 마음에 오래 남아',
        react: '관계의 온도에 섬세하게 반응하는 편이구나, 그만큼 남도 잘 배려하지 🥹',
      },
    ],
  },
  {
    id: 'JP-2',
    axis: 'JP',
    weight: 0.78,
    text: '갑자기 약속이 취소돼서 3시간이 붕 떴어! 그때 기분은?',
    options: [
      {
        pole: 'J',
        intensity: 1.0,
        strength: 'strong',
        label: '짜둔 하루 계획이 틀어져서 살짝 찝찝하고 다시 일정부터 짜',
        react: '머릿속 시간표가 흐트러지는 느낌이지, 완전 이해해!',
      },
      {
        pole: 'J',
        intensity: 0.55,
        strength: 'gentle',
        label: '처음엔 조금 아쉽지만, 곧바로 밀린 할 일 하나 처리해버려',
        react: '예상 밖의 빈틈도 알차게 채우는 실행력이 멋지다 👍',
      },
      {
        pole: 'P',
        intensity: 0.55,
        strength: 'gentle',
        label: '잠깐 당황하다가 "음, 카페 갈까?" 하고 가볍게 전환해',
        react: '유연하게 기분 전환하는 센스가 좋네!',
      },
      {
        pole: 'P',
        intensity: 1.0,
        strength: 'strong',
        label: '오히려 좋아!! 갑자기 생긴 자유시간에 뭐 할지 신나서 설레',
        react: 'ㅋㅋ "오히려 좋아" 완전 즉흥파의 국룰 반응이야!',
      },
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
