export type TradeType =
  | '가설·비계'
  | '추락·개구부'
  | '장비·양중'
  | '전기·화재'
  | '통행·정리정돈';

export type ActionStatus = '시정요청' | '조치중' | '조치완료';

export type RiskGrade = '상' | '중' | '하';

export interface RiskEvaluation {
  frequency: 1 | 2 | 3;
  severity: 1 | 2 | 3;
  score: number;
  grade: RiskGrade;
  actionGuide: string;
}

export interface MarkupPoint {
  x: number;
  y: number;
}

export type MarkupTool = 'select' | 'circle' | 'rect' | 'arrow' | 'marker' | 'text';

export interface MarkupStyleProps {
  id: string;
  color: string;
  strokeWidth: number;
}

export type MarkupAnnotation =
  | ({ type: 'circle'; start: MarkupPoint; end: MarkupPoint } & MarkupStyleProps)
  | ({ type: 'rect'; start: MarkupPoint; end: MarkupPoint } & MarkupStyleProps)
  | ({ type: 'arrow'; start: MarkupPoint; end: MarkupPoint } & MarkupStyleProps)
  | ({ type: 'marker'; point: MarkupPoint; number: number } & MarkupStyleProps)
  | ({ type: 'text'; point: MarkupPoint; text: string } & MarkupStyleProps);

