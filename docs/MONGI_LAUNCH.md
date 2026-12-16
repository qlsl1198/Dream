# 앱 시작과 안내서

feat/mongi-launch는 main 3ef0879 기반이다. iOS와 Android에서 시작할 때 중앙에 88pt 크기의 달을 사용한다. AppState가 background를 거친 뒤 active로 돌아올 때만 현재 화면 위에 다시 표시한다. inactive만 거치면 재생하지 않는다. 최초 시작은 1050ms, 복귀는 480ms 뒤 180ms 동안 사라진다. 동작 줄이기에서는 전환을 생략한다.

안내서가 처음 표시되면 onboarding_shown을 저장한다. 기존 has_completed_onboarding이나 mongi_tutorial_version 기록도 인정한다. 읽기 오류 시 일기로 이동하며 쓰기 실패 시 다음에 다시 표시될 수 있다. 개인정보 동의는 별개이며 설정에서 직접 다시 볼 수 있다.

Node 22에서 npm test, npm run typecheck, git diff --check, Expo 웹 및 iOS 번들, Xcode ibtool 컴파일 통과. 새 웹 저장소에서 안내 도중 새로고침 후 홈 진입을 확인했다. 복귀 조건은 단위 테스트에서 확인했다. 네이티브 실기기에서 모달, 키보드, 동작 줄이기 및 백그라운드 복귀는 추가 검증이 필요하다.

최종 배경은 assets/launch-sky.svg에서 내보낸 PNG다. 달은 assets/launch-mark.svg를 기준으로 제작했다. @resvg/resvg-js 2.6.2로 SVG 원본 크기로 내보내고 네이티브용 로고는 88에 화면 배율을 곱한 너비로 생성한다. 앱이 켜질 때 로고 뒤의 하늘과 앱 이름을 400ms 동안 표시한다. 복귀하거나 동작 줄이기를 켠 경우에는 바로 표시한다. 모바일 웹 390×844와 320×568에서 화면 전환과 여백을 확인했다.
