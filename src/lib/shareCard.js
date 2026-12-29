// HTML5 Canvas PNG 공유 카드 생성기 ($0 순수 클라이언트 렌더링)

import { PERSONAS, getTemperament } from './personas.js'

// Canvas용 에디토리얼 캐릭터 초상화 배지 (PNG 공유 카드 내 일러스트 렌더링)
function drawCharacterPortrait(ctx, mbti, cx, cy, r) {
  const temp = getTemperament(mbti)
  ctx.save()

  // 원형 배경 프레임
  ctx.fillStyle = 'rgba(255,255,255,0.22)'
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = temp.accentSoft
  ctx.beginPath()
  ctx.arc(cx, cy, r * 0.86, 0, Math.PI * 2)
  ctx.fill()

  // 클리핑 영역
  ctx.beginPath()
  ctx.arc(cx, cy, r * 0.86, 0, Math.PI * 2)
  ctx.clip()

  // 어깨/의상
  ctx.fillStyle = temp.accentDeep
  ctx.beginPath()
  ctx.ellipse(cx, cy + r * 0.72, r * 0.56, r * 0.42, 0, Math.PI, Math.PI * 2)
  ctx.fill()

  // 목
  ctx.fillStyle = '#f4d7be'
  ctx.fillRect(cx - r * 0.12, cy + r * 0.24, r * 0.24, r * 0.22)

  // 얼굴
  ctx.fillStyle = '#fde8d7'
  ctx.beginPath()
  ctx.arc(cx, cy - r * 0.02, r * 0.38, 0, Math.PI * 2)
  ctx.fill()

  // 헤어 실루엣 (기질/E-I 기반 변주)
  ctx.fillStyle = temp.code === 'NT' || temp.code === 'SJ' ? '#1e293b' : '#4a3228'
  ctx.beginPath()
  ctx.arc(cx, cy - r * 0.14, r * 0.4, Math.PI * 0.95, Math.PI * 2.05)
  ctx.fill()

  // 눈
  ctx.fillStyle = '#1f2328'
  ctx.beginPath()
  ctx.arc(cx - r * 0.14, cy - r * 0.02, r * 0.055, 0, Math.PI * 2)
  ctx.arc(cx + r * 0.14, cy - r * 0.02, r * 0.055, 0, Math.PI * 2)
  ctx.fill()

  // 안경(INTJ/INTP/ISTJ) 또는 미소
  if (mbti === 'INTJ' || mbti === 'INTP' || mbti === 'ISTJ') {
    ctx.strokeStyle = temp.accentDeep
    ctx.lineWidth = Math.max(2, r * 0.04)
    ctx.strokeRect(cx - r * 0.27, cy - r * 0.1, r * 0.22, r * 0.16)
    ctx.strokeRect(cx + r * 0.05, cy - r * 0.1, r * 0.22, r * 0.16)
  }

  // 입
  ctx.strokeStyle = '#1f2328'
  ctx.lineWidth = Math.max(2, r * 0.045)
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(cx, cy + r * 0.1, r * 0.12, 0.15 * Math.PI, 0.85 * Math.PI)
  ctx.stroke()

  ctx.restore()
}

function roundRect(ctx, x, y, w, h, r) {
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
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ')
  const lines = []
  let line = ''
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = w
    } else {
      line = test
    }
  }
  if (line) lines.push(line)
  return lines
}

