# 드림로그 꿈 분석 학습 인수인계

기준은 2026-12-10의 원격 `main` (`7ad8bb0`)이다. 신규 작업은 최신 `origin/main`에서 시작한다. 학습은 저장소의 한국어 합성 예시로 두 온디바이스 보조 모델의 가중치를 생성하는 과정이다. Apple Foundation Models는 앱이 원문 발췌를 전달하는 시스템 모델이며 가중치는 고정되어 있다. 앱 내 개인화에는 기기의 일기 맥락이 쓰인다. 학습 파일과 평가 예시는 합성 텍스트로 작성하고 실제 일기, 식별 정보, 기기 로그 및 비밀 값은 저장소에 넣지 않는다.

## 어떤 데이터를 수정할지

| 증상 | 수정 시작점 | 생성 결과 및 앱 연결 |
| --- | --- | --- |
| 쫓김, 막힘, 작별 등 장면을 잘못 분류하거나 중립 문장에 장면을 붙임 | `scripts/training/dream-scenes.train.json`, 필요한 경우 `dream-scenes.variants.json` | `src/data/dreamSceneModel.json`을 `src/services/DreamInterpreter.ts`가 읽음 |
| 긴 꿈의 중심 변화를 놓치거나 별다른 변화가 없는 꿈에서 문장을 억지로 고름 | `scripts/training/dream-turns.train.json` | `src/data/dreamTurningPointModel.json`을 `src/services/DreamNarrative.ts`가 읽음 |
| 장면과 전환점은 맞지만 최종 해석이 행동의 부정을 뒤집거나 원문에 없는 결말을 덧붙임 | `src/utils/dreamEventPolarity.ts`, `src/services/LocalAIService.ts`와 원문 검증 경로 확인. `scripts/test.cjs`에 실패를 재현 | 보조 모델 점수와 최종 응답의 근거 연결을 각각 확인 |

### 장면 분류

- 데이터는 라벨별 문자열 배열이다. 모든 장면 데이터 파일에서 키 순서를 `escape`, `blocked`, `reunion`, `farewell`, `discovery`, `agency`, `neutral`로 유지한다.
- 라벨은 각각 쫓김·회피, 막힘, 재회, 작별, 발견, 직접 선택, 중립이다. 물건·장소 이름보다 실제로 일어난 행동으로 분류한다. 예를 들어 문을 지나가며 보기만 한 경우와 문이 열리지 않아 길이 막힌 경우를 함께 만든다.
- 반복해도 유효한 표현은 variants에 `{표현 A|표현 B}` 형식으로 추가한다. 스크립트가 선택지를 조합하며, 한 문장 틀의 총 가중치는 변형 수와 관계없이 원본 2건과 같다. 틀만 늘리기보다 다른 행동, 어순, 길이, 결말을 직접 작성한다.
- 평가는 `dream-scenes.eval.json`(회귀), `dream-scenes.challenge.json`(혼동 사례), `dream-scenes.holdout.json`(별도 검증)에 있다. 한국어 NFC와 양끝 공백 제거 후 학습·평가 간 완전히 같은 문장을 스크립트가 검출한다.

### 전환점 선택

- 각 행은 `[정답 인덱스, "첫 문장", "둘째 문장", ...]` 형식이다. 인덱스는 0부터 시작한다. 예를 들어 `[1, "빈 승강장에서 안내판을 보고 있었다.", "열차가 멈추자 내가 잡고 있던 표가 사라졌다.", "뒤쪽 의자에 빛이 비쳤다."]`에서 둘째 문장이 정답이다. 꿈의 흐름이 바뀌는 문장이 없으면 `-1`이다.
- 첫 문장이나 마지막 문장이 전환인 사례, 묘사 중에 배경만 변하는 사례, 상상·인용·시도와 실제 행동이 한 꿈에 섞인 사례를 넣는다. 한 일기는 하나의 세트에 둔다.
- 평가는 `dream-turns.eval.json`(개발), `dream-turns.final.json`(기존 별도 검증), `dream-turns.audit.json`(복합 장면 점검), `dream-turns.reliability-final.json`(최종 신뢰성 검증)에 있다. 스크립트는 전체 세트에서 똑같은 문장을 검출한다.

