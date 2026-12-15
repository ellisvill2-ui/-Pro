import { SafetyInspection, SiteSettings } from '../types/safety';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  siteName: '판교 제2테크노밸리 복합시설 신축공사',
  docPrefix: 'SP-2026',
  departmentName: '안전보건관리팀',
};

export const SAMPLE_PHOTO_PRESETS = {
  scaffoldBefore: '/src/assets/images/scaffold_before_1797344559347.jpg',
  scaffoldAfter: '/src/assets/images/scaffold_after_1797344559143.jpg',
  openingBefore: '/src/assets/images/opening_before_1797344558277.jpg',
  openingAfter: '/src/assets/images/opening_after_1797344560361.jpg',
  electricalBefore: '/src/assets/images/electrical_before_1797344558888.jpg',
  electricalAfter: '/src/assets/images/electrical_after_1797344560809.jpg',
  craneBefore: 'svg:crane_before',
  craneAfter: 'svg:crane_after',
  passageBefore: 'svg:passage_before',
  passageAfter: 'svg:passage_after',
} as const;

export const INITIAL_SAMPLE_INSPECTIONS: SafetyInspection[] = [
  {
    id: 'insp-sample-001',
    docNumber: 'SP-2026-001',
    date: '2026-12-14',
    zone: '101동 지상 5층 외벽 시스템비계',
    trade: '가설·비계',
    contractor: '(주)태성가설산업',
    description:
      '외부 작업발판 구간 상부·중간 안전난간 일부 미설치 및 발끝막이판(10cm 이상) 누락, 고정 클램프 풀림 상태 확인.',
    regulation:
      '산업안전보건기준에 관한 규칙 제56조(작업발판의 구조) 및 제58조: 비계 작업발판 단부 상·중간 안전난간 및 발끝막이판 설치 의무',
    actionPlan:
      '누락 구간 2단 안전난간대 및 황색 철제 발끝막이판 체결 완료, 수직보호망 결속 및 클램프 토크 점검 후 작업 재개 승인.',
    dueDate: '2026-12-14',
    status: '조치완료',
    frequency: 3,
    severity: 3,
    beforeImage: SAMPLE_PHOTO_PRESETS.scaffoldBefore,
    afterImage: SAMPLE_PHOTO_PRESETS.scaffoldAfter,
    completedAt: '2026-12-14 15:20',
    actionVerifier: '안전보건관리팀 확인 · (주)태성가설 소장(인)',
    createdAt: '2026-12-14T08:40:00.000Z',
    updatedAt: '2026-12-14T15:20:00.000Z',
  },
  {
    id: 'insp-sample-002',
    docNumber: 'SP-2026-002',
    date: '2026-12-14',
    zone: '102동 지하 1층 설비 피트 개구부',
    trade: '추락·개구부',
    contractor: '(주)한울철근콘크리트',
    description:
      '지하 1층 바닥 슬래브 사각 개구부(1.4m × 1.4m) 덮개 및 주변 안전난간 미설치 상태로 근로자 이동 동선 인접 추락 위험.',
    regulation:
      '산업안전보건기준에 관한 규칙 제43조(개구부 등의 방호 조치): 추락 위험 개구부 견고한 덮개 고정 및 위험 표지판 설치',
    actionPlan:
      '고하중용 체크무늬 강판 덮개 앵커볼트 고정 설치 및 4면 황색 안전난간·개구부 주의 표지판 부착 완료.',
    dueDate: '2026-12-14',
    status: '조치완료',
    frequency: 3,
    severity: 3,
    beforeImage: SAMPLE_PHOTO_PRESETS.openingBefore,
    afterImage: SAMPLE_PHOTO_PRESETS.openingAfter,
    completedAt: '2026-12-14 16:45',
    actionVerifier: '안전보건관리팀 확인 · (주)한울콘크리트 소장(인)',
    createdAt: '2026-12-14T09:15:00.000Z',
    updatedAt: '2026-12-14T16:45:00.000Z',
  },
  {
    id: 'insp-sample-003',
    docNumber: 'SP-2026-003',
    date: '2026-12-15',
    zone: '103동 1층 가설 분전반 구역',
    trade: '전기·화재',
    contractor: '(주)한빛기전엔지니어링',
    description:
      '가설 분전반 외함 도어 개방 방치 및 바닥 습윤 구간 전원 케이블 무질서 포설, 인근 분말 소화기 미비치 상태.',
    regulation:
      '산업안전보건기준에 관한 규칙 제304조(누전차단기) 및 제311조(충전부 방호): 분전반 시건장치 유지, 전선 바닥 침수 방지 및 소화설비 비치',
    actionPlan:
      '방수형 분전반 외함 도어 시건 및 케이블 트레이 상부 공중 가설 정리 완료, ABC 분말소화기(3.3kg) 측면에 고정 비치.',
    dueDate: '2026-12-15',
    status: '조치완료',
    frequency: 2,
    severity: 3,
    beforeImage: SAMPLE_PHOTO_PRESETS.electricalBefore,
    afterImage: SAMPLE_PHOTO_PRESETS.electricalAfter,
    completedAt: '2026-12-15 11:30',
    actionVerifier: '전기안전 담당 확인 · (주)한빛기전 소장(인)',
    createdAt: '2026-12-15T08:10:00.000Z',
    updatedAt: '2026-12-15T11:30:00.000Z',
  },
  {
    id: 'insp-sample-004',
    docNumber: 'SP-2026-004',
    date: '2026-12-15',
    zone: '201동 지상부 자재 양중구간',
    trade: '장비·양중',
    contractor: '(주)대명중기산업',
    description:
      '이동식 크레인 보조 훅 해지장치 스프링 파손으로 개방 상태 유지 및 양중 반경 하부 출입통제선 미설치.',
    regulation:
      '산업안전보건기준에 관한 규칙 제134조(양중기 등 해지장치) 및 제171조: 훅 해지장치 정상 기능 유지 및 인양 하부 출입금지 구획',
    actionPlan:
      '인양 작업 즉시 중지 후 훅 해지장치 신품 교체 진행 중, 양중 반경 내 안전펜스 및 신호수 배치 예정.',
    dueDate: '2026-12-15',
    status: '시정요청',
    frequency: 2,
    severity: 3,
    beforeImage: SAMPLE_PHOTO_PRESETS.craneBefore,
    afterImage: '',
    createdAt: '2026-12-15T09:50:00.000Z',
    updatedAt: '2026-12-15T09:50:00.000Z',
  },
  {
    id: 'insp-sample-005',
    docNumber: 'SP-2026-005',
    date: '2026-12-15',
    zone: '주출입구 가설통로 및 지하 램프',
    trade: '통행·정리정돈',
    contractor: '(주)서진설비건설',
    description:
      '근로자 주요 가설 통로 내 배관 자재 및 목재 잔재물 적치로 유효 보행폭 협소(50cm 미만), 야간 조명 조도 미흡.',
    regulation:
      '산업안전보건기준에 관한 규칙 제22조(통로의 확보) 및 제23조(통로의 조명): 통로 유효폭 80cm 이상 확보 및 75럭스 이상 조도 유지',
    actionPlan:
      '적치 자재 지정 야적장 이적 작업 중, LED 임시 작업등 2개소 추가 설치 및 보행 안전선 도색 계획.',
    dueDate: '2026-12-16',
    status: '조치중',
    frequency: 2,
    severity: 2,
    beforeImage: SAMPLE_PHOTO_PRESETS.passageBefore,
    afterImage: SAMPLE_PHOTO_PRESETS.passageAfter,
    createdAt: '2026-12-15T10:30:00.000Z',
    updatedAt: '2026-12-15T13:10:00.000Z',
  },
];