export function renderShareCardCanvas({ mbti, details = [] }) {
  const p = PERSONAS[mbti]
  const temp = getTemperament(mbti)
  const canvas = document.createElement('canvas')
  canvas.width = 900
  canvas.height = 1125
  const ctx = canvas.getContext('2d')

  // 배경
  ctx.fillStyle = '#faf9f6'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // 상단 컬러 밴드
  const grad = ctx.createLinearGradient(0, 0, 900, 320)
  grad.addColorStop(0, temp.accent)
  grad.addColorStop(1, temp.accentDeep)
  ctx.fillStyle = grad
  roundRect(ctx, 48, 48, 804, 340, 32)
  ctx.fill()

  // 우측 에디토리얼 캐릭터 초상화 배지
  drawCharacterPortrait(ctx, mbti, 720, 218, 102)

  // 상단 배지
  ctx.fillStyle = 'rgba(255,255,255,0.2)'
  roundRect(ctx, 88, 88, 220, 42, 21)
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.font = '700 20px "Pretendard Variable", Pretendard, -apple-system, sans-serif'
  ctx.fillText(`${temp.code} · ${temp.label}`, 112, 116)

  // MBTI 대형 타이틀
  ctx.fillStyle = '#ffffff'
  ctx.font = '800 96px "Pretendard Variable", Pretendard, -apple-system, sans-serif'
  ctx.fillText(mbti, 88, 245)

  // 페르소나 부제
  ctx.fillStyle = 'rgba(255,255,255,0.92)'
  ctx.font = '600 28px "Pretendard Variable", Pretendard, -apple-system, sans-serif'
  ctx.fillText(`AI 단짝 페르소나 · ${p.name}`, 88, 305)
  ctx.font = '500 21px "Pretendard Variable", Pretendard, -apple-system, sans-serif'
  ctx.fillStyle = 'rgba(255,255,255,0.78)'
  ctx.fillText(temp.subtitle, 88, 344)

  // 해석 본문 카드
  ctx.fillStyle = '#ffffff'
  roundRect(ctx, 48, 420, 804, 150, 24)
  ctx.fill()
  ctx.strokeStyle = '#e7e5e0'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.fillStyle = '#1f2328'
  ctx.font = '600 26px "Pretendard Variable", Pretendard, -apple-system, sans-serif'
  const lines = wrapText(ctx, p.blurb, 720)
  lines.slice(0, 3).forEach((ln, i) => {
    ctx.fillText(ln, 88, 482 + i * 40)
  })

  // 4축 양극 스펙트럼 섹션
  ctx.fillStyle = '#ffffff'
  roundRect(ctx, 48, 600, 804, 390, 24)
  ctx.fill()
  ctx.strokeStyle = '#e7e5e0'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.fillStyle = '#57606a'
  ctx.font = '700 22px "Pretendard Variable", Pretendard, -apple-system, sans-serif'
  ctx.fillText('4축 성향 스펙트럼', 88, 654)

  details.forEach((d, idx) => {
    const y = 716 + idx * 68
    ctx.font = '800 26px "Pretendard Variable", Pretendard, -apple-system, sans-serif'
    ctx.fillStyle = d.dominant === d.poles[0] && !d.uncertain ? temp.accent : '#8c959f'
    ctx.fillText(d.poles[0], 88, y + 8)

    ctx.fillStyle = d.dominant === d.poles[1] && !d.uncertain ? temp.accent : '#8c959f'
    ctx.fillText(d.poles[1], 710, y + 8)

    // 트랙
    const tx = 136
    const tw = 550
    ctx.fillStyle = '#efede8'
    roundRect(ctx, tx, y - 8, tw, 16, 8)
    ctx.fill()

    // 중앙선
    ctx.fillStyle = '#c8c4bc'
    ctx.fillRect(tx + tw / 2 - 1, y - 13, 2, 26)

    // 마커
    const mx = tx + (tw * d.position) / 100
    ctx.fillStyle = temp.accent
    ctx.beginPath()
    ctx.arc(mx, y, 13, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(mx, y, 5, 0, Math.PI * 2)
    ctx.fill()

    // 퍼센트
    ctx.fillStyle = '#1f2328'
    ctx.font = '700 22px "Pretendard Variable", Pretendard, -apple-system, sans-serif'
    ctx.fillText(`${d.pct}%`, 756, y + 7)
  })

  // 하단 워터마크
  ctx.fillStyle = '#7c7a74'
  ctx.font = '600 20px "Pretendard Variable", Pretendard, -apple-system, sans-serif'
  ctx.fillText('MBTI Persona Chat · 수다 떨듯 대화로 알아보는 내 성격 유형', 88, 1060)

  return canvas
}

export function downloadShareCard({ mbti, details }) {
  const canvas = renderShareCardCanvas({ mbti, details })
  const url = canvas.toDataURL('image/png')
  const a = document.createElement('a')
  a.href = url
  a.download = `mbti-${mbti}-card.png`
  document.body.appendChild(a)
  a.click()
  a.remove()
  return url
}

export function renderCompatibilityCardCanvas(report) {
  const { typeA, typeB, personaA, personaB, temperamentA, temperamentB, score, archetype, temperamentSubtitle, synergies = [] } =
    report
  const canvas = document.createElement('canvas')
  canvas.width = 900
  canvas.height = 1125
  const ctx = canvas.getContext('2d')

  // 배경
  ctx.fillStyle = '#faf9f6'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // 상단 듀얼 컬러 밴드
  const grad = ctx.createLinearGradient(48, 48, 852, 400)
  grad.addColorStop(0, temperamentA.accent)
  grad.addColorStop(1, temperamentB.accent)
  ctx.fillStyle = grad
  roundRect(ctx, 48, 48, 804, 370, 32)
  ctx.fill()

  // 상단 라벨
  ctx.fillStyle = 'rgba(255,255,255,0.22)'
  roundRect(ctx, 88, 86, 268, 40, 20)
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.font = '700 18px "Pretendard Variable", Pretendard, -apple-system, sans-serif'
  ctx.fillText('2-PERSON CHEMISTRY REPORT', 108, 112)

  // 두 유형 + ×
  ctx.fillStyle = '#ffffff'
  ctx.font = '800 78px "Pretendard Variable", Pretendard, -apple-system, sans-serif'
  ctx.fillText(`${typeA}  ×  ${typeB}`, 88, 224)

  // 페르소나 이름
  ctx.fillStyle = 'rgba(255,255,255,0.92)'
  ctx.font = '600 25px "Pretendard Variable", Pretendard, -apple-system, sans-serif'
  ctx.fillText(`${personaA.name} (${temperamentA.label})  ·  ${personaB.name} (${temperamentB.label})`, 88, 276)

  // 점수 배지
  ctx.fillStyle = 'rgba(255,255,255,0.18)'
  roundRect(ctx, 88, 308, 724, 76, 20)
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.font = '800 42px "Pretendard Variable", Pretendard, -apple-system, sans-serif'
  ctx.fillText(`${score}%`, 114, 360)
  ctx.font = '700 26px "Pretendard Variable", Pretendard, -apple-system, sans-serif'
  ctx.fillText(archetype, 244, 355)

  // 기질 조합 요약 카드
  ctx.fillStyle = '#ffffff'
  roundRect(ctx, 48, 446, 804, 114, 24)
  ctx.fill()
  ctx.strokeStyle = '#e7e5e0'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.fillStyle = '#57606a'
  ctx.font = '700 19px "Pretendard Variable", Pretendard, -apple-system, sans-serif'
  ctx.fillText('CHEMISTRY ARCHETYPE', 88, 488)
  ctx.fillStyle = '#1f2328'
  ctx.font = '700 26px "Pretendard Variable", Pretendard, -apple-system, sans-serif'
  ctx.fillText(temperamentSubtitle, 88, 530)

  // 시너지 3포인트 카드
  ctx.fillStyle = '#ffffff'
  roundRect(ctx, 48, 588, 804, 412, 24)
  ctx.fill()
  ctx.strokeStyle = '#e7e5e0'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.fillStyle = '#57606a'
  ctx.font = '700 21px "Pretendard Variable", Pretendard, -apple-system, sans-serif'
  ctx.fillText('시너지 포인트 3', 88, 638)

  synergies.slice(0, 3).forEach((s, idx) => {
    const y = 688 + idx * 104
    ctx.fillStyle = temperamentA.accent
    ctx.font = '800 22px "Pretendard Variable", Pretendard, -apple-system, sans-serif'
    ctx.fillText(`0${idx + 1}  ${s.title}`, 88, y)

    ctx.fillStyle = '#3f4752'
    ctx.font = '500 19px "Pretendard Variable", Pretendard, -apple-system, sans-serif'
    const lines = wrapText(ctx, s.detail, 720)
    lines.slice(0, 2).forEach((ln, li) => {
      ctx.fillText(ln, 88, y + 32 + li * 28)
    })
  })

  // 하단 워터마크
  ctx.fillStyle = '#7c7a74'
  ctx.font = '600 20px "Pretendard Variable", Pretendard, -apple-system, sans-serif'
  ctx.fillText('MBTI Persona Chat · 친구와 함께 보는 2인 궁합 리포트', 88, 1062)

  return canvas
}

export function downloadCompatibilityCard(report) {
  const canvas = renderCompatibilityCardCanvas(report)
  const url = canvas.toDataURL('image/png')
  const a = document.createElement('a')
  a.href = url
  a.download = `mbti-pair-${report.typeA}-${report.typeB}.png`
  document.body.appendChild(a)
  a.click()
  a.remove()
  return url
}
