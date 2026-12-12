# GitHub Pages와 Firebase 무료 운영

이 구성은 **GitHub Pages + Firebase Spark**를 사용합니다. 사이트 화면은 GitHub가 제공하고, Firebase의 익명 로그인과 Realtime Database가 같은 행사방의 사람·채팅·좌석·기록을 연결합니다. Node 서버를 켜 둔 컴퓨터나 Render 유료 서버는 필요하지 않습니다.

**현재 연결 상태**는 `dist/firebase-config.js`에서 확인합니다. 저장소의 설정값은 비어 있어 [크리스마스 타운 공개 주소](https://yeomt.github.io/christmas-town/)는 **혼자 둘러보기**로 작동합니다. 이 모드에서는 마을과 카페 탐험, 네 종목 경기, 말씀 쪽지 찾기와 함께 읽기, 예배당 촛불을 한 기기에서 이용합니다.

공개 주소에서 여러 기기가 같은 행사방에 들어오려면 아래 순서대로 무료 **Firebase Spark**를 연결합니다. 교회 Wi-Fi에서 운영할 때는 행사 PC의 **Node 서버**로도 공동 접속할 수 있습니다. 이때는 PC의 같은 네트워크용 주소로 만든 QR을 사용합니다. [교회 Wi-Fi 운영 순서](DEPLOY.md#교회-wi-fi에서-node-서버-사용)

## 비용이 생기지 않도록 유지할 설정

- Firebase 프로젝트 요금제를 **Spark**로 유지하고 결제 계정을 연결하지 않습니다.
- 이 프로젝트는 **Authentication의 익명 로그인**과 **Realtime Database**만 사용합니다. Cloud Functions, Cloud Run, App Hosting, Cloud Storage를 만들 필요가 없습니다.
- 공개 GitHub 저장소의 GitHub Pages를 사용합니다. 참가자 기록과 채팅은 GitHub에 저장하지 않습니다.

2026년 12월 11일 확인 기준, Spark Realtime Database의 무료 한도는 **동시 연결 100개, 저장 1GB, 월 다운로드 10GB**입니다. 여러 탭을 열면 연결 수가 늘 수 있습니다. 30명 예배당은 앱의 공간 정원이며 Firebase 전체 서비스 정원과 별도입니다. 한도 초과 시 해당 서비스가 제한될 수 있으므로 행사 전에 Firebase 사용량을 확인하세요. 결제 계정을 연결하면 Blaze로 전환될 수 있습니다. [Firebase 가격표](https://firebase.google.com/pricing) · [Spark 요금제와 한도](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans) · [GitHub Pages 무료 저장소 조건](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)

## 새 프로젝트에 연결하는 순서

1. Firebase Console에서 전용 프로젝트를 만들고 **Spark**인지 확인합니다. 기존 다른 앱의 프로젝트와 데이터베이스를 덮어쓰지 않습니다.
2. 프로젝트에 웹 앱을 등록합니다. 웹 앱의 설정 객체에서 `apiKey`, `authDomain`, `databaseURL`, `projectId`, `appId`를 `dist/firebase-config.js`에 넣습니다. `databaseURL`은 다음 단계에서 만들어지는 실제 주소를 사용합니다.
3. **Authentication → 로그인 방법 → 익명**을 사용 설정합니다. 필요한 경우 승인된 도메인에 배포 주소의 호스트인 `yeomt.github.io`를 추가합니다. 참가자에게 Google 계정을 요구하지 않습니다. [익명 로그인 설정](https://firebase.google.com/docs/auth/web/anonymous-auth)
4. **Realtime Database**를 만들고 초기 보안 모드는 **잠금 모드**를 선택합니다. 서울 사용자를 위한 가까운 지역이 있으면 그 지역을 선택합니다. 생성된 데이터베이스 URL을 웹 설정에 넣습니다.
5. Realtime Database의 **규칙** 탭에 이 폴더의 `database.rules.json` 전체를 넣고 게시합니다. 이 파일은 새로운 전용 데이터베이스용입니다. 다른 앱이 들어 있는 데이터베이스의 기존 규칙을 통째로 바꾸지 않습니다.
6. 변경한 `dist` 파일을 GitHub Pages에 배포합니다. 첫 화면에서 **모임 만들기**를 누르고, 꾸미기를 마친 뒤 진행 화면의 QR을 다른 휴대폰으로 엽니다. 서로 다른 기기에서 같은 접속 인원·채팅·게임 진행을 보는지 확인합니다.

Firebase 웹 설정 객체는 공개 앱을 식별하는 값입니다. 서비스 계정 JSON, 개인 키, CLI 로그인 토큰을 이 파일이나 GitHub 저장소에 넣지 않습니다. 실제 데이터 쓰기 권한은 익명 인증 UID와 데이터베이스 규칙이 제한합니다.

CLI로 규칙을 게시할 때는 이 폴더에서 실행합니다. `PROJECT_ID`를 실제 전용 프로젝트 ID로 바꿉니다.

```powershell
firebase login
firebase deploy --only database --project PROJECT_ID
```

`firebase.json`에는 데이터베이스 규칙과 로컬 에뮬레이터만 정의되어 있습니다. 이 명령은 유료 서버나 함수를 만들지 않습니다.

## 3.0 배포와 데이터

이미 Firebase에 연결한 운영 환경은 행사가 끝난 뒤 데이터를 백업하고 새 규칙을 먼저 게시하세요. 시작할 때 `candles`를 구독하므로 이전 규칙을 그대로 두면 모임 연결이 실패할 수 있습니다. 새 규칙과 새 화면을 함께 적용하고 참가자 모두 새로고침 후 새 행사방을 여세요. GitHub Pages 워크플로는 Firebase 규칙을 게시하지 않습니다.

- 행사방의 참가자는 같은 방의 쪽지를 함께 읽습니다. `ribbons/{uid}/{location}`은 개인별 수집 기록입니다. 같은 쪽지를 여러 사람이 찾으면 공동 수첩에서는 한 번만 집계합니다.
- `candles/{uid}`에는 예배당에서 밝힌 개인 촛불을 기록합니다. 같은 계정으로 반복해서 켜도 촛불 수는 늘지 않습니다.
- 별빛 날리기, 낙타 레이스, 선물탑 쌓기, 예물 뽑기 네 종목의 종합 숙련점은 최대 400점입니다. 자세한 기록 변경은 [변경 기록](RELEASE-3.0.md)에 있습니다.
- 규칙은 방과 사용자에 대한 접근, 좌석, 위치 및 기록 값의 범위를 검사합니다. 게임의 모든 물리 동작을 서버에서 재연하지는 않습니다. 진행자가 먼저 두 기기로 접속해 공유 상태를 확인해 주세요.

## 로컬 규칙 검증

`tests/firebase-rules.emulator.mjs`는 실제 Realtime Database 에뮬레이터를 대상으로 테스트합니다. 외부 데이터베이스 URL은 거부하고 `127.0.0.1` 또는 `localhost`에서만 실행됩니다. 테스트용 `demo-christmas-town-rules` 네임스페이스를 초기화하며 실제 행사 데이터에는 연결하지 않습니다.

공식 Firebase CLI와 Java를 설치한 환경에서는 다음과 같이 실행할 수 있습니다.

```powershell
firebase emulators:start --only database --project demo-christmas-town-rules
```

다른 터미널에서는 아래 검사를 실행합니다.

```powershell
$env:FIREBASE_DATABASE_EMULATOR_HOST = '127.0.0.1:9000'
node tests/firebase-rules.emulator.mjs
node tests/host-ribbons-rules.emulator.mjs
node tests/tree-rules.emulator.mjs
```

각 검사는 서로 다른 테스트 전용 네임스페이스를 사용합니다. 권한, 게임 기록, 좌석, 쪽지, 촛불과 트리 장식을 검사합니다. 일반 Node 테스트와 별도로 실행합니다.

`npm test`를 실행하면 공유 상태, 로컬 방, Node 서버의 재시작과 저장까지 검사합니다. 이 테스트는 실제 행사장 무선망과 휴대폰 30대의 동시 접속 품질을 측정하지 않습니다.
