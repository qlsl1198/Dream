# 한국어 꿈 장면 모델 사전 학습

일기가 비어 있는 첫 실행에서도 꿈의 사건에 따라 해석 질문이 달라지게 한다. 한국어 합성 꿈 예시로 쫓김·회피, 막힘, 재회, 작별, 발견, 선택과 중립을 분류하는 모델을 학습하고 앱 번들에 포함했다.

## 학습 데이터

- `scripts/training/dream-scenes.train.json`에 직접 작성한 합성 예시 140개가 있다.
- `scripts/training/dream-scenes.variants.json`에 기본 문장 틀 107개가 있다. 각 틀에서 상황, 대상, 말투를 바꿔 20개씩 생성한다. 합계 2,280개다. 2,100개 모델을 검토한 뒤, 바라보기만 한 상황과 실제 재회, 정해진 동선과 직접 고른 방향을 구분하는 예시 180개를 보강했다.
- 같은 문장 틀의 변형 20개는 빈도 계산에서 원본 두 문장과 같은 가중치를 갖는다. '{A|B}'에 들어간 표현이 바뀌면 이/가, 을/를, 은/는, 과/와도 받침에 맞춰 생성한다.
- 사례는 모두 합성 텍스트다. 사용자 일기는 학습에 사용하지 않는다. 앱에는 생성된 가중치 JSON만 포함하며 모델 파일은 약 35KB다.

## 학습과 실행

Node.js 22의 `npm run train:dream-scenes`가 `src/data/dreamSceneModel.json`을 만든다. 학습은 한글 음절 2~3글자 묶음이 어떤 장면에서 상대적으로 더 자주 나오는지 계산한다. 앱은 단서가 충분하면 기본 해석에 장면별 질문을 추가하고 Apple Foundation Models에는 원문으로 확인할 후보로 전달한다. Apple 생성 모델의 가중치는 고정된다. 기존 일기와 평가는 개인화 단계에서 계속 참고한다.

## 이전 모델과 비교

| 합성 평가 자료 | 이전 140개 모델 | 확장 2,100개 모델 | 현재 2,280개 모델 |
| --- | ---: | ---: | ---: |
| 기존 회귀 예시 38개 | 35 | 36 | 36 |
| 짧은 입력, 부정문, 혼동하기 쉬운 상황을 포함한 도전 예시 64개 | 39 | 56 | 58 |
| 학습 가중치를 확정한 뒤 작성한 별도 예시 32개 | 18 | 29 | 29 |

숫자는 장면 일치와 중립 문장에 대한 올바른 분류 보류를 합친 건수다. 도전 예시에서 중립 문장 16개 중 3개에 여전히 잘못된 후보를 붙였다. 이후 작성한 별도 예시에서는 장면이 있는 3건의 분류를 보류했으며 잘못된 후보를 붙인 예시는 없었다. 실제 사용자 꿈에 대한 품질 수치는 아직 없다.

`npm test`는 학습·평가 문장의 중복, 모델 재현성, 세 평가 집합의 회귀 기준, 빈 일기에서의 첫 해석과 온디바이스 AI 프롬프트 연결을 확인한다. Node.js 22에서 `npm test`, `npm run typecheck`, `git diff --check`, Expo iOS Hermes 번들 내보내기가 통과했다. iOS 네이티브 빌드와 실기기 Apple Intelligence 응답은 확인하지 않았다. 이전 모델과의 비교는 아래 명령으로 재현할 수 있다.

```sh
git show 153b8be:src/data/dreamSceneModel.json > /tmp/dream-scene-baseline.json
npm run train:dream-scenes -- --check --baseline /tmp/dream-scene-baseline.json
```

## 브랜치와 병합 순서

`feat/personalized-dream-interpretation` → `feat/pretrained-dream-scenes` → `feat/expanded-dream-training-data` → `fix/dream-scene-ambiguity`. 보강 브랜치의 직접 기반은 데이터 확장 커밋 `7e11e60`이다.
