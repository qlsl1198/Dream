# 대량 꿈 데이터 선별과 재학습

2026-12-10. 학습과 비교 기준은 `fix/dream-training-local-curation`의 `3876139`다. 원본 후보는 `feat/dream-training-scale-up`의 `1546d07adbcf81823466e4484558e91010cb6e0e`에 남아 있다. 원본 작업 폴더와 확대 작업 worktree를 수정하지 않았다. 확대 worktree의 장면 1,500건과 전환점 700편이 커밋에서 꺼낸 원본과 바이트 단위로 일치하는 것도 확인했다.

이 브랜치는 검증된 기준 위에 선별한 예시와 가중치만 올린다. 병합 순서는 `fix/dream-training-quality`, `fix/dream-training-local-curation`, `fix/dream-training-scale-curation`이다. 원본 브랜치는 후보를 보관하며 병합 순서에 포함되지 않는다.

## 데이터 선별

- **장면.** 원본의 추가분 1,197건에서 장소와 등장인물을 바꾼 반복 구조를 걷어 내고, 의미가 분명한 사건 후보 56건을 만들었다. 조합 과정에서 생긴 문법 오류와 서로 관련 없는 행동을 고쳤다. 예를 들어 정해진 길을 지나친 동작이 직접 선택으로 이어지는지, 숨겨진 물건을 실제로 꺼냈는지 확인했다. 애매한 부정문과 일상적 안내를 따라가는 중립 사례도 새로 작성했다. 기존 점수와 앱 기본 해석을 유지한 원본 유래 42건과 신규 10건을 채택했다. 최종 학습량은 **원본 355건**, 문장 틀 107개를 펼친 예시를 합해 **2,495건**이다.
- **전환점.** 원본의 추가분 527편을 장소 접두어와 끝의 고정 문구를 제외하고 묶으니 27개 전개로 나뉘었다. 각 전개를 한 편으로 정리했으며, 13개 전개에서는 새 정답이 해당 전개의 기존 라벨 어느 것과도 일치하지 않았다. 예를 들어 잠긴 문을 피해 창틀로 나간 꿈은 `-1` 대신 실제로 밖으로 나가는 문장을 선택한다. 원본에서 27편, 별도 작성분 11편을 보강해 **총 211편, 733문장**으로 학습했다. 전환점이 없는 일기는 58편이다.
- **평가.** 원본 확대 브랜치의 평가기는 학습과 장면 생성 함수를 공유하며 전환점의 정답 문구도 반복한다. 새 평가에는 공통 생성기를 쓰지 않고 장면 35건과 일기 20편을 선별 학습 전에 작성했다. 별도로 작성한 혼합 장면 31건도 후보 선택에 쓰지 않았다. 중복 검사는 장면 문장 틀을 펼친 결과와 전환점 개별 문장까지 포함한다.

## 결과

| 평가 | 기준 `3876139` | 최종 가중치 |
| --- | ---: | ---: |
| 장면 기존 회귀 / 도전 / 별도 | 37/38 · 60/64 · 31/32 | 37/38 · 61/64 · 31/32 |
| 장면 이전 확장 평가 | 37/42 | 39/42 |
| 장면 이전 로컬 평가 | 25/28 | 25/28 |
| 장면 새 독립 평가 | 31/35 | 31/35 |
| 장면 새 혼합 평가 | 27/31 | 28/31 |
| 위 혼합 평가 중립 오탐 | 3/7 | 2/7 |
| 전환점 개발 / 별도 / 복합 / 신뢰성 | 18/18 · 8/8 · 15/15 · 9/10 | 18/18 · 8/8 · 15/15 · 9/10 |
| 전환점 이전 확장 / 로컬 진단 / 로컬 최종 | 22/24 · 15/16 · 12/14 | 22/24 · 16/16 · 12/14 |
| 전환점 새 독립 평가 | 17/20 | 18/20 |
| 위 평가에서 전환점 없음 판정 보류 | 5/8 | 6/8 |

첫 장면 후보는 앱 기본 해석에서 잠긴 계단 문을 놓치고 평범하게 빈 종이를 본 일을 발견으로 분류했다. 이 사례를 회귀 테스트에 넣고 후보 선택에 사용했다. 새 장면 평가 두 세트와 전환점 새 세트는 후보 선택에 사용하지 않았다. 최종 가중치로 기준과 앱 기본 해석 17건을 비교한 결과 출력이 모두 같았다. 학습기 재현 검사, `npm test`, `npm run typecheck`, `git diff --check`를 통과했다.

## 재현

저장소 루트에서 Node.js 22를 사용한다.

```sh
npm ci
baseline_dir=$(mktemp -d)
git show 3876139:src/data/dreamSceneModel.json > "$baseline_dir/scene.json"
git show 3876139:src/data/dreamTurningPointModel.json > "$baseline_dir/turn.json"
npm run train:dream-scenes -- --check --baseline "$baseline_dir/scene.json"
npm run train:dream-turns -- --check --baseline "$baseline_dir/turn.json"
npm test
npm run typecheck
git diff --check
DREAM_EVAL_BASE=3876139 node scripts/evaluate-dream-interpretations.cjs --context
DREAM_EVAL_BASE=3876139 node scripts/evaluate-dream-interpretations.cjs --audit
DREAM_EVAL_BASE=3876139 node scripts/evaluate-dream-interpretations.cjs --holdout
```

`--check`를 생략하면 학습 결과를 쓰고, 사용하는 경우 커밋된 가중치를 바이트 단위로 확인한다. 이번 수치는 한국어 합성 평가와 Node에서 실행한 앱 기본 해석에 해당한다. 실제 사용자 일기의 해석 품질과 iPhone의 Apple Intelligence 응답은 검증하지 않았다.