export interface SafetyInspection {
  id: string;
  docNumber: string;
  date: string; // YYYY-MM-DD
  zone: string;
  trade: TradeType;
  contractor: string;
  description: string;
  regulation: string;
  actionPlan: string;
  dueDate: string; // YYYY-MM-DD
  status: ActionStatus;
  frequency: 1 | 2 | 3;
  severity: 1 | 2 | 3;
  beforeImage: string; // URL, base64, or "svg:<key>"
  afterImage: string;  // URL, base64, or "svg:<key>" or ""
  beforeRawImage?: string;
  beforeMarkups?: MarkupAnnotation[];
  afterRawImage?: string;
  afterMarkups?: MarkupAnnotation[];
  completedAt?: string;
  actionVerifier?: string;
  actionSignature?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SiteSettings {
  siteName: string;
  docPrefix: string;
  departmentName: string;
}

export const TRADE_LIST: TradeType[] = [
  '가설·비계',
  '추락·개구부',
  '장비·양중',
  '전기·화재',
  '통행·정리정돈',
];

export const STATUS_LIST: ActionStatus[] = ['시정요청', '조치중', '조치완료'];

export const ZONE_PRESETS: string[] = [
  '101동 지상 5층 외벽',
  '102동 지하 1층 슬래브',
  '103동 1층 전기실 앞',
  '201동 옥상층 양중구간',
  '주출입구 가설통로',
  '지하 2층 주차장 램프',
];

export interface RegulationTemplate {
  article: string;
  summary: string;
  recommendedAction: string;
}

export const TRADE_REGULATIONS: Record<TradeType, RegulationTemplate[]> = {
  '가설·비계': [
    {
      article: '산업안전보건기준에 관한 규칙 제56조(작업발판의 구조) 및 제58조',
      summary: '비계 작업발판 폭 40cm 이상, 틈새 3cm 이하 유지 및 상·중간 안전난간·발끝막이판(10cm 이상) 설치',
      recommendedAction: '누락된 중간 안전난간대 및 발끝막이판 즉시 보강 체결, 수직보호망 결속 상태 전수 점검',
    },
    {
      article: '산업안전보건기준에 관한 규칙 제60조(강관비계의 구조)',
      summary: '강관비계 벽이음 및 가새 설치 기준 준수, 조립·해체 시 체결 클램프 풀림 방지 조치',
      recommendedAction: '벽이음 앵커 간격 확인 및 풀린 클램프 토크 재체결 완료',
    },
  ],
  '추락·개구부': [
    {
      article: '산업안전보건기준에 관한 규칙 제43조(개구부 등의 방호 조치)',
      summary: '슬래브·피트 개구부는 추락 위험 방지를 위해 견고한 덮개 고정 설치 또는 표준 안전난간 설치',
      recommendedAction: '충분한 강도의 덮개(고정볼트 체결) 및 개구부 표지판 설치, 주위 안전난간 보강',
    },
    {
      article: '산업안전보건기준에 관한 규칙 제42조(추락의 방지)',
      summary: '높이 2m 이상 단부·고소작업 구역에 안전난간 설치 및 안전대 부착설비 확보',
      recommendedAction: '개구부·단부 안전난간(상부 90~120cm, 중간 45~60cm) 설치 및 추락위험 표지 부착',
    },
  ],
  '장비·양중': [
    {
      article: '산업안전보건기준에 관한 규칙 제134조(양중기 등 해지장치) 및 제168조',
      summary: '크레인·호이스트 인양 훅 해지장치 정상 작동 유지 및 손상된 와이어로프·섬유슬링 즉시 폐기',
      recommendedAction: '파손된 훅 해지장치 즉시 신품 교체 및 인증 샤클·인양벨트 점검 후 작업 재개',
    },
    {
      article: '산업안전보건기준에 관한 규칙 제171조(전도 등의 방지) 및 제40조(신호)',
      summary: '이동식 크레인 아웃리거 최대 인출 및 지반 보강판 설치, 전담 신호수 배치 및 하부 출입통제',
      recommendedAction: '인양 반경 내 라바콘·접근금지 표지판 설치 및 전담 신호수 무전기 교신 체계 확립',
    },
  ],
  '전기·화재': [
    {
      article: '산업안전보건기준에 관한 규칙 제304조(누전차단기) 및 제311조(충전부 방호)',
      summary: '가설 분전반 외함 접지·시건장치 유지, 감전 방지용 누전차단기(30mA/0.03s) 설치 및 전선 바닥 침수·손상 방지',
      recommendedAction: '분전반 도어 시건 및 절연 내함 정리, 바닥 전선 공중 가설(절연 행거) 및 소화기 비치',
    },
    {
      article: '산업안전보건기준에 관한 규칙 제241조(화재의 위험이 있는 작업의 장소 등)',
      summary: '용접·용단 화기작업 반경 11m 이내 가연물 제거, 불티비산방지포 및 분말소화기 2대 이상 배치',
      recommendedAction: '작업 주변 가연물 격리, 불티비산방지덮개 설치 및 소화기 압력게이지 정상 여부 확인',
    },
  ],
  '통행·정리정돈': [
    {
      article: '산업안전보건기준에 관한 규칙 제22조(통로의 확보) 및 제23조(통로의 조명)',
      summary: '근로자 통로 내 자재·폐기물 적치 금지, 유효폭 80cm 이상 확보 및 75럭스 이상 작업조도 유지',
      recommendedAction: '통로 적치 자재 지정 야적장으로 즉시 이적, 임시 LED 투광등 증설 및 보행선 구획 정리',
    },
    {
      article: '산업안전보건기준에 관한 규칙 제3조(전도의 방지)',
      summary: '작업장 바닥 물기·기름·잔재물 제거 및 돌출 철근·볼트 보호캡 설치',
      recommendedAction: '바닥 잔재물 청소, 미끄럼 방지 매트 포설 및 돌출부 안전캡 설치',
    },
  ],
};

export function evaluateRisk(frequency: 1 | 2 | 3, severity: 1 | 2 | 3): RiskEvaluation {
  const score = frequency * severity;
  if (score >= 6) {
    return {
      frequency,
      severity,
      score,
      grade: '상',
      actionGuide: '즉시 작업중지 및 개선',
    };
  }
  if (score >= 3) {
    return {
      frequency,
      severity,
      score,
      grade: '중',
      actionGuide: '기한 내 개선',
    };
  }
  return {
    frequency,
    severity,
    score,
    grade: '하',
    actionGuide: '일상 관리',
  };
}

export const FREQUENCY_LABELS: Record<1 | 2 | 3, { title: string; desc: string }> = {
  1: { title: '1 · 낮음', desc: '발생 가능성 드묾' },
  2: { title: '2 · 보통', desc: '작업 중 가끔 발생' },
  3: { title: '3 · 높음', desc: '빈번·상시 노출' },
};

export const SEVERITY_LABELS: Record<1 | 2 | 3, { title: string; desc: string }> = {
  1: { title: '1 · 경미', desc: '아차사고·현장처치' },
  2: { title: '2 · 보통', desc: '휴업·병원치료 재해' },
  3: { title: '3 · 중대', desc: '사망·영구장애 위험' },
};