두 모델 모두 평가에 있는 예시나 그 말투만 바꾼 변형을 학습에 복사하지 않는다. 혼동이 발견되면 같은 실패 유형을 다른 인물·상황·행동으로 새로 작성한다. 최종 평가까지 보면서 튜닝했다면 그 결과는 개발 평가로 기록하고, 비교를 위해 새 합성 예시를 별도로 작성한다.

## 재학습과 검증

저장소 루트에서 Node.js 22를 사용한다. 변경하기 전에 `npm test` 출력의 기준 점수를 저장하고 합성 입력으로 문제를 재현한다.

```sh
node --version
npm ci
npm test

# 데이터 수정 후 해당 모델을 재학습한다. 두 모델 모두 수정했다면 두 줄을 실행한다.
npm run train:dream-scenes
npm run train:dream-turns

npm test
npm run typecheck
git diff --check
```

- 재학습 스크립트는 평가 기준을 통과하면 JSON을 저장한다. `npm test`는 두 학습을 `--check` 모드로 재현해 체크인한 JSON과 바이트 단위로 비교하고 앱 회귀도 검사한다. JSON 가중치는 스크립트로 갱신한다.
- 장면의 데이터 변경을 비교할 때는 수정 전에 `git show HEAD:src/data/dreamSceneModel.json > /tmp/dream-scene-before.json`으로 가중치를 보존한다. 재학습 후 `npm run train:dream-scenes -- --check --baseline /tmp/dream-scene-before.json`을 실행하면 같은 평가 예시에서 이전 가중치와 비교한다. 분류 코드도 바꿨다면 이전 커밋의 점수도 별도로 남긴다.
- 장면은 전체·라벨별 정답, 놓친 장면 후보, 중립 오탐을 확인한다. 전환점은 첫 번째 예측의 정답 건수, 중간 문장 선택 기준, 그리고 전환점 없음 보류 건수를 확인한다. 임계치만 낮춰 통과시키면 기존 회귀를 놓칠 수 있다.
- Apple Intelligence 지원 Mac에서 기기 모델 응답까지 확인해야 한다면 `node scripts/evaluate-dream-interpretations.cjs --live --audit`를 쓴다. 비교에 사용하는 Git 커밋이 로컬에 있어야 한다. iPhone 결과가 필요하면 실기기에서 새 일기 분석과 앨범의 **이 꿈 다시 분석하기**를 실행하고 지원 여부, 생성 응답, 기본 해석 사용 여부를 기록한다.

## 기준 수치와 인계 방법

| 모델 | 기준 데이터 규모 | 합성 평가 기준 수치 |
| --- | --- | --- |
| 장면 | 원본 140건, 문장 틀 107개, 펼친 예시를 합해 2,280건 | 회귀 36/38, 도전 58/64, 별도 29/32. 도전 중립 오탐 3건 |
| 전환점 | 합성 일기 73편, 문장 283개 | 개발 17/18, 기존 별도 8/8, 복합 점검 15/15, 최종 9/10. 최종 세트의 전환점 없음 보류 3/4 |

수치는 [장면 학습 기록](PRETRAINED_DREAM_SCENES.md)과 [원문·전환점 분석 기록](CONTEXTUAL_DREAM_ANALYSIS.md)의 합성 평가 기준이며, 이번 인수인계에서 모두 재현했다. Node.js 22.23.3에서 두 재학습 명령, 장면 기준 가중치 비교, `npm test`, `npm run typecheck`, `git diff --check`를 실행했다. 두 가중치 JSON은 기존 파일과 바이트 단위로 같다. 이번 작업의 검증 범위는 합성 데이터와 자동 검사다. Apple 기기 모델의 응답, iPhone 실기기 및 실제 사용자 일기의 정확도는 확인하지 않았다.

다음 작업자는 `fix/<오분류>` 또는 `feat/<데이터-보강>` 브랜치에서 수정하고, 변경한 데이터와 해당 생성 JSON을 함께 커밋한다. 작업 결과에 기준 커밋, 재현한 증상, 추가 사례 수와 의도, 평가 전후 점수, 실패 사례와 보류 건수, 실기기 확인 여부, 다음 첫 작업을 남긴다. 선행 브랜치가 있으면 기반과 병합 순서를 함께 적는다. 푸시와 병합은 [AGENTS.md](../AGENTS.md)를 따른다.
