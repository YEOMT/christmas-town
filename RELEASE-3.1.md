# 크리스마스 타운 3.1.0 · 로컬 검증 기록

2026년 12월 12일 · 행복한제자교회 · 통신 버전 4

로컬 작업 브랜치는 `codex/cozy-town-31`입니다. PR #1의 병합을 확인하고 원격 main의 `a18683b9783790bb15c0fa6d1935cf4d2e3ddc72`를 기준으로 만들었습니다. 원격 저장소와 운영 사이트, 운영 데이터베이스에는 반영하지 않았습니다.

[진행자 안내](DEPLOY.md) · [추후 Firebase 설정](FIREBASE.md) · [첫 화면](docs/qa/welcome.jpg) · [PC 광장](docs/qa/desktop.jpg) · [휴대폰 광장](docs/qa/mobile.jpg) · [예배당](docs/qa/church.jpg) · [카페](docs/qa/cafe.jpg)

## 무엇이 바뀌었나요

### A. 입장과 터치

- `dist/wardrobe.js`, `wardrobe.css`, `town.css`, `app.js`에서 한글 입력 중 Enter, 공백과 추천 이름, 중복 제출, 재꾸미기 저장 실패를 처리합니다. 작은 화면에서는 꾸미기 영역을 스크롤하고 아래의 확정 버튼을 계속 볼 수 있습니다. 동작 줄이기 설정에서 회전 시 이전 높이가 남던 현상을 수정했습니다.
- `scene-input.js`, `scene-controller.js`, `scene-navigation.js`, `walk-world.js`, `sanctuary-nav.js`에서 처음 누른 대상을 기억하고 도착했을 때 한 번만 실행합니다. 메뉴를 열면 잠시 멈추고 닫으면 다시 이어갑니다. 다른 목적지를 누르면 바뀌며 수첩으로 선택한 쪽지는 실내외를 오가며 찾습니다.
- **재현과 비교**. 이전 버전의 390×774 터치 환경에서 [첫 광장](docs/qa/before.jpg)의 교회 지붕 (70, 215)을 누르면 [건물 밖에서 멈췄습니다](docs/qa/before-roof.jpg). 새 화면의 [교회 지붕](docs/qa/mobile.jpg) (60, 280)을 한 번 누르고 이동 중 메뉴를 열었다 닫아도 [예배당으로 입장](docs/qa/chapel-phone.jpg)했습니다. PC에서는 종탑 위 십자가도 확인했습니다.

### B. 입체 공간과 세 경기

- `cozy-view.js`, `cozy-land.js`, `cozy-plaza.js`, `cozy-interiors.js`, `cozy-kit.js`, `cozy-prints.js`에서 Three.js 원근 카메라와 입체 건물, 베들레헴 언덕, 다리, 조명과 눈을 그립니다. 기존 동물과 사람 캐릭터의 옷과 표정, 방향별 걷기는 카메라를 향하는 2D 캐릭터로 유지했습니다. WebGL을 사용할 수 없으면 `cozy-fallback.js`가 간편 지도를 엽니다.
- 행복한제자교회 실내에는 세 명씩 앉는 긴 의자 10개, 통로, 스테인드글라스, 강단, 악기와 촛불이 있습니다. 코코아 카페에서는 난롯가와 책장, 오락기를 찾을 수 있습니다. [트리에 직접 단 장식](docs/qa/decorated.jpg)과 오른쪽 예물 더미는 따로 누릅니다.
- `games.js`, `party-crane.js`, `star-flight.js`, `arcade-games.js`, `score-rules.js`에 별빛 날리기, 선물탑 쌓기, 예물 뽑기를 남겼습니다. 예물 집게는 자동 이동하며 한 번 누르면 내려갑니다. 종목별 원기록을 보존하고 종합 순위는 3종 각 100점까지 더합니다. 이전 종목의 저장 기록은 지우지 않고 집계에서만 제외합니다. 마을에 가상 참가자를 넣지 않았습니다.

### C. QR 모임

- `room-entry.js`, `town-net.js`, `firebase-net.js`, `room-core.js`, `server.mjs`, `database.rules.json`에서 모임 생성과 입장, 실시간 인원, 채팅, 좌석, 공동 수첩과 장식, 진행과 시상을 처리합니다. 방별 초대 URL에는 방 코드만 포함합니다.
- HTML에서 혼자 둘러볼 때는 웹 요청이 없습니다. 현재는 PC의 로컬 서버를 켜고 같은 네트워크에서 QR을 씁니다. 추후 Firebase 공개 설정을 넣어 다시 빌드하고 같은 버전의 사이트를 준비하면 단일 파일의 온라인 선택지가 HTTPS 주소의 버전과 통신 규약을 확인하고 이동합니다.

