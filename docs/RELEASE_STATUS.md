# iOS 배포 상태

## 1.2.5 (31) 꿈 분석 모델 TestFlight 내부 배포 및 App Store 심사 제출

- `fix/dream-training-quality` (`4529d31`), `fix/dream-training-local-curation` (`3876139`), `fix/dream-training-scale-curation` (`a7f662e`) 순서로 원격 `main`에 병합했다. 장면 1,500건과 전환점 일기 700편 원본은 `feat/dream-training-scale-up`의 `1546d07`에 보존했다.
- App Store에서 1.2.4가 배포 중이라 1.2.5로 올렸다. 첫 빌드 30은 앱 내부의 표시 버전이 일치하지 않아 취소했다. 표시 버전을 동기화한 `c808737`에서 Node.js 22 타입 검사, 자동 테스트, 병합 범위의 `git diff --check`를 통과했다.
- [EAS production 빌드](https://expo.dev/accounts/qlsl1198/projects/DreamInterpreterApp/builds/cb3a8fea-bb6e-4e46-8cf4-11bd93338e6a)의 IPA 무결성, 코드 서명, 1.2.5 (31), 번들 ID, 비면제 암호화 미사용을 확인했다. Apple이 빌드 처리 상태 `VALID`와 내부 TestFlight 상태 `IN_BETA_TESTING`을 반환했다. 기존 내부 그룹 `Team (Expo)`에서 설치할 수 있다. [TestFlight 빌드 상세](https://appstoreconnect.apple.com/teams/9971145e-f3dc-41f3-bf29-f35c9129157c/apps/6825689455/testflight/ios/0962655f-9063-4e3e-98ce-bdb130011cbf).
- 2026-12-10 17:37 KST에 같은 빌드로 심사를 제출했다. Apple 확인 상태는 `WAITING_FOR_REVIEW`이다. 한국어 업데이트 설명, 기존 스크린샷과 심사 연락처, 승인 후 자동 출시 설정을 확인했다. [App Store 심사 상세](https://appstoreconnect.apple.com/apps/6825689455/distribution/reviewsubmissions/details/c84bbf6d-f003-43ee-9a06-5671a1ea6a70).
- 이번 검증은 자동 테스트, 서명 빌드 및 Apple 처리·제출 상태를 포함한다. iPhone 실기기에서 설치와 앱 실행은 확인하지 않았다.

## 1.2.4 (29) TestFlight 내부 배포 및 App Store 심사 제출

- 2026-12-09, `feat/contextual-dream-analysis` (`e5126bc`)와 이를 기반으로 한 `fix/dream-analysis-grounding` (`7eda3ce`)을 순서대로 원격 `main`에 병합했다. [빌드 소스](https://github.com/qlsl1198/Dream/commit/7eda3ced195f79f0dd5ecf1b50cb9d1781a12cf0).
- Node.js 22.23.3에서 `npm run typecheck`, `npm test`, 병합 범위의 `git diff --check`가 통과했다. 서명된 IPA의 압축 무결성, 코드 서명, 번들 ID, 버전, 비면제 암호화 미사용을 확인했다. iPhone 실기기 설치 및 실행은 검증 범위에 포함되지 않았다.
- [EAS iOS production 빌드](https://expo.dev/accounts/qlsl1198/projects/DreamInterpreterApp/builds/e48d85a2-7739-4cdd-8300-df29ad528709)에서 1.2.4 (29)를 생성했다. Expo 전송에서 인증 오류가 발생해 동일한 IPA를 Apple Build Uploads API로 전송했다.
- 2026-12-09 11:54 KST에 Apple 빌드 처리 상태 `VALID`와 TestFlight 내부 상태 `IN_BETA_TESTING`을 확인했다. 기존 Team (Expo) 내부 그룹에서 테스트할 수 있다. [TestFlight 빌드 상세](https://appstoreconnect.apple.com/teams/9971145e-f3dc-41f3-bf29-f35c9129157c/apps/6825689455/testflight/ios/c0d77fde-ed98-4f8f-a04a-8f108acfc8db).
- 2026-12-09 11:55 KST에 동일한 빌드로 App Store 심사를 제출했다. Apple 상태는 `WAITING_FOR_REVIEW`다. 기존 승인 후 자동 출시 설정을 적용했다. [App Store 심사 상세](https://appstoreconnect.apple.com/apps/6825689455/distribution/reviewsubmissions/details/90e0cfdd-9100-405b-b2a3-3f1ee4c71e17).

## TestFlight 1.2.4(26) 꿈 해석 개선

- 2026-12-08, 꿈 해석 개인화, 사전 학습, 데이터 확장, 장면 오분류 보완, 원문 근거 해석 브랜치를 차례대로 병합했다. 빌드 소스는 원격 main의 `2a85d0a`다.
- Node.js 22.23.3에서 타입 검사, 회귀 검사, 병합 범위의 `git diff --check`가 통과했다.
- [EAS iOS production 빌드](https://expo.dev/accounts/qlsl1198/projects/DreamInterpreterApp/builds/1d08ffe7-a6cc-47f2-9e13-2a9271bc0b08)에서 1.2.4(26)을 생성했다. 내려받은 IPA에서 압축 무결성, 코드 서명, 버전, 번들 ID, 비면제 암호화 미사용을 확인했다.
- [App Store Connect 전송](https://expo.dev/accounts/qlsl1198/projects/DreamInterpreterApp/submissions/41456230-2687-41a2-8144-2f078420965f) 완료. 대상은 [드림로그 TestFlight](https://appstoreconnect.apple.com/apps/6825689455/testflight/ios)다.
- 2026-12-08 11:23 KST, Apple TestFlight가 기존 테스터 계정에 1.2.4(26) 설치 가능 안내를 보냈다. 이 메일로 Apple 처리 완료 및 해당 테스터의 빌드 배포를 확인했다. App Store 심사를 제출하지 않았다.
- 테스트 범위는 같은 상징을 담은 다른 장면의 비교, 기록이 적을 때의 기본 해석, 지원 기기의 온디바이스 관점 선택이다. iPhone 실기기 설치와 앱 실행은 이번 작업에서 검증하지 않았다.

## TestFlight 1.2.4(25): 본문 단서 먼저 · 몽이의 아침 한 조각

2026-11-24 [TestFlight 1.2.4(25)](https://appstoreconnect.apple.com/teams/9971145e-f3dc-41f3-bf29-f35c9129157c/apps/6825689455/testflight/ios/86529542-04c9-45bf-a003-ea701432400c)
Apple 처리 완료, 기존 내부 Team (Expo) 그룹 연결. 빌드 소스 `d63593e`.
무료 클라우드 한도 소진으로 Mac에서 로컬 서명 빌드했다. 1.2.4 App Review 미제출,
1.2.3(22) 공개 유지. [배포 인수인계](IOS_MORNING_TESTFLIGHT.md).

## 1.2.3(22): 원문 중심 꿈 앨범과 개인 상징 기록

2026-11-23 17:56 KST [App Store 심사 제출 완료·심사 대기 중](https://appstoreconnect.apple.com/apps/6825689455/distribution/reviewsubmissions/details/d09508c0-383f-485f-8587-7a3840cdb6ce).
TestFlight 내부 Team (Expo)에 빌드 22가 연결됐다. 병합 `7cafd69`, 빌드 소스 `dd08b27`.
검증 범위와 후속 절차는 [1.2.3 배포 인수인계](IOS_ALBUM_RELEASE.md)를 참조한다.

## 1.2.2(21): 빠른 기록과 내 꿈 지도

**App Store 심사 제출 완료 · 심사 대기 중** (2026-11-12 17:34 KST). [심사 상세](https://appstoreconnect.apple.com/apps/6825689455/distribution/reviewsubmissions/details/52a3b14c-09b4-471c-8399-4c526233f37d). 기존 스토어 자산과 대한민국 무료 및 승인 후 자동 출시 설정을 유지했다.

- 기반 `e7267ce` → `feat/quick-dream-journal` (`28bb96a`) → `feat/dream-star-archive` (`a8cce2b`) → `fix/ios-journal-release` (바이너리 소스 `bf046b3`). 기능별 브랜치 푸시, main 병합 없음. 원래 작업 폴더의 변경은 보존했다.
- 기기 내 본문 초안 복원, 해석 없이 먼저 기록, 같은 기록에 나중 해석, 별자리에서 꿈 열기, 지난 별자리 탐색, 통계의 키워드별 기록 편수와 상세 탐색을 추가했다.
- Node 22 타입 검사·회귀 테스트·diff 검사 통과. 320/390/820px 웹에서 합성 기록으로 초안 복원, 빠른 저장, 나중 해석 후 중복 없음, 7편으로 별자리 전환, 관련 꿈 열기를 확인했다. 기본 해석에 본문에 없는 상징이 매칭되는 사례가 관찰됐으며, 이번 변경은 해석 엔진 자체를 변경하지 않았다. iOS 실기기 및 실제 온디바이스 추론은 미검증이다.
- EAS 프로덕션 빌드 한 번 성공: `f7294b5d-7a28-4b8e-a48f-c3bb2ef82c91`. Apple 업로드 `afc23d15-dc27-47ec-852a-77c1fc751369` 완료, Apple 빌드 처리도 완료했다. 기존 1.2.1(20) 상태는 ‘배포 준비됨’으로 확인했다.

## 최신 완료: main 병합 및 TestFlight 1.2.1(20)

- 사용자 요청에 따라 `feat/home-ui-refinement`와 그 기반의 몽이·아이콘·별자리·내용별 배경 변경을 main에 병합하고 푸시했다. 병합 커밋 `11bfe6fbc3b2cde967dd4bd6a45ef61d0b88468a`이며 기능별 기존 커밋을 보존했다. 원본 작업 폴더의 진행 중 Git 작업은 변경하지 않았다.
- 홈 상단 높이 축소, AI 안내 위치 정리, 옵션 터치 영역/선택 상태 접근성, 좁은 화면 몽이 배치, 통계 단위·설명 보완을 포함한다. Node 22 타입·회귀·diff 검사 통과. 320/390/820px 웹 화면과 밝은/어두운 테마, 몽이 반응·입력·옵션 선택·도감 검색을 확인했다. 새 서명 빌드의 실기기/iOS 27/실제 온디바이스 추론 검증과 구분한다.
- EAS 프로덕션 빌드 **1.2.1(20)**: `7706e0fa-3e0a-4a02-9f89-70b66806f5a1` 성공. Apple 업로드 작업 `b8d0873a-0557-4cca-975e-b3fb12bf418a`도 `FINISHED`, 오류 없음으로 확인했다.
- 배포 기록 브랜치 `fix/ios-ui-testflight`는 병합 main을 기반으로 한다. App Store 출시 버전·심사·대한민국 단독 무료 설정은 변경하지 않는다.
- Apple 처리 완료, 바이너리 ‘검증됨’, **Team (Expo) 내부 그룹·테스터 1명 연결**, 한국어 테스트 안내 ‘저장 완료’를 확인했다. 기존 테스터와 이전 빌드를 삭제하지 않았다.
- ASC UUID: `4c572844-a2cf-4191-82f9-cbff70fb7a3a`. [TestFlight 20 상세](https://appstoreconnect.apple.com/teams/9971145e-f3dc-41f3-bf29-f35c9129157c/apps/6825689455/testflight/ios/4c572844-a2cf-4191-82f9-cbff70fb7a3a).
- 이번 서명 설치본의 실기기 테스트는 아직 받지 않았다. App Store 심사 제출·공개 버전 설정은 변경하지 않았다.

## 이전: TestFlight 1.2.1(19) 반영 완료 — 2026-11-05

Apple 처리 완료 및 바이너리 ‘검증됨’, 기존 Team (Expo) 내부 테스터 1명 연결을 확인했다.
한국어 테스트 안내 저장 완료도 확인했다. 실제 밤하늘형 별자리·오늘 별 점멸·완성 순차/전체 반짝임·내용별 7종 배경이 포함된다.

- ASC 빌드 UUID: `5881df61-028a-4e24-95d8-7535ef6f6558`.
- [TestFlight 빌드 상세](https://appstoreconnect.apple.com/teams/9971145e-f3dc-41f3-bf29-f35c9129157c/apps/6825689455/testflight/ios/5881df61-028a-4e24-95d8-7535ef6f6558)
- 공개 1.2.0 및 App Store 심사는 이번 작업에서 변경하지 않았다. 1.2.1 출시 초안·재심사도 생성하지 않았다.
- 디자인 `c423ea5`, 버전 보완 `82f52b7` 및 배포 기록을 기능별 브랜치로 푸시했다. 신규 서명 설치본 19의 사용자 실기기 확인은 아직 받지 않았다.
- 아래 빌드 진행/실패 문단은 이력이며, 최종 TestFlight 최신 상태는 이 문단을 따른다.

## TestFlight 1.2.1(19) 진행 — Apple 버전 제한 보완

- Apple이 기존 1.2.0을 승인해 새 빌드 업로드가 닫혔다. 18은 EAS 전송 성공 뒤 Apple 처리에서 `90186`(closed train), `90062`(버전 증가 필요)로 실패했다. TestFlight 사용 가능 상태가 아니었다.
- App Store Connect에 신규 출시 버전을 만들거나 심사를 취소/제출하지 않고, 테스트 바이너리의 버전만 **1.2.1**로 높였다. 앱 설정·iOS plist/프로젝트·내부 표시·package/lock 버전 일치 회귀 검사 추가, Node 22 타입·회귀·diff 검사 통과.
- 소스 `82f52b7`, 브랜치 `fix/ios-version-121` (기반 `feat/realistic-constellation`). 배포 기록 `fix/ios-121-testflight`.
- EAS 빌드 **1.2.1(19)**: `baa0dc41-6cb3-4b09-8086-a1152f6aaa74`. 업로드 완료, 빌드 결과 대기 중. 실제 별 스타일·순차/전체 반짝임·7종 배경을 모두 유지한다.
- 아래 17·18 빌드 기록은 과거 이력이며, 최신 테스트 목표는 19다.
- 후속: 빌드 19 성공 및 Apple 전송 성공. 업로드 작업 `84b3d267-394b-42f1-9156-2489dee3b8c5`. 최종 Apple 처리와 TestFlight 준비 완료는 별도로 확인한다.
- 동일 별자리 UI 코드의 iPad Pro 13-inch (M5), iPadOS Simulator 26.5에서 UI 테스트 2개 통과·실패 0개, 약 133초. 실행/재실행·13초 유휴·몽이 표정 6종·5개 탭 이동을 검사하고 네이티브 청백색 별 광점/빛 번짐을 캡처로 확인했다. 이 Simulator 산출물은 1.2.0 기반이고 19의 변경은 버전 메타데이터 및 일치 검사이므로 서명 1.2.1(19)의 실기기 테스트와 구분한다. iOS/iPadOS 27 검증이나 실제 AI 추론 성공을 주장하지 않는다.

## TestFlight 빌드 18 진행 — 실제 밤하늘 스타일

사용자가 빌드 17 진행 중 별자리의 아동용 아이콘 느낌을 실제 별처럼 바꾸도록 요청했다.
빌드 17은 성공했으나 Apple에 업로드하지 않았다. **빌드 18만 TestFlight에 반영**하며 App Review 제출은 변경하지 않는다.

- 소스 `c423ea5`, `feat/realistic-constellation` (기반: `feat/constellation-sparkle` 및 빌드 17 배포 기록). 배포 기록은 `fix/ios-realistic-testflight`.
- EAS 배포 빌드 **1.2.0(18)**: `6d1d837a-954a-4319-b383-5e52ac260105`. 소스 업로드 완료, 빌드 대기.
- 금색 별 글리프·캡슐·타원형 성운 제거. 3~4px 청백색 광점·작은 광학 번짐·54개 미세 배경별·0.5px 연결선으로 교체했다. 실제 천문 좌표나 관측 사진을 표시한다는 의미는 아니다.
- Node 22 타입·회귀·diff 검사 통과. 390×844/820×1180 밝은/어두운 테마의 화면을 직접 검수했다. 순차 0→5 반짝임, 약 6.6초 전체 반짝임, 동작 줄이기 정지와 설정 복원 확인. 캡처된 브라우저/폰트/이미지 오류 없음.
- 이번 디자인의 서명 설치본 실기기 검증은 아직 하지 않았다. 기존 16번 사용자 피드백 ‘아이콘·홈 화면 정상’은 18번 검증과 구분한다.
- 아래 빌드 17 진행 기록은 이 요청 이전의 이력이다.
- 후속: 빌드 18 서명 빌드 성공 및 Apple 바이너리 업로드 성공. 제출 작업 `444c9361-b1e1-43f9-9c4d-1cc7f6d9aba6`. 현재 Apple 처리/테스터 연결 확인 중이다.
- 네이티브 화면 검증용 Simulator 빌드 `c0da52b2-9a09-4345-bbe6-5d2b7eb3b54c`를 별도로 생성했다. 커밋 `c2e3b6a`는 배포 소스 `c423ea5` 대비 배포 문서만 다르며 앱 코드·에셋·iOS 설정 diff가 없음을 확인했다.

## TestFlight 빌드 17 진행 — 별자리·내용별 배경

사용자는 이번 변경의 TestFlight 반영만 요청했다. 기존 App Review 빌드 16 제출은 변경하지 않는다.

- 소스 `ef53feccb00e3457a93aea4d9a7e66ec496570d6`.
- 의존 순서: `fix/content-aware-dream-scenes` (`6c5bb8d`) → `feat/dream-constellation-map` (`d523cad`) → `feat/constellation-sparkle` (`ef53fec`) → 배포 기록 `fix/ios-constellation-testflight`. main 병합 없음.
- EAS 배포 빌드 **1.2.0(17)**: `4eb15f57-f878-4cb1-a8de-0d9063dd3a1c`. 소스 업로드 완료, 서명 빌드 결과 대기 중.
- Node 22 타입·회귀 검사·diff 검사를 다시 통과했다. 이전 작업에서 iOS Hermes 번들 통과 및 웹 390/820 화면의 오늘 별 점멸·1→6 순차·전체 반짝임·동작 줄이기·탭 정지/복귀를 확인했다.
- 빌드 17의 실기기 검증·TestFlight 준비 완료는 아직 확인하지 않았다. 7종 배경은 번들 일러스트의 로컬 선택이며 실시간 이미지 생성/외부 전송이 아니다.

## 최종 최신 상태 — 2026-11-05 00:31 KST

**TestFlight 1.2.0(16) 반영 및 App Review 재심사 제출 완료, 현재 심사 대기 중.**

- 새 제출 ID: `1fbdcc4b-decf-4b90-a7f4-9524f68fe0ce`.
- [심사 제출 상세](https://appstoreconnect.apple.com/apps/6825689455/distribution/reviewsubmissions/details/1fbdcc4b-decf-4b90-a7f4-9524f68fe0ce)
- 기존 빌드 13 제출 `0992c5c4-27ed-4b8e-adfa-369ca2d40165`는 교체를 위해 취소했고, 빌드 16 한 항목만 최종 제출했다. ‘1개의 항목 제출됨’과 상세의 `1.2.0 (16)`, ‘심사 대기 중’을 확인했다.
- TestFlight 빌드 16 처리 완료, 기존 내부 그룹·테스터 1명 및 한국어 테스트 안내 저장 확인. 새 달·별 아이콘과 통일된 UI 감정 아이콘이 포함된다.
- 업데이트 설명 두 항목 및 정확한 QA·미검증 범위를 심사 메모에 추가했다. 대한민국 단독 무료·자동 출시·개인정보·연락처·iPhone/iPad 스크린샷 각 4장·헤더/검색 자산을 유지했다.
- 공개 버전 1.1.0은 변경하지 않았다. 심사 승인/공개 완료가 아니며, 빌드 16의 iOS/iPadOS 27 실기기·실제 온디바이스 AI 추론 검증을 완료했다고 주장하지 않는다.
- 아래 내용은 빌드 준비 및 대기 당시의 시계열 기록이다. 현재 상태는 이 문단을 따른다.

## 새 브랜딩 배포 재개 — 빌드 16 진행 중

- 기능별 브랜치 `fix/ios-build14-release`, `feat/cohesive-emotion-icons`, `feat/moon-star-app-icon`, `fix/ios-brand-release-checkpoint`의 원격 푸시를 확인했다. 아래 승인 한도 관련 문단은 과거 체크포인트다.
- 배포 소스: `4a3fbaae22296a65d2da1ef583ed901f6d0766f8`. 배포 기록 브랜치는 `fix/ios-brand-release`이며 위 기능 브랜치 순서에 의존한다. main은 별도 병합하지 않았다.
- 첫 업로드 실패로 원격 번호 15만 소비됐다. 저장 공간 회복 후 **1.2.0(16)** 업로드가 성공해 서명 빌드를 진행한다: `f2841b93-b000-44c1-988a-ca46e62a5192`.
- 동일 소스 Simulator 빌드: `f305eef3-fe1d-45c4-bd4d-e786350794d0`.
- Node 22 타입 검사·회귀 검사·`git diff --check`를 재실행해 통과했다. 아직 빌드 성공·TestFlight 반영·새 심사 제출을 의미하지 않는다.
- Aside 저장 계정으로 Apple 로그인 성공. 현재 공개 1.1.0, 심사 대기 1.2.0(13), TestFlight 최신 14를 재확인했다. 검증 완료 전 기존 제출을 유지한다.
- 빌드 14의 후속 탭 캡처 테스트 실패는 `Navigation tab: 기록` 선택자 탐색 실패였다. 앱 충돌로 확인된 것이 아니며, 새 빌드에서 실제 접근성 구조에 맞춰 다시 검증한다.
- 후속: 빌드 16 서명 빌드 성공. Apple 업로드 작업 `d12b55f1-a995-4b79-a9dd-eefb97bc2cd2` 진행 중이다.
- 최신 소스 웹 QA: localhost:8083, 390×844·820×1180 밝은/어두운 테마에서 감정 아이콘·선택 상태, 하단 5탭, 도감 ‘바다’ 검색 2개 결과 및 초기화 28개, 설정 튜토리얼 열기/닫기 통과. 페이지/콘솔 오류 0개, 테마 복원. 네이티브 실행 증거와 구분한다.
- iPad 실제 접근성 이름은 `기록, tab, 2 of 5` 형식이었다. 이전 테스트의 끝문자 비교가 잘못됐으므로 임시 테스트 선택자를 수정했다(앱 소스 변경 없음).
- 2026-11-05 00:02 KST 동일 소스 Simulator 산출물을 iPad Pro 13-inch (M5), iPadOS Simulator 26.5에 데이터 삭제 없이 업데이트했다. UI 테스트 **2개 통과·실패 0개**, 약 125초: 유휴 13초, 표정 6종, 기본 표정 복귀, 재실행 및 홈·기록·사전·통계·설정 탭 이동. 캡처 16개를 추출하고 홈·도감의 새 아이콘 렌더링을 확인했다.
- Simulator 산출물 내부 번호는 3이며 EAS 원격 서명 배포 번호 16과 구분한다. iOS/iPadOS 27 실기기와 실제 온디바이스 AI 추론 성공을 이번 검증으로 주장하지 않는다.
- Apple 제출 작업은 상세 조회에서 `IN_QUEUE`(Expo 서버 대기열)로 확인됐다. 아직 Apple 처리 완료나 TestFlight 반영이 아니다. 기존 심사 13은 유지한다.
- 후속 2026-11-05 00:23 KST: 위 제출 작업이 성공하여 Apple App Store Connect 바이너리 업로드 완료를 확인했다. 이제 Apple 처리 및 TestFlight 준비 완료를 확인한다. 아래 대기열 문단은 과거 시점의 기록이다.
- 후속: Apple 처리 완료, 빌드 16 UUID `9bf5ceec-d12d-44b6-a8e4-4633aa5d947b`, 바이너리 검증됨. 기존 Team (Expo) 내부 테스터 1명 연결을 확인하고 한국어 테스트 안내 저장 완료를 확인했다. 새 그룹/테스터를 만들지 않았다. TestFlight 반영은 완료됐으며 App Review 교체를 진행한다.


## 최신 체크포인트: 비캐릭터 아이콘·UI 보완 준비, 새 빌드/심사 미반영

사용자는 전체 UI 검토 후 보완·새 빌드를 선택했으며, 최종적으로 몽이 얼굴이 아닌 어울리는 아이콘을 요청했다.
남색 배경의 크림색 초승달·금색 별 아이콘을 내장 이미지 도구로 제작했고, RGB 1024px iOS 규격으로 준비했다.
Expo 앱 아이콘·네이티브 iOS AppIcon·웹 아이콘을 일치시켰다. 몽이 얼굴 시안은 사용하지 않았다.
감정 이모지는 홈·기록·상세·통계에서 공통 선형 아이콘으로 바꾸고, 연속 기록 아이콘과 보조 링크 색을 맞췄다.

- 로컬 기능 커밋: `2982fb7` (`feat/cohesive-emotion-icons`), `e49ab26` (`feat/moon-star-app-icon`).
- 기반 배포 기록: `015d726` (`fix/ios-build14-release`). 새 로컬 커밋은 승인 한도 때문에 아직 원격 푸시하지 못했다.
- 전체 타입 검사·회귀 검사·iOS Hermes 번들 생성 통과. 아이콘 RGB/1024px/네이티브 일치와 감정 아이콘 glyph를 검사했다.
- 새 UI의 실제 화면 재검증·서명 빌드·TestFlight·App Review는 아직 하지 못했다. 승인 한도 해제 후 진행한다.
- 현재 TestFlight 최신은 **1.2.0(14)**이며 기존 아이콘이다. 현재 App Review는 **1.2.0(13) 심사 대기**를 유지한다. 14는 심사에 제출하지 않았다.
- 현재 기준 소스에 새 브랜딩을 반영했지만 빌드 번호 15가 생성됐다고 주장하지 않는다. 다음 빌드 번호는 EAS 생성 결과로 확인한다.

승인 검토 오류 안내는 19:39 이후 재시도 또는 사용량 조정을 요구한다. 다른 도구로 승인 절차를 우회하지 않는다.
재개 시: 로컬 커밋 푸시 → 실제 화면 재검증 → 새 iOS 빌드 → TestFlight 확인 → 기존 제출 상태 재확인 후 최종 심사 교체.

## 빌드 14 준비 — 깜빡임 수정과 새 표정 6종

사용자가 빌드 13 이후의 깜빡임 보완·표정 확장도 TestFlight와 App Review에 반영하도록 요청했다.
소스 커밋 `95104400673187652018d5e148075fe41199af83`.
의존 순서: `fix/mongi-flicker` → `feat/mongi-expression-pack` → `fix/mongi-sprite-sizing`.
배포 기록은 `fix/ios-build14-release`에서 정리한다.

- 전체 그림을 바꾸던 자동 눈깜빡임 제거, 이미지 상시 마운트·로딩 확인, 기본 그림 크기 고정.
- 표정 6종 추가 및 감정 선택별 다른 반응. 총 13가지 상태.
- Node 22 타입 검사·회귀 검사·git diff 검사 통과. iOS Hermes 번들 통과 기록은 MONGI_RENDERING.md 참고.
- 배포 빌드 1.2.0(14): `c458aa42-a708-4e4a-940a-ca68fc5a379a`.
- 같은 소스 Simulator 빌드: `794a5c56-0872-4b91-a7f7-a9f93ffbbd6c`.
- 배포 빌드는 성공했고 Apple 업로드 작업 `6455c87d-6dac-4517-848d-f9df608317f9`도 성공했다. 현재 Apple 처리와 Simulator 빌드 검증을 기다리는 중이며 새 심사 제출 완료를 의미하지 않는다.
- 후속: Apple 처리 완료, ASC 빌드 UUID `6cfc3bed-fcb1-43b7-b86f-4b4aa84be553`, 기존 Team (Expo) 내부 테스터 1명 연결 및 한국어 테스트 안내 저장 완료.
- 사용자 TestFlight 1.2.0(14) 실기기 보고: ‘깜빡임 없고 표정 정상’. 기종/OS 및 AI 추론까지 확인한 것은 아니다.
- 같은 소스 Simulator 빌드도 성공했다. iPadOS Simulator 26.5에서 Xcode UI 테스트 1개 통과(실패 0개, 약 88초): 안내 건너뛰기, 13초 유휴, 터치 표정 6종, 원래 표정 복귀, 재실행. 캡처 11개를 확인용으로 추출했다.
- 후속 5개 탭 화면 캡처용 테스트는 실패했다. 승인 검토 사용량 한도로 결과 상세 확인이 중단되어, 이를 앱 결함이나 선택자 오류 중 어느 하나로 단정하지 않는다. 표정 동작 테스트 통과와 별개로 기록한다.
- 최종 제출 전에 사용자가 아이콘·전체 UI 검토를 추가 요청했고, 보완 후 새 빌드 진행을 선택했다. 이후 몽이 얼굴 아이콘 대신 어울리는 비캐릭터 아이콘을 요청했다. 빌드 14는 TestFlight에 남기고 App Review에는 제출하지 않았다. 기존 빌드 13 제출도 아직 취소하지 않았다.
- 현재 자동 승인 검토 한도로 외부 빌드·브라우저 배포·푸시 작업이 막혀 있다. 승인 절차를 우회하지 않는다. 로컬 준비와 아이콘 시안 작업만 계속한다.
- 네이티브 유휴 13초·터치 6종·복귀·재실행 검증용 임시 Xcode UI 테스트를 별도로 빌드하고 실행해 통과했다. 위 후속 검증 결과를 따른다.
- 현재 사용 가능한 로컬 Xcode는 27.2이나 설치된 실행 환경은 iOS Simulator 26.5이다. SDK 버전과 실행 검증 OS를 혼동하지 않는다.

기존 1.2.0(13) 심사 대기는 검증 완료 전까지 유지한다. 기존 대한민국 단독 무료 출시·온디바이스 처리·개인정보 신고·스토어 이미지와 헤더/검색 자산은 변경하지 않는다.

## 최신: 빌드 13 TestFlight 반영 및 재심사 제출 완료

후속 사용자 보고: TestFlight 1.2.0(13)의 실기기 실행·말풍선 타이핑 정상. 정확한 기종/OS 및 AI 추론 성공은 이 응답만으로 확인하지 않는다.

2026-11-04 15:19 KST, App Store Connect에서 ‘1개의 항목 제출됨’ 후
제출 상세의 **심사 대기 중**, **1.2.0 (13)**을 확인했다.
제출 ID: `0992c5c4-27ed-4b8e-adfa-369ca2d40165`.
[심사 제출 상세](https://appstoreconnect.apple.com/apps/6825689455/distribution/reviewsubmissions/details/0992c5c4-27ed-4b8e-adfa-369ca2d40165)
기존 빌드 12 제출을 취소한 뒤 13만 선택해 교체했다. Apple 승인 또는 공개 완료를 뜻하지 않는다.
공개 1.1.0은 변경하지 않았다.

사용자가 TestFlight 반영 및 심사 제출을 요청한 뒤, 튜토리얼을 게임형 타이핑 말풍선으로 변경하도록 추가 요청했다.
소스 커밋 `77b4933b324adbcc73b1a985775d1219b09fd541`, 브랜치 `feat/mongi-dialogue`.
의존 순서: `feat/companion-emotions` → `fix/compact-home-header` → `feat/mongi-tutorial` → `feat/mongi-dialogue`.

- Node 22.23.3, 잠금 파일 기준 별도 `npm ci` 후 전체 타입 검사 및 회귀 테스트 통과.
- iOS Hermes 번들 생성 통과. 타이핑 타이머·중단·즉시 완성·한글/서로게이트 페어 회귀 검사 포함.
- 브라우저에서 글자 증가, 즉시 완성 후 같은 단계 유지, 이전/다음, 동작 줄이기를 확인했다.
- 320×700, 390×844, 820×1180 화면 확인. 전체 문장 높이를 미리 확보하고 본문 스크롤·하단 버튼을 분리한다.
- 기존 정적 안내의 첫 실행/완료/재실행 생략/설정 재생/개인정보 모달도 검증했다. 브라우저 QA를 네이티브 기기 검증으로 간주하지 않는다.

EAS 배포 빌드 1.2.0 (13): `debbf1a8-102c-49a5-9697-dbf8eb7de8c1`.
동일 소스 Simulator 빌드: `262014aa-2d51-4e63-acf8-542685ac0356`.
배포 빌드는 성공했고 Apple 업로드 작업 `7d946def-299b-4ac3-a8a0-be79fc1bbc5e`가 성공했다.
2026-11-04 15:08 KST App Store Connect에 빌드 13 ‘처리 중’이 표시됐다.
Apple 처리 완료 후 TestFlight에서 ‘제출 준비 완료’를 확인했다. ASC 빌드 UUID는
`3aee9e70-0b98-475f-80f1-d9458ef3335b`이며 기존 Team (Expo)의 내부 테스터 1명에 연결돼 있다.
한국어 테스트 안내를 저장하고 ‘저장 완료’를 확인했다. 새 그룹/테스터는 만들지 않았다.
Simulator 빌드도 성공했다. 같은 소스 커밋을 포함하지만 Simulator 산출물의 내부 CFBundleVersion은 3이며,
Apple에 업로드한 서명 배포 빌드는 13이다. 두 산출물을 같은 바이너리로 간주하지 않는다.
로컬 iPad Pro 13-inch (M5), iPadOS Simulator 26.5에 기존 데이터 삭제 없이 업데이트하고,
첫 실행·재실행·타이핑 중간/완료 상태를 실제 캡처로 확인했다. 2분 오류 로그에는 CoreUI 테마/앱 시작 측정 진단만 표시됐다.
네이티브 탭 조작 전체 흐름과 iOS/iPadOS 27 실기기·실제 온디바이스 AI 추론은 이번 검증 범위에 포함되지 않는다.
이 검증 이후 위 시각에 최종 재심사 제출을 완료했다.
업데이트 설명의 기존 4개 항목을 유지하고 감정·터치 반응과 게임형 안내 2개 항목을 덧붙였다.
심사 메모에는 새 기능 진입 방법과 실제 검증 범위·미검증 범위를 명시했다.
기존 iPhone/iPad 홍보 이미지와 헤더·검색 결과, 대한민국 단독 무료 출시 및 개인정보 설정을 유지한다.

## 빌드 12 제출 이력 (현재 취소됨)

아래 09:36 제출은 빌드 13 교체를 위해 취소했다. 현재 제출은 맨 위 빌드 13 기록을 따른다.

사용자가 ‘심사 취소 후 이미지 추가·재제출’을 명시적으로 선택했다.
최초 09:29 제출을 취소하여 1.2.0 ‘개발자가 취소함’ 및 헤더 편집 가능 상태를 확인했다.
몽이/달빛 호수 공용 크리에이티브 `store-assets/1.2.0/ko/creative/mongi-universal.png`
(5244×2950, RGB PNG, 알파 없음)을 헤더와 검색 결과에 연결했다.
헤더 1개 및 검색 결과 공용 사용 설정을 새로고침 후에도 확인했고, 양쪽 미리보기의 얼굴·별 표시를 검수했다.
2026-11-04 오전 9:36 (KST) 동일 1.2.0 (12)의 최종 재제출을 완료했다.
‘1개의 항목 제출됨’과 제출 상세의 **심사 대기 중**, 빌드 **1.2.0 (12)**를 확인했다.
새 제출 ID: `b73e93c0-36b6-4a59-82f5-acaa24a0a503`.
기존 iPhone/iPad 각4장, 업데이트 설명/심사 메모 및 출시 설정을 유지했다.
아래 09:29 최초 제출은 취소된 이력이다. 현재 공개 1.1.0은 변경하지 않았다.

## 최초 제출 이력 (이후 취소됨)

2026-11-04 App Store Connect에서 최종 ‘심사를 위해 제출’ 실행 후
‘1개의 항목 제출됨’ 및 **1.2.0 심사 대기 중**을 확인했다.
제출 시각: 2026-11-04 오전 9:29 (KST).
제출 ID: `cded5e21-6eb0-49a3-8975-875e70c53bd1`.
빌드 12, 업데이트 설명, 심사 메모와 한국어 iPhone/iPad 홍보 스크린샷 각 4장이 포함됐다.
심사 승인은 아직 아니며, 공개 1.1.0은 유지된다.

## 2026-11-04 스토어 이미지 보완

1.2.0 Simulator 빌드 `fd83b144-15ef-4bcf-94a7-fb19b8c2663a` 성공 후,
전용 iPad Pro 13-inch (M5), iPadOS Simulator 26.5에 재설치했다.
온보딩 건너뛰기 및 홈·꿈 앨범·도감·꿈의 여정 탭 표시를 실제 UI로 확인했다.
개인 기록 없는 실제 iPad 화면 4장을 캡처하고 2064×2752 홍보 PNG로 합성·검수했다.
기존 실제 iPhone 캡처도 1206×2622 홍보 PNG 4장으로 합성·검수했다.
스토어 1.2.0 초안의 빌드 12 연결은 확인했으며, 2026-11-04 iPhone/iPad 각 4장
이미지 등록 및 새로고침 후 순서·저장 유지·처리 오류 없음을 확인했다.
이후 최종 제출 결과는 맨 위 최신 상태를 따른다. iOS/iPadOS 27 검증 및
새 설치본의 온디바이스 AI 추론 성공은 이 작업에서 확인하지 않았다.

## 현재 공개 버전

2026-11-03 Apple 한국 공개 조회 API에서 앱 6825689455의 버전 1.1.0,
무료 및 현재 버전 공개 일시 2026-11-02T21:23:46Z를 확인했다.
이는 아래 10월 30일 심사 대기 기록보다 최신 상태다.

## 1.2.0 업데이트 준비

전체 UI, 몽이·별자리, 두 꿈 풍경, 새 그림책 도감을 포함한 1.2.0 (12)의 EAS 서명 빌드가 성공했다.
EAS 빌드 ID: `84bcb000-e88e-422f-a52f-ba4c4624313d`.
TestFlight 검증용 Apple 업로드가 성공했다. 업로드 작업 ID:
`177c0eba-8ba5-44b2-a63f-94dc0162823d`. 2026-11-03 ASC TestFlight에서
1.2.0 (12)의 처리 완료 및 ‘제출 준비 완료’를 확인했다. 새 설치본의 실기기 검증은 아직 확인하지 않았다.
스토어 홍보 이미지를 등록하기 위한 1.2.0 ‘제출 준비 중’ 초안을 생성했다.
이 문단은 준비 당시 기록이며, 이후 11월 4일 최종 제출을 완료했다(맨 위 최신 상태 참고).
기존 공개 앱은 변경하지 않는다.

스토어 캡처용 동일 소스 Simulator 빌드를 별도로 시작했다.
빌드 ID: `fd83b144-15ef-4bcf-94a7-fb19b8c2663a`, 프로필 `store-simulator`.
이는 기기용 TestFlight 빌드 교체나 새 심사 제출이 아니다.

처음 시작한 1.1.0 (11), `6eeee3a3-42d8-4022-890c-c1de7177cc52`는
1.1.0 공개 상태를 확인한 뒤 취소했다. 이 빌드는 Apple에 업로드하지 않았다.

## 다음 버전 UI 작업 — 2026-11-03

홈·꿈 앨범·꿈 상징 도감·꿈의 여정·설정과 꿈 상세/온보딩의 디자인을 통일했다.
몽이와 별자리, 로컬에서 선택하는 호수/정원 일러스트를 포함한다.
이 변경은 1.2.0 (12)에 포함해 TestFlight용으로 업로드했다. 아래 빌드 10의 제출 설정은 변경하지 않았다.
타입 검사, 서비스 회귀 검사 및 iOS Hermes 번들 생성은 통과했다.
새 서명 설치본의 iPhone/iPad 실기기 검증은 남아 있다. TestFlight용 업로드는 위 기록을 따른다.

## 기존 제출 기록

- App Store Connect: 6825689455
- 버전 / 빌드: 수정본 1.1.0 / 10 (기존 심사 거절 빌드 8)
- 현재 상태: 2026-10-30 13:07 KST 빌드 10 재심사 제출 완료. App Store Connect에서 심사 대기 중 확인
- 출시 지역: 대한민국만
- 가격: 무료
- 출시 방식: Apple 심사 승인 후 자동 출시
- 연령 등급: 설문 결과 13+
- 개인정보: 데이터 수집 없음 게시 완료
- 개인정보·약관·지원: GitHub Pages 공개 및 HTTP 200 확인
- iPhone 및 iPad: 사용자 승인한 개인 기록 없는 실제 홈 화면 스크린샷 등록
- 콘텐츠 권한 및 비공개 심사 연락처: 사용자 확인·승인 후 등록

## 배포 이력

2026-10-30 시작 화면 후속 수정 1.1.0 (10): EAS 서명 빌드 및 Apple 업로드 성공.
빌드 ID: `1dc75aba-1854-43d1-b226-b2d1e4b0f792`.
Apple 업로드 작업 ID: `6148c512-b915-499f-9605-ac64f8729de2` (성공).
Apple 처리 완료 후 사용자가 시작 화면 문제 해결을 보고했다.
2026-10-30 13:07 KST 재심사 최종 제출 후 `1.1.0 (10)` 및 `심사 대기 중`을 확인했다.
기존 제출 ID `121029f2-4980-48be-8665-74202cad54d5`로 재제출됐다.
UIScene 수정과 실제 검증 범위를 심사 메모에 저장했다. 정확한 사용자 테스트 기기/OS는
미확인이며 iOS 27 직접 검증을 주장하지 않았다. 별도 Resolution Center 답장은 보내지 않았다.
[빌드 10 진행](https://expo.dev/accounts/qlsl1198/projects/DreamInterpreterApp/builds/1dc75aba-1854-43d1-b226-b2d1e4b0f792)

2026-10-30 수정본 1.1.0 (9): EAS 서명 빌드 성공.
빌드 ID: `0f8613e1-68a4-4fd6-9c38-efbc59311de2`.
Apple 업로드 작업 ID: `02d9d846-ced4-40c5-bd33-0ef1a1fd53bb` (성공).
TestFlight 처리 및 실기기 검증은 아직 확인하지 않았다.
[빌드 진행](https://expo.dev/accounts/qlsl1198/projects/DreamInterpreterApp/builds/0f8613e1-68a4-4fd6-9c38-efbc59311de2)

성공한 EAS 빌드: f2fb97dd-3a6a-4868-95e9-5f228b3940f0

Apple 업로드 성공: 39a9b5c4-cc55-420b-bfdb-a748ad665e6b

후속 중복 업로드 696c0933-be87-48ff-ae55-1d5759063c57은 동일 빌드 번호로 거절됨. 기존 성공 빌드 8을 선택하여 최종 심사 제출했으므로 새 빌드가 필요하다는 의미가 아님.

## 검증 범위

10월 30일: UIScene 이전 후 Release Simulator 빌드 성공. iPhone 17 및 iPad Pro
13-inch (M5), Simulator 26.5에서 빈 홈 화면과 종료 후 재실행을 확인했다.
의존성 설치와 회귀 테스트도 통과했다. 상세 근거와 남은 검증은
[심사 거절 보완 기록](REVIEW_REJECTION_2026-10-25.md)을 따른다.
iOS/iPadOS 27 실행 검증 및 새 서명 빌드의 TestFlight 검증은 아직 완료하지 않았다.

아래는 최초 제출 당시의 검증 기록이다.

TypeScript·서비스 회귀 테스트·Expo Doctor 및 Release 시뮬레이터 빌드 통과. EAS 서명된 기기용 빌드 성공. iPhone·iPad 홈 화면 표시 확인.

지원 실기기에서 비행기 모드 AI 생성 및 TestFlight 전체 사용자 흐름 검증은 이번 작업에서 완료 증거를 확보하지 못했음. Apple 심사 승인 또는 실제 스토어 공개는 아직 확인되지 않았으며, 심사 제출을 출시 완료로 간주하지 않음.
