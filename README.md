<p align="center">
  <img src="docs/readme-banner.svg" alt="DreamLog — One dream, one star. 밤하늘에 초승달과 여섯 개의 별" width="960">
</p>

# 드림로그 · DreamLog

**잊기 전에 한 줄, 다시 보고 싶을 땐 별 하나.**

잠에서 깨면 흐려지는 꿈을 남기고, 쌓인 기록을 나만의 별자리로 다시 펼쳐보는 iPhone·iPad 꿈 일기입니다. 로그인이나 외부 AI 서비스 없이 기록할 수 있어요.

[App Store](https://apps.apple.com/kr/app/id6825689455) · [기능](#주요-기능) · [로컬 실행](#로컬-실행) · [배포 기록](docs/RELEASE_STATUS.md)

## 화면 미리보기

<p align="center">
  <img src="store-assets/1.2.0/ko/iphone/01-home.png" alt="몽이가 맞이하는 홈과 꿈 입력란" width="23%">
  <img src="store-assets/1.2.0/ko/iphone/02-album.png" alt="저장한 꿈을 검색하고 모아보는 꿈 앨범" width="23%">
  <img src="store-assets/1.2.0/ko/iphone/03-dictionary.png" alt="카테고리별로 탐색하는 꿈 상징 도감" width="23%">
  <img src="store-assets/1.2.0/ko/iphone/04-journey.png" alt="기록과 감정을 돌아보는 꿈의 여정" width="23%">
</p>

위 이미지는 실제 iOS Simulator 캡처로 만든 **1.2.0 스토어 미리보기**입니다. 기능 설명은 현재 저장소 소스 기준입니다. 새벽·밤 테마와 최근 일기 화면은 미리보기와 다를 수 있습니다. [iPad 미리보기](store-assets/1.2.0/ko/ipad/04-journey.png) · [이미지 제작 기록](store-assets/1.2.0/ko/README.md)

## 주요 기능

- **꿈 일기와 아침 한 조각.** 잠에서 깨면 기억나는 낱말만 초안에 남길 수 있어요. 완성한 꿈은 바로 저장하고, 앨범에서 같은 기록에 해석을 추가하거나 다시 분석할 수 있습니다.
- **별자리와 꿈의 여정.** 일기에서 별자리를 펼치고 별을 눌러 해당 기록을 열 수 있어요. 여정에서는 누적 별자리와 연속 기록을 돌아보고, 기간을 골라 감정과 키워드를 살펴볼 수 있습니다.
- **꿈 앨범과 상징 도감.** 검색·태그·즐겨찾기로 꿈을 찾아보세요. 상징 상세에서 그 상징이 본문에 등장한 내 꿈을 확인하고, 앨범에서 모아볼 수 있습니다.
- **몽이와 꿈의 풍경.** 달토끼 몽이가 기록을 안내하고 꿈의 내용에 맞춰 한마디를 건넵니다. 설정에서 새벽과 밤 테마를 미리 보고 고를 수 있어요.

## 기기 안에서 기록하고 해석하기

- **꿈 분석.** 앱에 포함된 장면 분류 모델과 전환점 모델이 꿈의 풍경과 이야기의 변화 지점을 찾습니다. 해석 화면은 본문에서 확인한 단서와 발췌를 먼저 보여 줍니다. 분석은 꿈을 돌아보기 위한 참고입니다. [분석 방식과 평가](docs/CONTEXTUAL_DREAM_ANALYSIS.md) · [장면·전환점 모델 학습 기록](docs/DREAM_TRAINING_SCALE_CURATION.md)
- **온디바이스 AI.** iOS/iPadOS 26 이상에서 Apple Intelligence가 켜져 있고 시스템 모델이 준비되면 Apple Foundation Models로 핵심 발췌를 분석합니다. 모델을 사용할 수 없거나 생성 결과를 표시하기 어려울 때는 기본 해석을 제공합니다. 별도 API 키와 외부 AI 서버는 필요하지 않습니다.
- **기록과 백업.** 꿈과 초안은 기기에 저장됩니다. JSON은 백업·복원용이고 HTML은 읽기용입니다. 백업에 같은 ID가 있으면 기기의 현재 기록을 우선합니다. 내보낸 파일은 사용자가 관리합니다.

[개인정보 처리방침](PRIVACY.md) · [이용약관](TERMS.md) · [지원](https://qlsl1198.github.io/Dream/support.html)

## 로컬 실행

**기본 환경:** Node.js 22. iOS 네이티브 실행에는 macOS, Xcode 26 이상, CocoaPods가 필요합니다.

```sh
nvm use # nvm을 사용하는 경우
npm ci
npm run typecheck
npm test
```

| 목적 | 명령 |
| --- | --- |
| 브라우저에서 UI와 기본 해석 확인 | `npm run web` |
| iOS 네이티브 실행 | `(cd ios && pod install)` 후 `npm run ios` |
| 타입 검사, iOS 생명주기·모델 재현·회귀 테스트, Expo Doctor 실행 | `npm run verify` |

기술 구성은 **Expo SDK 53 · React Native · TypeScript · AsyncStorage · Swift**입니다. 화면은 [`src/screens/`](src/screens/), 저장과 해석은 [`src/services/`](src/services/), Apple 모델 브리지는 [`ios/DreamInterpreterApp/`](ios/DreamInterpreterApp/)에 있습니다. 동시 기록 저장은 직렬화하며, 읽기 실패 시 기존 기록을 덮어쓰지 않습니다.

> 이 저장소는 `ios/` 프로젝트를 직접 관리합니다. `app.json`의 변경이 네이티브 설정에 자동 반영되지 않습니다. `expo prebuild --clean`은 사용자 정의 브리지를 덮어쓸 수 있으므로 피하세요. 웹과 Expo Go에서는 네이티브 Apple 모델을 검증할 수 없습니다.

## 빌드와 배포

저장소의 앱 버전은 **1.2.5**입니다. 빌드 31은 2026년 12월 10일 내부 TestFlight에 배포하고 App Store 심사에 제출했습니다. 일기 화면과 테마 후속 변경은 그 뒤에 소스에 반영됐습니다. [배포 기록](docs/RELEASE_STATUS.md) · [일기 화면 변경 기록](docs/MONGI_JOURNAL_REDESIGN.md)

배포용 iOS 빌드는 Xcode Archive 또는 EAS 프로덕션 프로필을 사용합니다. EAS에서 `npm run build:ios`로 빌드한 뒤 대상 버전과 빌드 ID를 확인하고 App Store Connect에 업로드합니다. App Store 심사는 바이너리 업로드 후 별도로 제출합니다.

[출시 체크리스트](STORE_CHECKLIST.md) · [스토어 메타데이터](docs/APP_STORE_METADATA.ko.md)