## 확인한 범위

| 환경 | 결과와 범위 |
| --- | --- |
| 단일 HTML | Chrome에서 네트워크 차단 후 한글 입장, 3D 걷기, 실내 출입, 메뉴 복귀, 쪽지 3곳, 장식, 게임 3종 실행, 사진 저장 통과. 저장소 접근 차단 상태의 첫 입장도 확인 |
| 로컬 브라우저 | 진행자와 참가자 컨텍스트를 분리해 두 QR 이미지 판독, 입장, 양방향 채팅, 새로고침 복귀, 저장 실패 후 재시도 통과. 간편 지도에서 9가지 터치 통과 |
| Node 서버 | 2·10·30·31개 연결로 방 분리, 진행자 복귀, 좌석 경합, 채팅, 마감 검사 통과 |
| Firebase 로컬 에뮬레이터 | 실제 SDK, 모의 사용자 ID, Realtime Database 규칙 검증. 호스트·말씀 64건, 트리 10건, 권한·형식 95건과 2·10·30·31개 연결 검사 통과 |
| 실제 HTTPS 두 기기 | 미실행. Firebase 공개 설정과 인터넷 배포는 보류 중 |
| 실제 행사장 30명 | 미실행. 휴대폰의 한글 키보드, 실제 기기 성능·발열, 화면 잠금과 복귀, 프로젝터 거리별 QR 인식, 회선별 전송량은 현장 확인 필요 |

기준 버전에서 Node 테스트 57개, 변경 후 71개가 통과했습니다. 12개 쪽지 전체는 경로 및 행동 테스트로, 그중 구유·카페 책장·눈꽃다리는 오프라인 3D 화면에서 터치로 검증했습니다. 화면 검사는 Windows Chrome의 모바일 화면과 터치 에뮬레이션을 사용했습니다.

## 다시 검사하기

운영자가 같은 Wi-Fi에서 실행할 때는 [진행자 안내](DEPLOY.md)만 따르면 됩니다. 아래는 개발 검사용입니다. Node.js 22 이상, npm 및 Chrome 또는 Playwright Chromium이 필요합니다. QR 검사는 LAN 주소가 있는 PC를 사용하세요. 마지막 명령은 Java와 Firebase Realtime Database 에뮬레이터가 필요합니다. 캐시 이외의 위치는 `FIREBASE_DATABASE_EMULATOR_JAR`로 지정합니다.

```powershell
npm ci
npm test
npm run build:standalone
npm run test:e2e
npm run test:visual
npm run test:entry
npm run test:fallback
npm run test:room
npm run test:rules
```

`scripts/build.mjs`는 `package-lock.json`으로 고정한 도구를 사용합니다. `release/` 아래에 단일 HTML, 정적 사이트 `pages/`, 저작권 고지 `LICENSES.txt`, 빌드 기록 `build.json`, 체크섬 `SHA256SUMS.txt`를 만듭니다. 소스 ZIP의 `dist/`에도 실행용 파일이 들어 있습니다. 브라우저 검사 화면은 `test-results/`에 저장됩니다.

## 실기기 리허설

1. iPhone과 Android에서 작은 화면, 가로 회전, 한글 조합 중 제출, 화면 잠금 후 복귀를 확인합니다. 실제 행사 거리에서 대형 QR을 각 3회 읽고 방 코드와 인사를 맞춰 봅니다.
2. 2명부터 10명, 30명까지 늘려 예배당 좌석과 31번째 입장 제한, 장식·쪽지, 게임과 시상을 확인합니다. 같은 Wi-Fi 모임은 행사장 내부망에서, 인터넷 모임은 추후 Wi-Fi와 이동통신 양쪽에서 확인합니다.
3. 실제 기기별 3분 이동 시 프레임 시간과 터치 반응, 채팅 지연, 10분간 전송량을 기록합니다. 서로 다른 방에서 대화가 보이거나 중복 점수·중복 접속, 버전 불일치 또는 조작 문제가 있으면 운영 전환을 보류합니다.
4. 이전 버전 복원이 필요하면 기준 커밋의 웹 파일과 당시 규칙을 함께 사용합니다. 테스트 프로젝트에서 먼저 복원을 검증하고 새 행사방과 기존 기록을 분리해 보관합니다.
