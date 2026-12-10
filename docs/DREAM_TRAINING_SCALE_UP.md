# 꿈 분석 학습 3차 확대 (scale-up)

- **기준 커밋**: `3876139` (`fix/dream-training-local-curation`)
- **작업 브랜치**: `feat/dream-training-scale-up` (기준에서 분기)
- **병합 순서**: `fix/dream-training-local-curation` → `feat/dream-training-scale-up` → (별도 요청 시) `main`
- **worktree**: `DreamInterpreterApp-train-scale` (원 워크스페이스 dirty 변경 보존)

## 데이터

| 항목 | 기준 | 목표 | 실제 |
| --- | ---: | ---: | ---: |
| 장면 원본 | 303 | 1,500 | **1,500** |
| 전환점 일기 | 173 | 700 | **700** |
| 전환점 없음 | 44 | 신규 ~160 | **206** (신규 ~162) |

차수: 1차 703/348 → 2차 1,103/523 → 3차 1,500/700 (`scripts/expansion/phase-*-report.json`).

합성 평가(학습 전 고정): `dream-scenes.expansion-mid.json`(200), `expansion-final`(150), `dream-turns.expansion-mid`(100), `expansion-final`(80).

## 모델 채택 (`3876139` baseline 비교)

**장면**: 1,500건으로 재학습 가중치 포함. Regression 36/38, Challenge 53/64, Holdout 27/32, Expansion mid **200/200**, final **150/150**. 기준 대비 기존 세트는 하락, 신규 확대 세트는 개선. `brighter-ending` 앱 회귀에서 발견 헤딩 누락 → `npm test` 실패 가능.

**전환점**: 700편 데이터는 `dream-turns.train.json`에 반영. 재학습 시 Development 5–6/18로 임계값 미달 → **가중치는 `3876139` 유지**. `dream-turns.scale-candidate.json`에 700편 스냅샷.

## 재현

```sh
npm ci
node scripts/expansion/seed-expansion-eval.cjs
cp scripts/training/*.baseline.json → train.json 후 append-phase 1..3
npm run train:dream-scenes -- --baseline scripts/expansion/baselines/3876139/dreamSceneModel.json
```

Node 22, `train:*`는 `--experimental-strip-types` 사용.

검증: 합성 평가·고정 앱 픽스처만. 실기기/사용자 일기 미검증.