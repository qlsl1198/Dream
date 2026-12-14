<p align="center">
  <img src="docs/readme-banner.svg" alt="DreamLog — One dream, one star. 밤하늘에 초승달과 여섯 개의 별" width="960">
</p>

# 드림로그 · DreamLog

**잊기 전에 한 줄, 다시 보고 싶을 땐 별 하나.**

잠에서 깨면 흐려지는 꿈을 남기고, 쌓인 기록을 나만의 별자리로 다시 펼쳐보는 iPhone·iPad 꿈 일기입니다. 로그인이나 외부 AI 서비스 없이 기록할 수 있어요.

[App Store](https://apps.apple.com/kr/app/id6825689455) · [기능](#주요-기능) · [로컬 실행](#로컬-실행) · [코드 구조](#코드-구조) · [검증](#검증과-모델-학습) · [배포](#빌드와-배포)

## 화면 미리보기

<p align="center">
  <img src="docs/readme/01-journal.png" alt="밤 테마의 몽이와 꿈 입력란" width="23%">
  <img src="docs/readme/02-album.png" alt="저장한 꿈을 검색하고 모아보는 꿈 앨범" width="23%">
  <img src="docs/readme/03-dictionary.png" alt="상징을 검색하고 분류별로 보는 꿈 상징 도감" width="23%">
  <img src="docs/readme/04-journey.png" alt="누적 기록과 별자리를 보는 꿈의 여정" width="23%">
</p>

`main`의 일기·앨범·도감·여정 화면을 왼쪽부터 보여 줍니다. 가상 꿈 기록을 사용한 모바일 웹 밤 테마 캡처입니다.

## 주요 기능

- **꿈 일기와 아침 한 조각.** 잠에서 깨면 기억나는 낱말만 초안에 남길 수 있어요. 완성한 꿈은 바로 저장하고, 앨범에서 같은 기록에 해석을 추가하거나 다시 분석할 수 있습니다.
- **별자리와 꿈의 여정.** 일기에서 별자리를 펼치고 별을 눌러 해당 기록을 열 수 있어요. 여정에서는 누적 별자리와 연속 기록을 돌아보고, 기간을 골라 감정과 키워드를 살펴볼 수 있습니다.
- **꿈 앨범과 상징 도감.** 검색·태그·즐겨찾기로 꿈을 찾아보세요. 상징 상세에서 그 상징이 본문에 등장한 내 꿈을 확인하고, 앨범에서 모아볼 수 있습니다.
- **몽이와 꿈의 풍경.** 달토끼 몽이가 기록을 안내하고 꿈의 내용에 맞춰 한마디를 건넵니다. 설정에서는 새벽과 밤 테마를 미리 보고 고를 수 있어요.

## 기록부터 다시 읽기까지

1. **일기**에서 꿈을 적거나 **아침 한 조각**을 열어 기억나는 단어부터 남깁니다. 입력은 초안으로 복원되며, **꿈 저장**이나 **해석하고 저장**을 누르면 앨범에 기록됩니다.
2. **앨범**에서 꿈을 열어 내용을 고치거나 **이 꿈 다시 분석하기**를 선택합니다. **도감**의 상징 상세에서는 본문에 그 상징이 나온 꿈을 확인하고 앨범에서 모아볼 수 있습니다.
3. **여정**에서 별을 눌러 해당 꿈을 다시 읽습니다. 꿈 한 편은 별 하나로 표시되고, 여섯 편이 모이면 별자리 하나가 완성됩니다. 기간을 고르면 그 기간의 감정과 키워드를 볼 수 있습니다.

## 꿈 분석과 데이터

앱은 꿈의 원문에서 상징과 주요 장면을 찾습니다. 앱에 포함된 장면 분류 모델은 장면 유형을 판별하고, 전환점 모델은 이야기의 중심 변화가 담긴 문장을 고르는 데 쓰입니다. 해석 화면에는 원문 발췌와 상징 근거가 먼저 표시됩니다.

iOS/iPadOS 26 이상에서는 Apple Intelligence 지원 기기에서 시스템 모델이 준비되면 Apple Foundation Models가 주요 발췌를 분석합니다. 앱은 생성 응답을 원문 근거와 대조하고, 모델을 사용할 수 없거나 응답을 쓸 수 없으면 기기 내 기본 해석을 제공합니다. 구체적인 장면을 찾을 수 없는 입력에는 기록을 이어갈 질문을 보여 줍니다. 별도 API 키나 외부 AI 서버 없이 동작하며, 해석은 자기 성찰을 위한 참고입니다. [분석 방식과 평가](docs/CONTEXTUAL_DREAM_ANALYSIS.md)

**설정 → 데이터 관리**에서 꿈과 회상 일기를 JSON으로 내보내거나 가져올 수 있습니다. 가져오기는 파일을 검증한 뒤 병합하며, ID가 겹치면 기기에 있던 기록을 사용합니다. 읽기용 HTML에는 꿈 본문과 해석이 들어갑니다. 내보낸 JSON에는 개인 기록이 평문으로 들어 있으므로 보관 위치와 공유 대상을 확인하세요. [개인정보 처리방침](PRIVACY.md) · [이용약관](TERMS.md) · [지원](https://qlsl1198.github.io/Dream/support.html)

## 로컬 실행

Node.js 22가 필요합니다. 설치한 Node 버전은 `node -v`로 확인할 수 있고, nvm을 사용한다면 `nvm use`로 저장소의 버전을 선택할 수 있습니다.

```sh
git clone https://github.com/qlsl1198/Dream.git
cd Dream
npm ci
npm run web
```

브라우저에서 일기 작성·검색·기본 해석을 확인할 수 있습니다. iOS 네이티브 실행에는 macOS, Xcode 26 이상과 CocoaPods가 필요합니다.

```sh
(cd ios && pod install)
npm run ios
```

Apple 모델까지 확인하려면 Apple Intelligence를 켜고 시스템 모델이 준비된 지원 실기기에서 네이티브 빌드를 실행합니다. 로컬 실행에 필요한 환경 변수는 없습니다. 앱의 스토어 링크를 지정하려는 경우에만 [env.example](env.example)의 `EXPO_PUBLIC_IOS_STORE_URL`을 설정합니다.

> `ios/`는 직접 관리합니다. 네이티브 설정은 Xcode 프로젝트와 함께 갱신하고, 커스텀 Swift·Objective-C 브리지의 타깃 등록을 보존하세요. `expo prebuild --clean`은 이 프로젝트의 네이티브 변경을 덮어쓸 수 있습니다.

## 코드 구조

Expo SDK 53, React Native, TypeScript, React Navigation, AsyncStorage와 Swift를 사용합니다.

| 변경할 영역 | 시작 파일 또는 디렉터리 |
| --- | --- |
| 탭 구성, 시작 화면 | [App.tsx](App.tsx), [화면 코드](src/screens/) |
| 초안, 일기 저장, 백업 | [DreamDraft](src/services/DreamDraft.ts), [DreamStorage](src/services/DreamStorage.ts), [BackupService](src/services/BackupService.ts), [저장 큐](src/services/StorageQueue.ts) |
| 기본 해석, 원문 발췌, Apple 모델 | [DreamInterpreter](src/services/DreamInterpreter.ts), [DreamNarrative](src/services/DreamNarrative.ts), [LocalAIService](src/services/LocalAIService.ts), [iOS 브리지](ios/DreamInterpreterApp/DreamOnDeviceAI.swift) |
| 별자리, 상징, 풍경 | [별자리 계산](src/utils/constellation.ts), [상징 사전](src/data/dreamSymbols.ts), [꿈 풍경](src/utils/dreamWorld.ts) |
| 장면·전환점 가중치와 학습 | [번들 모델](src/data/), [학습 자료](scripts/training/) |

## 검증과 모델 학습

| 확인할 항목 | 명령 |
| --- | --- |
| TypeScript 타입 | `npm run typecheck` |
| iOS 생명주기, 모델 가중치 재현, 저장·백업·분석 회귀 | `npm test` |
| 타입 검사, 테스트, Expo Doctor를 한 번에 실행 | `npm run verify` |
| 문맥 평가용 사례로 기본 해석 비교 | `node scripts/evaluate-dream-interpretations.cjs --context` |

학습 자료를 수정할 때는 `npm run train:dream-scenes` 또는 `npm run train:dream-turns`로 해당 가중치를 다시 생성한 뒤 `npm test`를 실행합니다. 평가 세트와 오분류 사례는 [장면·전환점 모델 학습 기록](docs/DREAM_TRAINING_SCALE_CURATION.md)에 있습니다.

실기기에서는 **초안 복원 → 꿈 저장 → 별에서 다시 열기 → 앨범에서 다시 분석**을 확인합니다. Apple Intelligence 사용 가능 상태와 기본 해석 경로를 각각 실행하고, JSON 내보내기·가져오기 후 기록이 유지되는지 확인합니다. 자동 테스트는 코드와 자료 재현을 확인하며, 실제 모델 응답과 파일 공유는 실기기에서 확인합니다.

## 빌드와 배포

1. EAS에서 `npm run build:ios`를 실행합니다. 프로덕션 프로필은 원격 빌드 번호를 자동으로 올립니다.
2. EAS에서 버전과 빌드 ID를 대조합니다. 방금 확인한 빌드가 최신이면 `npm run submit:ios`로 업로드할 수 있습니다. 이 명령은 `--latest`를 사용하므로 여러 빌드가 있을 때는 대상 ID를 지정해 업로드합니다.
3. App Store Connect에서 바이너리 처리 상태와 TestFlight 배포를 확인합니다. 스토어 출시가 필요하면 해당 빌드를 선택하고 App Store 심사를 별도로 제출합니다.

저장소의 앱 버전은 **1.2.6**입니다. 서명된 빌드와 TestFlight·App Store 진행 이력은 배포 문서에서 확인할 수 있습니다. [배포 이력](docs/RELEASE_STATUS.md) · [1.2.6 버전 변경](docs/MONGI_JOURNAL_REDESIGN.md#ios-126-재제출)

## 관련 문서

| 내용 | 문서 |
| --- | --- |
| UI와 기록 탐색 | [몽이와 일기 화면](docs/MONGI_JOURNAL_REDESIGN.md) · [도감과 내 기록 연결](docs/PERSONAL_SYMBOL_RECORDS.md) |
| 분석과 평가 | [원문 근거 분석](docs/CONTEXTUAL_DREAM_ANALYSIS.md) · [학습 자료 선별과 재현](docs/DREAM_TRAINING_SCALE_CURATION.md) |
| 배포와 스토어 | [배포 이력](docs/RELEASE_STATUS.md) · [한국어 스토어 메타데이터](docs/APP_STORE_METADATA.ko.md) |
| 기여와 작업 인수인계 | [개발 및 Git 규칙](AGENTS.md) |
